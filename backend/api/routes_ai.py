import json
from typing import Annotated, Any, AsyncIterator, Dict, List, Optional, Tuple

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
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
    stream_commandcode_chat,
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
async def ai_status() -> Dict[str, Any]:
    """Reports locked Command Code provider metadata and key availability."""
    resolved = resolve_commandcode_api_key()
    return {
        "provider": COMMANDCODE_PROVIDER_NAME,
        "model": COMMANDCODE_MODEL_ID,
        "endpoint": COMMANDCODE_CHAT_COMPLETIONS_URL,
        "docs_url": "https://commandcode.ai/docs/provider",
        "key_configured": bool(resolved),
        "server_key_configured": bool(resolve_commandcode_api_key(None)),
    }


async def _build_ai_messages(
    payload: AIChatRequest,
    session: AsyncSession,
    current_user: Optional[User],
) -> Tuple[List[Dict[str, str]], bool]:
    """Builds the compact, telemetry-grounded prompt shared by JSON and SSE routes."""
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
        "You are SURYA Copilot. Answer like an expert operator assistant.\n"
        "Response rules:\n"
        "- Be brief and decisive: normally 2-5 short sentences and never more than 120 words.\n"
        "- Lead with the answer. Skip greetings, filler, repeated context, and long explanations.\n"
        "- Use at most 3 compact bullets only when they improve clarity.\n"
        "- Use only the visible screen and live telemetry below; never invent values or events.\n"
        "- If data is unavailable or a count is zero, say so plainly in one sentence.\n\n"
        f"CURRENT SCREEN:\n{json.dumps(page_json, separators=(',', ':'))}\n\n"
        + (
            f"LIVE TELEMETRY:\n{json.dumps(live_context, separators=(',', ':'))}"
            if live_context is not None
            else "LIVE TELEMETRY: Unavailable because the visitor is not signed in."
        )
    )

    messages: List[Dict[str, str]] = [{"role": "system", "content": system_prompt}]
    for turn in payload.history[-6:]:
        messages.append({"role": turn.role, "content": turn.content})
    messages.append({"role": "user", "content": payload.message})
    return messages, live_context is not None


def _require_server_key() -> str:
    resolved_key = resolve_commandcode_api_key()
    if resolved_key:
        return resolved_key
    raise HTTPException(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        detail={
            "code": "COMMANDCODE_NOT_CONFIGURED",
            "message": "SURYA AI is temporarily unavailable.",
        },
    )


def _sse(payload: Dict[str, Any]) -> str:
    return f"data: {json.dumps(payload, ensure_ascii=False)}\n\n"


@router.post("/chat", summary="Ask SURYA AI Copilot using Command Code DeepSeek V4.1 Flash")
async def ai_chat(
    payload: AIChatRequest,
    session: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[Optional[User], Depends(get_optional_user)],
) -> Dict[str, Any]:
    """
    Answers questions about the SURYA website, explains the currently viewed screen,
    and answers telemetry questions using Command Code (`deepseek/deepseek-v4.1-flash`).
    """
    resolved_key = _require_server_key()
    messages, used_live_telemetry = await _build_ai_messages(payload, session, current_user)

    try:
        reply = await call_commandcode_chat(
            messages=messages,
            api_key=resolved_key,
            temperature=0.25,
            max_tokens=320,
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
        "used_live_telemetry": used_live_telemetry,
    }


@router.post("/chat/stream", summary="Stream a concise SURYA AI Copilot answer token by token")
async def ai_chat_stream(
    payload: AIChatRequest,
    session: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[Optional[User], Depends(get_optional_user)],
) -> StreamingResponse:
    """Streams OpenAI-compatible provider deltas to the browser as SSE events."""
    resolved_key = _require_server_key()
    messages, used_live_telemetry = await _build_ai_messages(payload, session, current_user)

    async def event_stream() -> AsyncIterator[str]:
        yield _sse(
            {
                "type": "meta",
                "provider": COMMANDCODE_PROVIDER_NAME,
                "model": COMMANDCODE_MODEL_ID,
                "used_live_telemetry": used_live_telemetry,
            }
        )
        try:
            async for token in stream_commandcode_chat(
                messages=messages,
                api_key=resolved_key,
                temperature=0.2,
                max_tokens=320,
            ):
                yield _sse({"type": "token", "content": token})
            yield _sse({"type": "done"})
        except CommandCodeAPIError as exc:
            yield _sse(
                {
                    "type": "error",
                    "code": "COMMANDCODE_UPSTREAM_ERROR",
                    "message": exc.message,
                }
            )

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache, no-transform",
            "X-Accel-Buffering": "no",
        },
    )
