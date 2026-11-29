from datetime import datetime, timedelta, timezone
from unittest.mock import AsyncMock, patch

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.pool import StaticPool

from backend.db.database import get_db
from backend.main import app
from backend.models.base import Base
from backend.models.config import BuildingConfig, CriticalityTier
from backend.models.decision_log import (
    DecisionCycle,
    DecisionCycleStatus,
    DecisionLog,
    DecisionType,
)
from backend.models.digital_twin import Asset, AssetType, Site
from backend.models.telemetry import AssetCurrentState, TelemetryQuality
from backend.models.user import User, UserRole
from backend.services.ai_service import (
    COMMANDCODE_CHAT_COMPLETIONS_URL,
    COMMANDCODE_MODEL_ID,
    build_site_telemetry_context,
    call_commandcode_chat,
)
from backend.services.auth_crypto import create_access_token, hash_password
from backend.services.export_service import ExportService


@pytest.fixture
async def ai_test_db():
    engine = create_async_engine(
        "sqlite+aiosqlite://",
        poolclass=StaticPool,
        connect_args={"check_same_thread": False},
    )
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async_session = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
    yield async_session
    await engine.dispose()


@pytest.fixture
async def seeded_ai_db(ai_test_db):
    now = datetime.now(timezone.utc)
    # 15:00 IST == 09:30 UTC
    ist_3pm_utc = now.replace(hour=9, minute=30, second=0, microsecond=0)
    last_week_utc = now - timedelta(days=9)

    async with ai_test_db() as session:
        viewer = User(
            id=1,
            email="viewer@surya.local",
            password_hash=hash_password("ViewerPass123!"),
            role=UserRole.VIEWER,
            is_active=True,
            token_version=1,
        )
        site = Site(
            id=1,
            name="VIT Bhopal University",
            timezone="Asia/Kolkata",
            jurisdiction="India",
            currency="INR",
            config_version=1,
        )
        session.add_all([viewer, site])

        batt = Asset(
            id="battery_1",
            name="BESS Unit 1",
            asset_type=AssetType.BATTERY,
            site_id=1,
            rated_capacity_kw=125.0,
        )
        hostel = Asset(
            id="hostel_1",
            name="Student Hostel Block",
            asset_type=AssetType.BUILDING,
            site_id=1,
            rated_capacity_kw=110.0,
        )
        session.add_all([batt, hostel])

        bldg_cfg = BuildingConfig(
            asset_id="hostel_1",
            building_name="Student Hostel Block",
            criticality_tier=CriticalityTier.NON_CRITICAL,
            flexible_load_policy="shiftable",
            peak_load_kw=110.0,
        )
        stale_state = AssetCurrentState(
            asset_id="battery_1",
            operational_status="stale",
            active_power_kw=40.0,
            soc_percent=62.0,
            telemetry_quality=TelemetryQuality.STALE,
            observed_at=now - timedelta(minutes=10),
        )
        fresh_hostel_state = AssetCurrentState(
            asset_id="hostel_1",
            operational_status="online",
            active_power_kw=55.0,
            telemetry_quality=TelemetryQuality.GOOD,
            observed_at=now,
        )
        session.add_all([bldg_cfg, stale_state, fresh_hostel_state])

        cycle_now = DecisionCycle(
            id="cyc-ai-now",
            site_id=1,
            status=DecisionCycleStatus.COMPLETED,
            input_snapshot_hash="h1",
            cycle_started_at=ist_3pm_utc,
        )
        cycle_prev = DecisionCycle(
            id="cyc-ai-prev",
            site_id=1,
            status=DecisionCycleStatus.COMPLETED,
            input_snapshot_hash="h2",
            cycle_started_at=last_week_utc,
        )
        session.add_all([cycle_now, cycle_prev])

        dec_batt = DecisionLog(
            id="dec-ai-1",
            cycle_id="cyc-ai-now",
            site_id=1,
            target_asset_id="battery_1",
            decision_type=DecisionType.BATTERY,
            action="discharge_bess",
            setpoint_kw=65.0,
            allocated_kwh=32.5,
            reason="Peak ToD tariff arbitrage at 15:00 IST while keeping 20% reserve floor.",
            expected_savings_inr=420.0,
            carbon_impact_kg=18.5,
            confidence=0.93,
            created_at=ist_3pm_utc,
        )
        dec_shed = DecisionLog(
            id="dec-ai-2",
            cycle_id="cyc-ai-now",
            site_id=1,
            target_asset_id="hostel_1",
            decision_type=DecisionType.LOAD_SHIFT,
            action="shed_non_critical_load",
            setpoint_kw=25.0,
            allocated_kwh=12.5,
            reason="Non-critical hostel chiller load shifted during afternoon peak.",
            expected_savings_inr=180.0,
            carbon_impact_kg=9.0,
            confidence=0.91,
            created_at=ist_3pm_utc,
        )
        dec_prev = DecisionLog(
            id="dec-ai-3",
            cycle_id="cyc-ai-prev",
            site_id=1,
            target_asset_id="battery_1",
            decision_type=DecisionType.DISPATCH,
            action="solar_self_consumption",
            setpoint_kw=50.0,
            allocated_kwh=25.0,
            reason="Prior week baseline solar optimization.",
            expected_savings_inr=250.0,
            carbon_impact_kg=14.0,
            confidence=0.89,
            created_at=last_week_utc,
        )
        session.add_all([dec_batt, dec_shed, dec_prev])
        await session.commit()
    return ai_test_db


