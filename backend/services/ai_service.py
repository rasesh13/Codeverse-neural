import json
import logging
import re
from datetime import datetime, timedelta, timezone
from typing import Any, AsyncIterator, Dict, List, Optional
from zoneinfo import ZoneInfo

import httpx
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from backend.config import get_settings
from backend.db.repositories.twin_repo import TwinRepository
from backend.models.base import utc_now
from backend.models.config import BatteryConfig, BuildingConfig
from backend.models.decision_log import DecisionLog, DecisionType
from backend.models.digital_twin import Asset

logger = logging.getLogger("surya.ai")

IST = ZoneInfo("Asia/Kolkata")
COMMANDCODE_PROVIDER_NAME = "Command Code"
COMMANDCODE_BASE_URL = "https://api.commandcode.ai/provider/v1"
COMMANDCODE_CHAT_COMPLETIONS_URL = f"{COMMANDCODE_BASE_URL}/chat/completions"
COMMANDCODE_MESSAGES_URL = f"{COMMANDCODE_BASE_URL}/messages"
COMMANDCODE_MODEL_ID = "deepseek/deepseek-v4.1-flash"
AI_CHAT_MAX_TOKENS = 320

SURYA_PLATFORM_OVERVIEW = """SURYA (Smart Unified Renewable Yield Automation) Website & Platform Architecture:
1. Reference Site: VIT Bhopal University (Kothri Kalan Microgrid, Madhya Pradesh, India, timezone Asia/Kolkata).
   - Solar PV: 300 kW rooftop & canopy arrays (`solar_array_1`).
   - Wind Generation: 120 kW perimeter vertical-axis wind turbines (`wind_turbine_1`).
   - Battery Energy Storage System (BESS): 2 x 125 kW LFP storage banks (`battery_1`, `battery_2`) with 20% Reserve Floor (10% min SoC, 95% max SoC).
   - Campus Buildings:
     * Critical (Tier 1): Administration Block — always protected during shortfalls.
     * Essential (Tier 2): Engineering Block.
     * Non-Critical / Flexible (Tier 3): Student Hostels — first candidate for load shifting or shedding during deficits.
   - Grid Feeder: MPMKVVCL 11 kV interconnection (Import tariff INR 8.50/kWh, Export credit INR 3.50/kWh, CEA emission factor 0.82 / 0.716 kg CO2e/kWh).
2. Website Sections & Console Tabs:
   - Landing Page (`/`): 5-chapter interactive 3D campus tour (Hero, 9-Asset Campus Explorer, 48h Forecast & 10s Optimizer, 3D Reliability & Hazard Sandbox, Get Started).
   - `Mission Control` (Overview): Live renewable share dial, Solar/Wind/BESS/Grid power flow diagram, financial/carbon savings, and live ML fluctuation readout.
   - `ML Forecasting`: 24h & 48h LightGBM + XGBoost quantile forecasts (P10/P50/P90) driven by Open-Meteo weather with baseline comparison.
   - `Digital Twin`: Interactive 3D Campus Simulator iframe, asset search/filters, building demand cards, and raw Telemetry Inspector.
   - `Optimizer`: Autonomous 10-second closed-loop decision engine balancing Normalized Cost (weight 0.6) and Carbon Intensity (weight 0.4), plus Candidate Alternatives audit dialog.
   - `Renewables`, `Battery BESS`, `Grid & Tariffs`: Deep asset controls, VNM sharing matrix, ToD tariff windows, and reserve compliance monitoring.
   - `Scheduler`, `Alerts`, `Reports`, `Settings`: Manual cycle trigger, Emergency Stop interlock, active alert acknowledgement, CSV & AI-summarized PDF exports, and admin policy configuration.
3. Prototype Disclosures:
   - No physical metering hardware is attached; live telemetry streams are physics + Open-Meteo weather + ML-modelled samples every 3s.
   - 3D simulator runs standalone; optimization falls back to placeholder/lightweight artifacts unless trained `.joblib` artifacts are mounted."""


class CommandCodeAPIError(Exception):
    """Structured upstream error from the Command Code Provider API."""

    def __init__(self, status_code: int, message: str) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.message = message


