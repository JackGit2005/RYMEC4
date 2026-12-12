"""AgriSense Voice Assistant endpoints.

- GET  /voice/config            whether voice is set up (never returns keys)
- POST /voice/session           short-lived ElevenLabs conversation token (API key stays on the server)
- POST /assistant/tools/{name}  read-only data tools the voice agent calls through the browser

Every tool takes a validated body, is rate limited per client, reads stored records only and never
writes, deletes or changes them. There is no SQL, code or URL parameter anywhere.
"""

from __future__ import annotations

import logging
from typing import Annotated, Any, Literal

from fastapi import APIRouter, Path, Request
from pydantic import BaseModel, ConfigDict, Field, ValidationError

from app.api.routes.analytics import SettingsDep
from app.core.errors import AppError, ValidationFailedError
from app.core.ratelimit import RateLimiter, client_id
from app.db.session import DbSession
from app.services.assistant import tools as T
from app.services.assistant import voice

logger = logging.getLogger(__name__)
router = APIRouter(tags=["Voice assistant"])

voice_limiter = RateLimiter("voice_session", 6)
tool_limiter = RateLimiter("assistant_tools", 60)

Lang = Literal["en", "kn", "hi", "mr", "te", "ta", "ml"]
Name = Annotated[str, Field(min_length=1, max_length=80, pattern=r"^[^<>{}\[\]`$;\\]+$")]
OptName = Name | None
Date = Annotated[str, Field(pattern=r"^\d{4}-\d{2}-\d{2}$")]


class _Base(BaseModel):
    model_config = ConfigDict(extra="ignore", str_strip_whitespace=True)
    lang: Lang = "en"


class PricesIn(_Base):
    crop: Name
    state: OptName = None
    district: OptName = None
    market: OptName = None
    date_from: Date | None = None
    date_to: Date | None = None


class ForecastIn(_Base):
    crop: Name
    market: OptName = None
    state: OptName = None
    district: OptName = None
    days: int = Field(default=7, ge=1, le=14)


class BestMarketIn(_Base):
    crop: Name
    quantity_qtl: float = Field(default=10, gt=0, le=100000)
    state: OptName = None
    district: OptName = None
    markets: list[Name] | None = Field(default=None, max_length=8)
    transport_cost_per_qtl: float | None = Field(default=None, ge=0, le=100000)
    other_expenses_per_qtl: float = Field(default=0, ge=0, le=100000)


class SupplyIn(_Base):
    crop: Name
    state: OptName = None
    district: OptName = None
    market: OptName = None


class SimulateIn(_Base):
    crop: Name
    market: Name
    arrival_change_pct: float = Field(ge=-90, le=300)
    demand_change_pct: float | None = Field(default=None, ge=-90, le=300)


class CropIn(_Base):
    crop: Name


class HelpIn(_Base):
    topic: OptName = None


class LocationsIn(_Base):
    state: OptName = None
    district: OptName = None


SCHEMAS: dict[str, type[_Base]] = {
    "get_market_prices": PricesIn,
    "get_price_forecast": ForecastIn,
    "get_best_market": BestMarketIn,
    "get_supply_demand": SupplyIn,
    "run_market_simulation": SimulateIn,
    "get_crop_information": CropIn,
    "get_website_help": HelpIn,
    "get_available_locations": LocationsIn,
}
assert set(SCHEMAS) == set(T.TOOLS), "every tool needs a validated input model"


@router.get("/voice/config", summary="Whether the voice assistant is configured (never returns keys)")
def voice_config(settings: SettingsDep):
    return voice.public_config(settings)


@router.post("/voice/session", summary="Start a voice conversation: returns a short-lived token")
def voice_session(settings: SettingsDep, request: Request):
    voice_limiter.check(client_id(request), settings.voice_session_rate_limit_per_minute)
    return voice.conversation_token(settings)


@router.get("/assistant/tools", summary="Names of the read-only assistant data tools")
def list_tools():
    return {"tools": [{"name": n, "parameters": m.model_json_schema()} for n, m in SCHEMAS.items()]}


@router.post("/assistant/tools/{name}", summary="Run one read-only assistant data tool")
def run_tool(
    db: DbSession,
    settings: SettingsDep,
    request: Request,
    body: dict[str, Any],
    name: str = Path(pattern=r"^[a-z_]{3,40}$"),
):
    tool_limiter.check(client_id(request), settings.assistant_tool_rate_limit_per_minute)
    schema = SCHEMAS.get(name)
    if schema is None:
        raise AppError("Unknown assistant tool.", code="unknown_tool", details={"tools": sorted(SCHEMAS)})
    try:
        args = schema.model_validate(body)
    except ValidationError as exc:
        fields = [
            {"field": ".".join(str(p) for p in e["loc"]), "problem": e["msg"]}
            for e in exc.errors(include_url=False)
        ]
        raise ValidationFailedError("Some tool parameters are not valid.", details=fields) from None
    try:
        return T.TOOLS[name](db, settings, **args.model_dump())
    except AppError as exc:
        # Expected problems (unknown crop, ambiguous mandi, too little history) go back to the agent as
        # data so it can explain them to the farmer; they are not server errors.
        return {"ok": False, "code": exc.code, "message": exc.message, "details": exc.details}