@pytest.mark.asyncio
async def test_telemetry_context_aggregates_all_four_prompt_dimensions(seeded_ai_db):
    async with seeded_ai_db() as session:
        ctx = await build_site_telemetry_context(session, site_id=1)

    assert ctx["staleness_check"]["any_stale"] is True
    assert ctx["staleness_check"]["stale_assets"][0]["asset_id"] == "battery_1"
    assert ctx["savings_week_vs_last"]["this_week_7d"]["savings_inr"] == 600.0
    assert ctx["savings_week_vs_last"]["last_week_7d"]["savings_inr"] == 250.0
    assert len(ctx["battery_3pm_ist_events"]) >= 1
    assert ctx["building_load_shedding_ranked"][0]["asset_id"] == "hostel_1"
    assert ctx["building_load_shedding_ranked"][0]["recorded_shed_or_shift_events_14d"] == 1


@pytest.mark.asyncio
async def test_commandcode_chat_locks_endpoint_and_model():
    captured = {}

    class DummyResponse:
        status_code = 200
        text = "ok"

        def json(self):
            return {"choices": [{"message": {"content": "Battery discharged for peak tariff."}}]}

    async def fake_post(self, url, headers=None, json=None):
        captured["url"] = url
        captured["headers"] = headers
        captured["json"] = json
        return DummyResponse()

    with patch("backend.services.ai_service.httpx.AsyncClient.post", new=fake_post):
        reply = await call_commandcode_chat(
            [{"role": "user", "content": "Why did the battery discharge at 3 PM?"}],
            api_key="cmd_test_key_123",
        )

    assert reply == "Battery discharged for peak tariff."
    assert captured["url"] == COMMANDCODE_CHAT_COMPLETIONS_URL
    assert captured["headers"]["Authorization"] == "Bearer cmd_test_key_123"
    assert captured["json"]["model"] == COMMANDCODE_MODEL_ID


@pytest.mark.asyncio
async def test_commandcode_falls_back_to_messages_when_chat_returns_empty_content():
    calls = []

    class DummyOpenAIEmpty:
        status_code = 200
        text = "{}"

        def json(self):
            return {
                "choices": [
                    {
                        "message": {"role": "assistant", "content": "", "reasoning_content": "thinking"},
                        "finish_reason": "length",
                    }
                ]
            }

    class DummyAnthropicOK:
        status_code = 200
        text = "ok"

        def json(self):
            return {
                "content": [
                    {"type": "thinking", "thinking": "brief check"},
                    {"type": "text", "text": "READY"},
                ]
            }

    async def fake_post(self, url, headers=None, json=None):
        calls.append((url, json))
        if url.endswith("/messages"):
            return DummyAnthropicOK()
        return DummyOpenAIEmpty()

    with patch("backend.services.ai_service.httpx.AsyncClient.post", new=fake_post):
        reply = await call_commandcode_chat(
            [{"role": "user", "content": "Respond with just the word READY."}],
            api_key="cmd_test_key_123",
        )

    assert reply == "READY"
    assert len(calls) == 2
    assert calls[0][0].endswith("/chat/completions")
    assert calls[0][1]["max_tokens"] == 320
    assert calls[1][0].endswith("/messages")


