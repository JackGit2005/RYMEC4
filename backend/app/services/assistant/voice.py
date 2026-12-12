"""ElevenLabs voice session helper.

The ElevenLabs API key is read from the server environment only. The browser asks this backend for a
short-lived WebRTC conversation token for the configured agent; the key itself never leaves the server.
Without a key the agent must be public in ElevenLabs, and the browser connects with the agent ID only.
"""

from __future__ import annotations

import logging

import httpx

from app.core.config import Settings
from app.core.errors import AppError, ServiceUnavailableError

logger = logging.getLogger(__name__)

TOKEN_PATH = "/v1/convai/conversation/token"


class VoiceNotConfiguredError(AppError):
    status_code = 503
    code = "voice_not_configured"


def public_config(settings: Settings) -> dict[str, object]:
    return {
        "voice_configured": settings.voice_configured,
        "mode": settings.voice_mode,
        "connection_type": "webrtc" if settings.voice_mode == "token" else "websocket",
        "languages": ["en", "kn", "hi", "mr", "te", "ta", "ml"],
    }


def conversation_token(settings: Settings, transport: httpx.BaseTransport | None = None) -> dict[str, str]:
    if not settings.voice_configured:
        raise VoiceNotConfiguredError(
            "The voice assistant is not set up on this server yet. You can still type your question."
        )
    if settings.elevenlabs_api_key is None:
        # Public agent: no secret involved; the agent ID is public by design.
        return {
            "agent_id": settings.elevenlabs_agent_id.strip(),
            # WebSocket: the browser streams the microphone itself, which works on PCs where the
            # WebRTC call played the agent's voice but sent no microphone audio.
            "connection_type": "websocket",
            "mode": "public",
        }
    url = settings.elevenlabs_base_url.rstrip("/") + TOKEN_PATH
    try:
        with httpx.Client(timeout=settings.elevenlabs_timeout_seconds, transport=transport) as client:
            r = client.get(
                url,
                params={"agent_id": settings.elevenlabs_agent_id.strip()},
                headers={"xi-api-key": settings.elevenlabs_api_key.get_secret_value()},
            )
    except httpx.HTTPError as exc:
        logger.warning("ElevenLabs token request failed: %s", type(exc).__name__)
        raise ServiceUnavailableError(
            "Could not reach the voice service. Check the internet connection and try again.",
            code="voice_unreachable",
        ) from None
    if r.status_code in (401, 403):
        logger.warning("ElevenLabs rejected the API key (HTTP %s)", r.status_code)
        raise ServiceUnavailableError(
            "The voice service rejected this server's credentials. The administrator must check ELEVENLABS_API_KEY.",
            code="voice_auth_failed",
        )
    if r.status_code in (404, 422):
        logger.warning("ElevenLabs did not accept the agent ID (HTTP %s)", r.status_code)
        raise ServiceUnavailableError(
            "The voice agent was not found. The administrator must check ELEVENLABS_AGENT_ID.",
            code="voice_agent_not_found",
        )
    if r.status_code == 429:
        raise ServiceUnavailableError(
            "The voice service is busy or the monthly voice limit is used up. Please type your question instead.",
            code="voice_quota",
        )
    if r.status_code >= 400:
        logger.warning("ElevenLabs token request returned HTTP %s", r.status_code)
        raise ServiceUnavailableError(
            "The voice service is not available right now.", code="voice_unavailable"
        )
    try:
        token = r.json().get("token")
    except ValueError:
        token = None
    if not isinstance(token, str) or not token:
        raise ServiceUnavailableError("The voice service sent an unexpected reply.", code="voice_unavailable")
    return {"conversation_token": token, "connection_type": "webrtc", "mode": "token"}