def resolve_commandcode_api_key(override_key: Optional[str] = None) -> Optional[str]:
    """Resolves an internal override first, then the server-side environment secret."""
    if override_key and override_key.strip():
        return override_key.strip()
    env_key = get_settings().COMMANDCODE_API_KEY
    if env_key and env_key.strip():
        return env_key.strip()
    return None


def _parse_upstream_error(resp: httpx.Response) -> str:
    detail = f"Command Code API error (HTTP {resp.status_code})"
    try:
        err_json = resp.json()
        if isinstance(err_json, dict):
            err_obj = err_json.get("error")
            if isinstance(err_obj, dict) and err_obj.get("message"):
                return str(err_obj["message"])
            if err_json.get("message"):
                return str(err_json["message"])
    except Exception:
        if resp.text:
            return resp.text[:220]
    return detail


def _extract_openai_result(data: Any) -> tuple[str, bool]:
    if not isinstance(data, dict):
        return "", False
    choices = data.get("choices") or []
    if not choices or not isinstance(choices[0], dict):
        return "", False
    choice = choices[0]
    truncated = choice.get("finish_reason") == "length"
    msg = choice.get("message") or {}
    content = msg.get("content")
    if isinstance(content, list):
        parts = []
        for part in content:
            if isinstance(part, dict) and part.get("type") in (None, "text", "output_text"):
                parts.append(str(part.get("text", "")))
        return "".join(parts).strip(), truncated
    if isinstance(content, str) and content.strip():
        return content.strip(), truncated
    # Some providers place text directly under choices[0].text
    if isinstance(choice.get("text"), str):
        return str(choice["text"]).strip(), truncated
    return "", truncated


def _extract_anthropic_result(data: Any) -> tuple[str, bool]:
    if not isinstance(data, dict):
        return "", False
    truncated = data.get("stop_reason") == "max_tokens"
    blocks = data.get("content") or []
    if isinstance(blocks, str):
        return blocks.strip(), truncated
    if not isinstance(blocks, list):
        return "", truncated
    texts: List[str] = []
    for block in blocks:
        if isinstance(block, dict) and block.get("type") == "text":
            texts.append(str(block.get("text", "")))
    return "".join(texts).strip(), truncated


async def _call_messages_endpoint(
    client: httpx.AsyncClient,
    messages: List[Dict[str, str]],
    api_key: str,
    *,
    temperature: float,
    max_tokens: int,
) -> tuple[int, str, bool, str]:
    """Calls Command Code Anthropic `/v1/messages` endpoint for DeepSeek V4.1 Flash."""
    system_parts = [m["content"] for m in messages if m.get("role") == "system"]
    chat_turns = [
        {"role": m["role"], "content": m["content"]}
        for m in messages
        if m.get("role") in ("user", "assistant")
    ]
    if not chat_turns:
        chat_turns = [{"role": "user", "content": "Hello"}]

    headers = {
        "Authorization": f"Bearer {api_key.strip()}",
        "Content-Type": "application/json",
        "anthropic-version": "2023-06-01",
    }
    payload: Dict[str, Any] = {
        "model": COMMANDCODE_MODEL_ID,
        "max_tokens": max(64, min(max_tokens, 1024)),
        "messages": chat_turns,
    }
    if system_parts:
        payload["system"] = "\n\n".join(system_parts)
    if temperature >= 0:
        payload["temperature"] = temperature

    resp = await client.post(COMMANDCODE_MESSAGES_URL, headers=headers, json=payload)
    if resp.status_code >= 400:
        return resp.status_code, "", False, _parse_upstream_error(resp)
    text, truncated = _extract_anthropic_result(resp.json())
    return resp.status_code, text, truncated, ""


