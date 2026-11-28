import json
from typing import Annotated, Any, Dict, List, Optional

from fastapi import APIRouter, Depends, Header, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from backend.api.deps import get_current_user, security_bearer
from backend.db.database import get_db
from backend.models.user import User
from backend.services.ai_service import (
    COMMANDCODE_CHAT_COMPLETIONS_URL,
    COMMANDCODE_MODEL_ID,
    COMMANDCODE_PROVIDER_NAME,
    SURYA_PLATFORM_OVERVIEW,
    CommandCodeAPIError,
    build_site_telemetry_context,
    call_commandcode_chat,
    resolve_commandcode_api_key,
    verify_commandcode_key,
)

router = APIRouter(prefix="/api/v1/ai", tags=["SURYA AI Copilot"])


class ChatHistoryItem(BaseModel):
    role: str = Field(..., pattern="^(user|assistant)$")
    content: str = Field(..., min_length=1, max_length=4000)


class PageContextPayload(BaseModel):
    view_state: Optional[str] = Field(None, max_length=60)
    active_tab: Optional[str] = Field(None, max_length=80)
    url_path: Optional[str] = Field(None, max_length=200)
    headings: List[str] = Field(default_factory=list)
    visible_metrics_summary: Optional[str] = Field(None, max_length=4500)
    active_alerts: List[str] = Field(default_factory=list)


class AIChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=3000)
    site_id: int = Field(1, ge=1)
    page_context: Optional[PageContextPayload] = None
    history: List[ChatHistoryItem] = Field(default_factory=list)


class VerifyKeyRequest(BaseModel):
    api_key: Optional[str] = Field(None, min_length=6, max_length=300)


async def get_optional_user(
    credentials: Annotated[Optional[HTTPAuthorizationCredentials], Depends(security_bearer)],
    session: Annotated[AsyncSession, Depends(get_db)],
) -> Optional[User]:
    """Allows landing visitors to query website docs while giving signed-in users live DB context."""
    if not credentials or not credentials.credentials:
        return None
    try:
        return await get_current_user(credentials, session)
    except HTTPException:
        return None


@router.get("/status", summary="Get Command Code AI configuration status")
async def ai_status(
    x_commandcode_api_key: Optional[str] = Header(default=None, alias="X-CommandCode-Api-Key"),
) -> Dict[str, Any]:
    """Reports locked Command Code provider metadata and key availability."""
    resolved = resolve_commandcode_api_key(x_commandcode_api_key)
    return {
        "provider": COMMANDCODE_PROVIDER_NAME,
        "model": COMMANDCODE_MODEL_ID,
        "endpoint": COMMANDCODE_CHAT_COMPLETIONS_URL,
        "docs_url": "https://commandcode.ai/docs/provider",
        "key_configured": bool(resolved),
        "server_key_configured": bool(resolve_commandcode_api_key(None)),
    }


@router.post("/verify-key", summary="Verify Command Code Provider API key")
async def ai_verify_key(
    payload: Optional[VerifyKeyRequest] = None,
    x_commandcode_api_key: Optional[str] = Header(default=None, alias="X-CommandCode-Api-Key"),
) -> Dict[str, Any]:
    """Validates a Command Code API key directly against deepseek/deepseek-v4.1-flash."""
    candidate = (payload.api_key if payload else None) or x_commandcode_api_key
    if not candidate or not candidate.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "code": "MISSING_API_KEY",
                "message": "Provide a Command Code API key via header X-CommandCode-Api-Key or request body.",
            },
        )
    try:
        return await verify_commandcode_key(candidate.strip())
    except CommandCodeAPIError as exc:
        raise HTTPException(
            status_code=exc.status_code if 400 <= exc.status_code < 600 else 502,
            detail={"code": "COMMANDCODE_KEY_INVALID", "message": exc.message},
        ) from exc


@router.post("/chat", summary="Ask SURYA AI Copilot using Command Code DeepSeek V4.1 Flash")
async def ai_chat(
    payload: AIChatRequest,
    session: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[Optional[User], Depends(get_optional_user)],
    x_commandcode_api_key: Optional[str] = Header(default=None, alias="X-CommandCode-Api-Key"),
) -> Dict[str, Any]:
    """
    Answers questions about the SURYA website, explains the currently viewed screen,
    and answers telemetry questions using Command Code (`deepseek/deepseek-v4.1-flash`).
    """
    resolved_key = resolve_commandcode_api_key(x_commandcode_api_key)
    if not resolved_key:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "code": "COMMANDCODE_KEY_REQUIRED",
                "message": (
                    "Command Code API key is required. Add your key in the top-right User Menu "
                    "or inside the AI panel."
                ),
            },
        )

    live_context: Optional[Dict[str, Any]] = None
    if current_user is not None:
        live_context = await build_site_telemetry_context(session, site_id=payload.site_id)

    page_json = (
        payload.page_context.model_dump(exclude_none=True)
        if payload.page_context is not None
        else {}
    )

    system_prompt = (
        f"{SURYA_PLATFORM_OVERVIEW}\n\n"
        "You are SURYA Copilot, the embedded AI assistant running exclusively on "
        f"{COMMANDCODE_MODEL_ID} via {COMMANDCODE_PROVIDER_NAME}.\n"
        "Instructions:\n"
        "- Explain any part of the SURYA website clearly and cite what is currently visible on the user's screen.\n"
        "- For operational telemetry questions (e.g. battery discharge at 3 PM, savings this week vs last, "
        "building load shedding frequency, stale telemetry right now), rely strictly on the JSON live context & "
        "visible page snapshot provided below. Never fabricate timestamps, savings figures, or alert states.\n"
        "- If a database slice has 0 historical rows (for example 0 records in last week's window or 0 load-shed "
        "events recorded yet), state the exact count observed honestly and explain the policy rule as context.\n"
        "- Keep answers structured, concise, high-clarity, and operator-friendly.\n\n"
        f"CURRENT SCREEN SNAPSHOT:\n{json.dumps(page_json, indent=2)}\n\n"
        + (
            f"AUTHENTICATED LIVE DATABASE & TELEMETRY CONTEXT:\n{json.dumps(live_context, indent=2)}"
            if live_context is not None
            else "AUTHENTICATED LIVE DATABASE CONTEXT: Unavailable (visitor not signed in; explain public page & architecture)."
        )
    )

    messages: List[Dict[str, str]] = [{"role": "system", "content": system_prompt}]
    for turn in payload.history[-8:]:
        messages.append({"role": turn.role, "content": turn.content})
    messages.append({"role": "user", "content": payload.message})

    try:
        reply = await call_commandcode_chat(
            messages=messages,
            api_key=resolved_key,
            temperature=0.25,
            max_tokens=4096,
        )
    except CommandCodeAPIError as exc:
        raise HTTPException(
            status_code=exc.status_code if 400 <= exc.status_code < 600 else 502,
            detail={"code": "COMMANDCODE_UPSTREAM_ERROR", "message": exc.message},
        ) from exc

    return {
        "reply": reply,
        "provider": COMMANDCODE_PROVIDER_NAME,
        "model": COMMANDCODE_MODEL_ID,
        "used_live_telemetry": live_context is not None,
    }