@pytest.mark.asyncio
async def test_commandcode_keeps_short_budget_and_does_not_auto_continue():
    turns = []

    class RespChunk1:
        status_code = 200
        text = "{}"

        def json(self):
            return {
                "choices": [
                    {
                        "message": {"content": "LFP banks split evenly — **BESS Unit 1 at 34.0 kW / 74.5"},
                        "finish_reason": "length",
                    }
                ]
            }

    async def fake_post(self, url, headers=None, json=None):
        turns.append(json["messages"])
        return RespChunk1()

    with patch("backend.services.ai_service.httpx.AsyncClient.post", new=fake_post):
        reply = await call_commandcode_chat(
            [{"role": "user", "content": "Explain the balance"}],
            api_key="cmd_test_key_123",
        )

    assert len(turns) == 1
    assert reply == "LFP banks split evenly — **BESS Unit 1 at 34.0 kW / 74.5"


@pytest.mark.asyncio
async def test_ai_routes_and_pdf_export_hook(seeded_ai_db):
    async def override_get_db():
        async with seeded_ai_db() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db
    try:
        token = create_access_token(user_id=1, email="viewer@surya.local", role="viewer", token_version=1)
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            status_resp = await client.get("/api/v1/ai/status")
            assert status_resp.status_code == 200
            status_body = status_resp.json()
            assert status_body["provider"] == "Command Code"
            assert status_body["model"] == "deepseek/deepseek-v4.1-flash"

            no_key_resp = await client.post(
                "/api/v1/ai/chat",
                json={"message": "Explain this page"},
            )
            assert no_key_resp.status_code == 503
            assert no_key_resp.json()["error"]["code"] == "COMMANDCODE_NOT_CONFIGURED"

            with patch("backend.api.routes_ai.resolve_commandcode_api_key", return_value="cmd_test_key_123"), patch(
                "backend.api.routes_ai.call_commandcode_chat",
                new=AsyncMock(return_value="3 PM discharge saved INR 420."),
            ):
                chat_resp = await client.post(
                    "/api/v1/ai/chat",
                    headers={
                        "Authorization": f"Bearer {token}",
                    },
                    json={
                        "message": "Why did the battery discharge at 3 PM?",
                        "page_context": {"view_state": "console", "active_tab": "Battery BESS"},
                    },
                )
            assert chat_resp.status_code == 200
            chat_data = chat_resp.json()
            assert chat_data["model"] == "deepseek/deepseek-v4.1-flash"
            assert chat_data["used_live_telemetry"] is True

            async def fake_stream(*args, **kwargs):
                yield "Short "
                yield "answer."

            with patch("backend.api.routes_ai.resolve_commandcode_api_key", return_value="cmd_test_key_123"), patch(
                "backend.api.routes_ai.stream_commandcode_chat",
                new=fake_stream,
            ):
                stream_resp = await client.post(
                    "/api/v1/ai/chat/stream",
                    json={"message": "Give me a short answer"},
                )
            assert stream_resp.status_code == 200
            assert '"type": "token", "content": "Short "' in stream_resp.text
            assert '"type": "token", "content": "answer."' in stream_resp.text
            assert '"type": "done"' in stream_resp.text

        # Verify ExportService generates valid PDF cleanly both with AI summary and fallback on error
        async with seeded_ai_db() as session:
            export_svc = ExportService(session)
            with patch(
                "backend.services.ai_service.call_commandcode_chat",
                new=AsyncMock(return_value="Strong solar & BESS utilization kept grid costs down."),
            ):
                pdf_with_ai = await export_svc.generate_pdf_report(site_id=1, ai_api_key="cmd_test_key_123")
            assert pdf_with_ai.startswith(b"%PDF")

            with patch(
                "backend.services.ai_service.call_commandcode_chat",
                new=AsyncMock(side_effect=RuntimeError("Upstream unavailable")),
            ):
                pdf_fallback = await export_svc.generate_pdf_report(site_id=1, ai_api_key="cmd_test_key_123")
            assert pdf_fallback.startswith(b"%PDF")
    finally:
        app.dependency_overrides.clear()