async def _single_commandcode_turn(
    client: httpx.AsyncClient,
    messages: List[Dict[str, str]],
    api_key: str,
    *,
    temperature: float,
    max_tokens: int,
) -> tuple[str, bool]:
    """Executes one Command Code turn via `/v1/chat/completions`, falling back to `/v1/messages`."""
    effective_tokens = max(64, min(max_tokens, 1024))
    headers = {
        "Authorization": f"Bearer {api_key.strip()}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": COMMANDCODE_MODEL_ID,
        "messages": messages,
        "temperature": temperature,
        "max_tokens": effective_tokens,
    }

    resp = await client.post(
        COMMANDCODE_CHAT_COMPLETIONS_URL,
        headers=headers,
        json=payload,
    )

    if resp.status_code in (401, 403):
        raise CommandCodeAPIError(resp.status_code, _parse_upstream_error(resp))

    if resp.status_code < 400:
        text, truncated = _extract_openai_result(resp.json())
        if text:
            return text, truncated

    # Fallback to Command Code /v1/messages endpoint (explicitly supported by deepseek-v4.1-flash)
    msg_status, msg_text, msg_truncated, msg_err = await _call_messages_endpoint(
        client,
        messages,
        api_key,
        temperature=temperature,
        max_tokens=effective_tokens,
    )
    if msg_status < 400 and msg_text:
        return msg_text, msg_truncated
    if msg_status >= 400:
        raise CommandCodeAPIError(msg_status, msg_err)
    if resp.status_code >= 400:
        raise CommandCodeAPIError(resp.status_code, _parse_upstream_error(resp))

    raise CommandCodeAPIError(
        502,
        "Command Code API completed with empty assistant text from deepseek/deepseek-v4.1-flash.",
    )


async def call_commandcode_chat(
    messages: List[Dict[str, str]],
    api_key: str,
    *,
    temperature: float = 0.25,
    max_tokens: int = AI_CHAT_MAX_TOKENS,
    timeout_seconds: float = 45.0,
) -> str:
    """
    Calls Command Code Provider API strictly pinned to `deepseek/deepseek-v4.1-flash`.
    Uses a bounded output budget so interactive answers stay concise.
    """
    if not api_key or not api_key.strip():
        raise CommandCodeAPIError(400, "Command Code API key is missing.")

    try:
        async with httpx.AsyncClient(timeout=timeout_seconds) as client:
            chunk, _ = await _single_commandcode_turn(
                client,
                messages,
                api_key,
                temperature=temperature,
                max_tokens=max_tokens,
            )
            return chunk
    except CommandCodeAPIError:
        raise
    except httpx.TimeoutException as exc:
        raise CommandCodeAPIError(504, "Command Code API request timed out.") from exc
    except httpx.HTTPError as exc:
        raise CommandCodeAPIError(502, f"Unable to reach Command Code API: {exc}") from exc


def _extract_stream_delta(data: Any) -> str:
    """Extracts visible assistant text from an OpenAI-compatible stream event."""
    if not isinstance(data, dict):
        return ""
    choices = data.get("choices") or []
    if not choices or not isinstance(choices[0], dict):
        return ""
    choice = choices[0]
    delta = choice.get("delta") or {}
    content = delta.get("content") if isinstance(delta, dict) else None
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        return "".join(
            str(part.get("text", ""))
            for part in content
            if isinstance(part, dict) and part.get("type") in (None, "text", "output_text")
        )
    if isinstance(choice.get("text"), str):
        return str(choice["text"])
    return ""


