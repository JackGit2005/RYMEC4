"""Public daily Agmarknet-derived market prices for the full produce catalog.

This is deliberately separate from the historical analytics dataset: a current reported
mandi price does not imply that AGRI INTELLIGENCE has enough history to forecast it.
"""

import json
from datetime import UTC, datetime
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from fastapi import APIRouter, HTTPException, Query

from app.core.catalog import CROPS
from app.core.catalog import crop as get_crop

router = APIRouter(prefix="/produce", tags=["Produce market"])


@router.get("/catalog", summary="Vegetable and fruit catalog")
def produce_catalog():
    return {
        "crops": [
            {
                "id": item.id,
                "name": item.name,
                "category": item.category,
                "market_name": item.market_name,
                "has_bundled_demo_history": item.id in {"tomato", "onion"},
            }
            for item in CROPS
        ]
    }


@router.get("/prices", summary="Latest daily Agmarknet-derived mandi prices for a produce item")
def produce_prices(
    commodity: str = Query(min_length=2, max_length=64),
    state: str = Query(default="Karnataka", min_length=2, max_length=80),
    district: str | None = Query(default=None, max_length=80),
    market: str | None = Query(default=None, max_length=100),
):
    """Fetch the latest available daily market report. Empty data is a valid no-report result."""
    try:
        item = get_crop(commodity)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail="Produce item is not in the catalog.") from exc

    if not item.market_name:
        raise HTTPException(status_code=422, detail="No Agmarknet commodity mapping is configured.")

    params = {"commodity": item.market_name, "state": state, "limit": 1000}
    if district and district.strip():
        params["district"] = district.strip()
    if market and market.strip():
        params["market"] = market.strip()
    query = urlencode(params)
    url = f"https://api.dharun.dev/v1/mandi?{query}"
    request = Request(url, headers={"Accept": "application/json", "User-Agent": "AgriIntelligence/1.0"})
    try:
        with urlopen(request, timeout=12) as response:
            payload = json.loads(response.read().decode("utf-8"))
    except (HTTPError, URLError, TimeoutError, OSError, json.JSONDecodeError) as exc:
        raise HTTPException(
            status_code=502,
            detail="The daily mandi price service is temporarily unavailable. Please try again.",
        ) from exc

    source = payload.get("meta", {}).get("source", {})
    return {
        "commodity": item.id,
        "commodity_name": item.name,
        "category": item.category,
        "agmarknet_name": item.market_name,
        "state": state,
        "data": payload.get("data", []),
        "total": payload.get("meta", {}).get("total", len(payload.get("data", []))),
        "note": payload.get("meta", {}).get(
            "note", "Daily market-reported prices; not a guaranteed sale price."
        ),
        "source": {
            "name": source.get("name", "Current daily price of various commodities (Mandi)"),
            "url": source.get("url", "https://www.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070"),
            "licence": source.get("licence", "Government Open Data License - India"),
            "attribution": source.get(
                "attribution", "Mandi prices from Agmarknet, published on data.gov.in."
            ),
            "retrieved": source.get("retrieved"),
            "checked_at": datetime.now(UTC).isoformat(),
        },
    }