async def stream_commandcode_chat(
    messages: List[Dict[str, str]],
    api_key: str,
    *,
    temperature: float = 0.2,
    max_tokens: int = AI_CHAT_MAX_TOKENS,
    timeout_seconds: float = 45.0,
) -> AsyncIterator[str]:
    """Streams visible answer tokens from Command Code's OpenAI-compatible SSE API."""
    if not api_key or not api_key.strip():
        raise CommandCodeAPIError(400, "Command Code API key is missing.")

    headers = {
        "Authorization": f"Bearer {api_key.strip()}",
        "Content-Type": "application/json",
        "Accept": "text/event-stream",
    }
    payload = {
        "model": COMMANDCODE_MODEL_ID,
        "messages": messages,
        "temperature": temperature,
        "max_tokens": max(64, min(max_tokens, 512)),
        "stream": True,
    }
    emitted = False

    try:
        timeout = httpx.Timeout(timeout_seconds, connect=15.0)
        async with httpx.AsyncClient(timeout=timeout) as client:
            async with client.stream(
                "POST",
                COMMANDCODE_CHAT_COMPLETIONS_URL,
                headers=headers,
                json=payload,
            ) as resp:
                if resp.status_code >= 400:
                    await resp.aread()
                    raise CommandCodeAPIError(resp.status_code, _parse_upstream_error(resp))

                async for line in resp.aiter_lines():
                    if not line.startswith("data:"):
                        continue
                    raw = line[5:].strip()
                    if not raw or raw == "[DONE]":
                        continue
                    try:
                        delta = _extract_stream_delta(json.loads(raw))
                    except json.JSONDecodeError:
                        continue
                    if delta:
                        emitted = True
                        yield delta
    except CommandCodeAPIError:
        raise
    except httpx.TimeoutException as exc:
        raise CommandCodeAPIError(504, "Command Code API request timed out.") from exc
    except httpx.HTTPError as exc:
        raise CommandCodeAPIError(502, f"Unable to reach Command Code API: {exc}") from exc

    if not emitted:
        # Defensive compatibility fallback for providers that ignore `stream: true`.
        reply = await call_commandcode_chat(
            messages,
            api_key,
            temperature=temperature,
            max_tokens=max_tokens,
            timeout_seconds=timeout_seconds,
        )
        for token in re.findall(r"\S+\s*", reply):
            yield token


def _to_utc(dt: Optional[datetime]) -> Optional[datetime]:
    if dt is None:
        return None
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def _format_ist(dt: Optional[datetime]) -> Optional[str]:
    utc_dt = _to_utc(dt)
    if utc_dt is None:
        return None
    return utc_dt.astimezone(IST).strftime("%Y-%m-%d %H:%M:%S IST")


def _summarize_decision(d: DecisionLog) -> Dict[str, Any]:
    d_type = d.decision_type.value if hasattr(d.decision_type, "value") else str(d.decision_type)
    return {
        "id": d.id,
        "type": d_type,
        "action": d.action,
        "target_asset_id": d.target_asset_id,
        "setpoint_kw": d.setpoint_kw,
        "allocated_kwh": d.allocated_kwh,
        "expected_savings_inr": d.expected_savings_inr,
        "carbon_impact_kg": d.carbon_impact_kg,
        "reason": d.reason,
        "created_at_ist": _format_ist(d.created_at),
    }


async def generate_pdf_executive_summary(
    *,
    api_key: Optional[str],
    site_name: str,
    stats: Dict[str, Any],
    decisions: List[DecisionLog],
    quality: Dict[str, Any],
) -> Optional[str]:
    """
    Generates a concise executive narrative for PDF exports using one Command Code
    `deepseek/deepseek-v4.1-flash` completion over aggregated ExportService metrics.
    Returns None gracefully if no API key is configured or if the API request fails.
    """
    resolved_key = resolve_commandcode_api_key(api_key)
    if not resolved_key:
        return None

    metrics = stats.get("metrics", {})
    by_type = metrics.get("by_type", {})
    top_decisions = [_summarize_decision(d) for d in decisions[:8]]

    prompt = (
        f"Site: {site_name}\n"
        f"Total Decisions: {metrics.get('total_decisions', 0)}\n"
        f"Total Energy Allocated (kWh): {metrics.get('total_energy_allocated_kwh', 0)}\n"
        f"Total Cost Savings (INR): {metrics.get('total_cost_savings_inr', 0)}\n"
        f"Total Carbon Reduction (kg CO2e): {metrics.get('total_carbon_reduction_kg', 0)}\n"
        f"By Category: {by_type}\n"
        f"Telemetry Completeness: {quality.get('completeness_pct', 100.0)}% "
        f"(Good={quality.get('good_points', 0)}, Stale/Uncertain={quality.get('stale_or_uncertain', 0)})\n"
        f"Recent Decisions Sample: {top_decisions}\n\n"
        "Write a crisp 2-short-paragraph executive summary for the PDF report explaining yield performance, "
        "cost and carbon highlights, optimization categories, and telemetry reliability strictly from these numbers. "
        "Plain prose only without markdown headings or asterisks."
    )

    try:
        return await call_commandcode_chat(
            [
                {
                    "role": "system",
                    "content": (
                        "You are an energy microgrid analyst writing executive PDF summaries for SURYA. "
                        "Use only facts from the provided metrics. Keep under 160 words in plain text."
                    ),
                },
                {"role": "user", "content": prompt},
            ],
            api_key=resolved_key,
            temperature=0.2,
            max_tokens=512,
            timeout_seconds=30.0,
        )
    except Exception as exc:
        logger.warning("Skipping AI executive narrative in PDF export: %s", exc)
        return None


async def build_site_telemetry_context(
    session: AsyncSession,
    site_id: int = 1,
) -> Dict[str, Any]:
    """
    Aggregates real-time site status, staleness diagnostics, weekly savings comparisons,
    3 PM / recent battery discharge events, and per-building load shedding statistics.
    """
    settings = get_settings()
    now_dt = utc_now()
    stale_after = settings.TELEMETRY_STALE_AFTER_SECONDS

    repo = TwinRepository(session)
    site = await repo.get_site(site_id)
    assets = await repo.get_site_assets(site_id)

    asset_summaries: List[Dict[str, Any]] = []
    stale_assets: List[Dict[str, Any]] = []
    totals = {
        "solar_kw": 0.0,
        "wind_kw": 0.0,
        "demand_kw": 0.0,
        "battery_kw": 0.0,
        "battery_soc_pct": None,
        "grid_kw": 0.0,
    }
    soc_values: List[float] = []

    for asset in assets:
        state = await repo.get_asset_state(asset.id)
        obs_dt = _to_utc(state.observed_at) if state and state.observed_at else None
        age_sec = round(max(0.0, (now_dt - obs_dt).total_seconds()), 1) if obs_dt else None
        quality_val = (
            state.telemetry_quality.value
            if state and hasattr(state.telemetry_quality, "value")
            else (str(state.telemetry_quality) if state else "missing")
        )
        op_status = state.operational_status if state else "offline"
        is_stale = (
            state is None
            or quality_val in {"stale", "suspect", "invalid", "missing"}
            or op_status in {"stale", "offline", "degraded"}
            or (age_sec is not None and age_sec > stale_after)
        )

        power_kw = round(float(state.active_power_kw), 2) if state and state.active_power_kw is not None else 0.0
        a_type = asset.asset_type.value if hasattr(asset.asset_type, "value") else str(asset.asset_type)
        if a_type == "solar":
            totals["solar_kw"] += max(0.0, power_kw)
        elif a_type == "wind":
            totals["wind_kw"] += max(0.0, power_kw)
        elif a_type == "building":
            totals["demand_kw"] += max(0.0, power_kw)
        elif a_type == "battery":
            totals["battery_kw"] += power_kw
            if state and state.soc_percent is not None:
                soc_values.append(float(state.soc_percent))
        elif a_type in {"grid", "grid_interconnection"}:
            totals["grid_kw"] += power_kw

        row = {
            "asset_id": asset.id,
            "name": asset.name,
            "type": a_type,
            "operational_status": op_status,
            "telemetry_quality": quality_val,
            "active_power_kw": power_kw,
            "soc_percent": round(float(state.soc_percent), 1) if state and state.soc_percent is not None else None,
            "age_seconds": age_sec,
            "is_stale": is_stale,
        }
        asset_summaries.append(row)
        if is_stale:
            stale_assets.append(row)

    if soc_values:
        totals["battery_soc_pct"] = round(sum(soc_values) / len(soc_values), 1)

    cutoff_14d = now_dt - timedelta(days=14)
    cutoff_7d = now_dt - timedelta(days=7)

    dec_stmt = (
        select(DecisionLog)
        .where(DecisionLog.site_id == site_id, DecisionLog.created_at >= cutoff_14d)
        .order_by(DecisionLog.created_at.desc())
        .limit(400)
    )
    decisions_14d = list((await session.execute(dec_stmt)).scalars().all())

    this_week = {"decisions": 0, "savings_inr": 0.0, "kwh": 0.0, "carbon_kg": 0.0}
    last_week = {"decisions": 0, "savings_inr": 0.0, "kwh": 0.0, "carbon_kg": 0.0}
    battery_3pm_events: List[Dict[str, Any]] = []
    battery_recent_events: List[Dict[str, Any]] = []
    shed_counts: Dict[str, int] = {}

    for d in decisions_14d:
        dt_utc = _to_utc(d.created_at)
        bucket = this_week if (dt_utc and dt_utc >= cutoff_7d) else last_week
        bucket["decisions"] += 1
        bucket["savings_inr"] += float(d.expected_savings_inr or 0.0)
        bucket["kwh"] += float(d.allocated_kwh or 0.0)
        bucket["carbon_kg"] += float(d.carbon_impact_kg or 0.0)

        d_type = d.decision_type.value if hasattr(d.decision_type, "value") else str(d.decision_type)
        action_lower = (d.action or "").lower()
        reason_lower = (d.reason or "").lower()

        if d_type == DecisionType.BATTERY.value or "discharge" in action_lower:
            item = _summarize_decision(d)
            if len(battery_recent_events) < 6:
                battery_recent_events.append(item)
            if dt_utc and dt_utc.astimezone(IST).hour == 15 and len(battery_3pm_events) < 5:
                battery_3pm_events.append(item)

        if (
            d_type in {DecisionType.LOAD_SHIFT.value, DecisionType.RELIABILITY.value}
            or any(k in action_lower for k in ("shed", "curtail", "shift"))
            or any(k in reason_lower for k in ("shed", "curtail", "non_critical"))
        ):
            target = d.target_asset_id or "unspecified_building"
            shed_counts[target] = shed_counts.get(target, 0) + 1

    for b in (this_week, last_week):
        b["savings_inr"] = round(b["savings_inr"], 2)
        b["kwh"] = round(b["kwh"], 2)
        b["carbon_kg"] = round(b["carbon_kg"], 2)

    bldg_stmt = (
        select(BuildingConfig)
        .join(Asset, BuildingConfig.asset_id == Asset.id)
        .where(Asset.site_id == site_id)
    )
    buildings = [
        {
            "asset_id": cfg.asset_id,
            "building_name": cfg.building_name,
            "criticality_tier": cfg.criticality_tier.value
            if hasattr(cfg.criticality_tier, "value")
            else str(cfg.criticality_tier),
            "flexible_load_policy": cfg.flexible_load_policy,
            "peak_load_kw": cfg.peak_load_kw,
            "recorded_shed_or_shift_events_14d": shed_counts.get(cfg.asset_id, 0),
        }
        for cfg in (await session.execute(bldg_stmt)).scalars().all()
    ]
    buildings.sort(key=lambda b: b["recorded_shed_or_shift_events_14d"], reverse=True)

    batt_stmt = (
        select(BatteryConfig)
        .join(Asset, BatteryConfig.asset_id == Asset.id)
        .where(Asset.site_id == site_id)
        .limit(1)
    )
    batt_cfg = (await session.execute(batt_stmt)).scalar_one_or_none()

    return {
        "current_time_ist": _format_ist(now_dt),
        "site_name": site.name if site else f"Site {site_id}",
        "stale_threshold_seconds": stale_after,
        "live_totals": {k: (round(v, 2) if isinstance(v, float) else v) for k, v in totals.items()},
        "battery_policy": {
            "reserve_floor_pct": batt_cfg.reserve_floor if batt_cfg else settings.ALERT_RESERVE_FLOOR_PERCENT,
            "min_soc_pct": batt_cfg.min_soc if batt_cfg else settings.BATTERY_MIN_SOC,
            "max_soc_pct": batt_cfg.max_soc if batt_cfg else settings.BATTERY_MAX_SOC,
        },
        "staleness_check": {
            "any_stale": len(stale_assets) > 0,
            "stale_count": len(stale_assets),
            "stale_assets": stale_assets,
            "all_assets": asset_summaries,
        },
        "savings_week_vs_last": {
            "this_week_7d": this_week,
            "last_week_7d": last_week,
            "delta_savings_inr": round(this_week["savings_inr"] - last_week["savings_inr"], 2),
        },
        "battery_3pm_ist_events": battery_3pm_events,
        "recent_battery_events": battery_recent_events,
        "building_load_shedding_ranked": buildings,
        "raw_shed_counts_14d": shed_counts,
        "recent_decisions": [_summarize_decision(d) for d in decisions_14d[:6]],
    }
