"""Read-only data tools for the voice assistant (ElevenLabs client tools call these through the browser).

Every tool:
- takes plain names the farmer said ("tomato", "Kolar", "Karnataka") or ids, and resolves them only
  against the crop master, the States/UTs list and the mandi directory built from stored records;
- returns compact JSON with dates, sources and data kind so the agent can quote them;
- never writes, deletes or changes records, and never invents a value that is not stored.
"""

from __future__ import annotations

import json
import statistics
from functools import lru_cache
from pathlib import Path
from typing import Any

from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.errors import AppError
from app.repositories import records as rec_repo
from app.schemas.market import CompareMarket, CompareRequest, SimulateRequest
from app.services.assistant import nlu
from app.services.market import crop_master, hub, regions

MAX_ROWS = 8
PAGES_FILE = Path(__file__).resolve().parents[2] / "data" / "website_pages.json"


class ToolInputError(AppError):
    """Something the farmer named is not known to the app (shown to the agent, not as a server error)."""

    status_code = 404
    code = "not_found"


# ---------------------------------------------------------------- resolvers


def resolve_crop(db: Session, crop: str | None, lang: str = "en") -> str | None:
    if not crop:
        return None
    raw = crop.strip()
    if crop_master.get(db, raw.lower().replace(" ", "_")):
        return raw.lower().replace(" ", "_")
    cid = crop_master.match(db, raw)
    if cid:
        return cid
    hits = crop_master.search(db, raw, limit=1)
    if hits:
        return hits[0]["id"]
    raise ToolInputError(
        f"No crop called '{raw}' in the AgriSense crop list.",
        code="unknown_crop",
        details={"asked": raw},
    )


def resolve_state(state: str | None) -> str | None:
    if not state:
        return None
    s = state.strip()
    if regions.region(s.upper()):
        return s.upper()
    code = regions.state_code(s)
    if code:
        return code
    raise ToolInputError(
        f"'{s}' is not an Indian State or Union Territory known to AgriSense.", code="unknown_state"
    )


def resolve_district(
    db: Session, district: str | None, state_code: str | None
) -> tuple[str | None, str | None]:
    """Returns (district, state_code) as stored in the mandi directory."""
    if not district:
        return None, state_code
    want = crop_master.norm(district)
    rows = rec_repo.districts(db, state_code)
    exact = [(c, d) for c, d, _ in rows if crop_master.norm(d) == want]
    part = [(c, d) for c, d, _ in rows if want and want in crop_master.norm(d)]
    found = exact or part
    if not found:
        raise ToolInputError(
            f"No mandi with stored records in a district called '{district}'.",
            code="unknown_district",
            details={"hint": "Use get_available_locations to list districts that have data."},
        )
    code, name = found[0]
    return name, code


def resolve_market(
    db: Session, market: str | None, state_code: str | None = None, district: str | None = None
) -> dict[str, Any] | None:
    if not market:
        return None
    m = rec_repo.mandi(db, market)
    if m:
        return _mandi(m)
    q = market.strip()
    rows = rec_repo.mandis(db, state_code=state_code, district=district, q=q, limit=10)
    if not rows and (state_code or district):
        rows = rec_repo.mandis(db, q=q, limit=10)
    if not rows:
        raise ToolInputError(
            f"No mandi called '{market}' has stored records.",
            code="unknown_market",
            details={"hint": "Use get_available_locations to list mandis that have data."},
        )
    exact = [r for r in rows if crop_master.norm(r.name) == crop_master.norm(q)]
    if len(exact) == 1 or len(rows) == 1:
        return _mandi((exact or rows)[0])
    raise ToolInputError(
        f"Several mandis match '{market}'. Ask the farmer which one.",
        code="ambiguous_market",
        details={"candidates": [_mandi(r) for r in rows[:6]]},
    )


def _mandi(m: Any) -> dict[str, Any]:
    return {
        "market_key": m.key,
        "market": m.name,
        "district": m.district,
        "state": m.state,
        "state_code": m.state_code,
    }


def _crop_out(db: Session, cid: str, lang: str) -> dict[str, Any]:
    return {
        "crop_id": cid,
        "crop": crop_master.display_name(db, cid, lang),
        "crop_en": crop_master.display_name(db, cid, "en"),
    }


def _price_row(r: dict[str, Any]) -> dict[str, Any]:
    return {
        "market": r["market"],
        "market_key": r["market_key"],
        "district": r["district"],
        "state": r["state"],
        "variety": r.get("variety"),
        "min_price": r.get("min_price"),
        "max_price": r.get("max_price"),
        "modal_price": r.get("modal_price"),
        "arrival_qtl": r.get("arrival_qtl"),
        "date": r.get("date"),
        "unusual_price": r.get("price_flag"),
    }


def _source_info(summary: dict[str, Any]) -> dict[str, Any]:
    f = summary.get("freshness") or {}
    return {
        "sources": summary.get("sources", []),
        "data_kinds": summary.get("data_kinds", []),
        "latest_date": summary.get("latest_date"),
        "freshness": f.get("status"),
        "age_days": f.get("age_days"),
        "synthetic_warning": "synthetic" in (summary.get("data_kinds") or []),
    }


def _area(db: Session, state: str | None, district: str | None) -> tuple[str | None, str | None]:
    sc = resolve_state(state)
    d, sc = resolve_district(db, district, sc)
    return sc, d


# ---------------------------------------------------------------- tools


def get_market_prices(
    db: Session,
    settings: Settings,
    *,
    crop: str,
    state: str | None = None,
    district: str | None = None,
    market: str | None = None,
    date_from: str | None = None,
    date_to: str | None = None,
    lang: str = "en",
) -> dict[str, Any]:
    cid = resolve_crop(db, crop, lang)
    sc, d = _area(db, state, district)
    m = resolve_market(db, market, sc, d)
    if m and (date_from or date_to):
        h = hub.history(db, crop_id=cid, market_keys=[m["market_key"]], variety=None, days=1095)
        s = (h.get("series") or [{}])[0]
        pts = [
            p
            for p in s.get("points", [])
            if (not date_from or p["date"] >= date_from) and (not date_to or p["date"] <= date_to)
        ]
        return {
            "ok": True,
            **_crop_out(db, cid, lang),
            **m,
            "kind": "history",
            "points": pts[-31:],
            "points_total": len(pts),
            "note": "Reported prices per day in rupees per quintal. Only days with a report are listed.",
            "data_kinds": s.get("data_kinds", []),
        }
    res = hub.latest_prices(
        db, crop_id=cid, state_code=sc, district=d, market_key=m["market_key"] if m else None, limit=500
    )
    rows = res["rows"]
    usual = [r["modal_price"] for r in rows if not r.get("price_flag")]
    return {
        "ok": True,
        **_crop_out(db, cid, lang),
        "area": {"state_code": sc, "district": d, "market": m["market"] if m else None},
        "kind": "latest_reported_prices",
        "unit": "rupees per quintal",
        "mandis_reporting": len({r["market_key"] for r in rows}),
        "summary": {
            "median_modal_price": round(statistics.median(usual), 2) if usual else None,
            "lowest_modal_price": min(usual) if usual else None,
            "highest_modal_price": max(usual) if usual else None,
        },
        "rows": [_price_row(r) for r in rows[:MAX_ROWS]],
        "rows_omitted": max(0, len(rows) - MAX_ROWS),
        **_source_info(res["summary"]),
        "no_data": not rows,
    }


def get_price_forecast(
    db: Session,
    settings: Settings,
    *,
    crop: str,
    market: str | None = None,
    state: str | None = None,
    district: str | None = None,
    days: int = 7,
    lang: str = "en",
) -> dict[str, Any]:
    cid = resolve_crop(db, crop, lang)
    sc, d = _area(db, state, district)
    m = resolve_market(db, market, sc, d)
    if not m:
        latest = hub.latest_prices(db, crop_id=cid, state_code=sc, district=d, limit=200)["rows"]
        seen: dict[str, dict[str, Any]] = {}
        for r in latest:
            seen.setdefault(
                r["market_key"],
                {
                    "market_key": r["market_key"],
                    "market": r["market"],
                    "district": r["district"],
                    "state": r["state"],
                },
            )
        return {
            "ok": False,
            "code": "need_market",
            "message": "A forecast is made for one mandi. Ask the farmer which mandi.",
            **_crop_out(db, cid, lang),
            "candidates": list(seen.values())[:6],
        }
    fc = hub.forecast(db, settings, crop_id=cid, market_key=m["market_key"], variety=None, horizon=days)
    sel = next((x for x in fc["models"] if x.get("id") == fc["selected_model"]), {})
    return {
        "ok": True,
        **_crop_out(db, cid, lang),
        **m,
        "kind": "forecast",
        "unit": "rupees per quintal",
        "last_observed": {"date": fc["last_observed_date"], "modal_price": fc["last_price"]},
        "forecast": fc["forecast"],
        "interval_level": fc.get("interval_level"),
        "method": fc["selected_model"],
        "baseline_method": fc["baseline_model"],
        "accuracy_on_past_data": {
            "mae_rupees": sel.get("mae"),
            "mape_pct": sel.get("mape"),
            "beats_baseline": sel.get("beats_baseline"),
            "evaluation": fc["evaluation"],
        },
        "limitations": fc["limitations"],
        "data_kinds": fc.get("data_kinds", []),
        "important": "Forecasts are estimates from past prices, not guaranteed selling prices. 'lower' and 'upper' give the likely range.",
    }


def get_best_market(
    db: Session,
    settings: Settings,
    *,
    crop: str,
    quantity_qtl: float = 10,
    state: str | None = None,
    district: str | None = None,
    markets: list[str] | None = None,
    transport_cost_per_qtl: float | None = None,
    other_expenses_per_qtl: float = 0,
    lang: str = "en",
) -> dict[str, Any]:
    cid = resolve_crop(db, crop, lang)
    sc, d = _area(db, state, district)
    if markets:
        keys = [resolve_market(db, x, sc, d)["market_key"] for x in markets[:8]]  # type: ignore[index]
    else:
        latest = hub.latest_prices(db, crop_id=cid, state_code=sc, district=d, limit=300)["rows"]
        keys = list(dict.fromkeys(r["market_key"] for r in latest if not r.get("price_flag")))[:8]
    if not keys:
        return {
            "ok": True,
            **_crop_out(db, cid, lang),
            "no_data": True,
            "message": "No recent prices for this crop in this area.",
        }
    req = CompareRequest(
        crop_id=cid,
        quantity_qtl=quantity_qtl,
        markets=[CompareMarket(market_key=k, transport_cost_per_qtl=transport_cost_per_qtl) for k in keys],
        transport_rate_per_qtl_per_km=0,
        other_expenses_per_qtl=other_expenses_per_qtl,
    )
    res = hub.compare(db, req)
    rows = [r for r in res["rows"] if r.get("available") and not r.get("stale")]
    rows.sort(key=lambda r: -r["price"])
    costs_known = transport_cost_per_qtl is not None
    out_rows = [
        {
            "market": r["market"],
            "district": r.get("district"),
            "state": r.get("state"),
            "modal_price": r["price"],
            "price_date": r["price_date"],
            "gross_revenue": r["gross"],
            "transport_total": r.get("transport_total") if costs_known else None,
            "other_expenses_total": r.get("other_expenses_total"),
            "estimated_net_revenue": r.get("net") if costs_known else None,
        }
        for r in rows[:MAX_ROWS]
    ]
    if costs_known:
        out_rows.sort(key=lambda r: -(r["estimated_net_revenue"] or 0))
    return {
        "ok": True,
        **_crop_out(db, cid, lang),
        "quantity_qtl": quantity_qtl,
        "kind": "market_comparison",
        "ranked_by": "estimated_net_revenue" if costs_known else "reported_price_only",
        "rows": out_rows,
        "costs_included": {
            "transport_per_qtl": transport_cost_per_qtl,
            "other_expenses_per_qtl": other_expenses_per_qtl,
        },
        "warning": None
        if costs_known
        else "Transport cost is unknown, so this compares reported prices only. It cannot say which mandi gives the most money after costs. Ask the farmer for the transport cost, or use the Best Market page.",
        "stale_or_missing": [r["market"] for r in res["rows"] if not r.get("available") or r.get("stale")],
    }


def get_supply_demand(
    db: Session,
    settings: Settings,
    *,
    crop: str,
    state: str | None = None,
    district: str | None = None,
    market: str | None = None,
    lang: str = "en",
) -> dict[str, Any]:
    cid = resolve_crop(db, crop, lang)
    sc, d = _area(db, state, district)
    m = resolve_market(db, market, sc, d)
    sg = hub.signals(db, crop_id=cid, state_code=sc, district=d, market_key=m["market_key"] if m else None)
    markets = []
    for x in sg["markets"][:MAX_ROWS]:
        ratio = x.get("arrival_ratio")
        rules = sg["rules"]
        status = (
            None
            if ratio is None
            else "excess_supply"
            if ratio >= rules["excess_arrival_ratio"]
            else "shortage"
            if ratio <= rules["shortage_arrival_ratio"]
            else "normal"
        )
        markets.append(
            {
                "market": x["market"],
                "district": x["district"],
                "state": x["state"],
                "last_date": x.get("last_date"),
                "reported_arrivals_qtl_per_day": x.get("supply_qtl_per_day"),
                "estimated_normal_arrivals_qtl_per_day": x.get("normal_arrivals_qtl_per_day"),
                "estimated_demand_qtl_per_day": x.get("estimated_demand_qtl_per_day"),
                "demand_basis": x.get("demand_basis"),
                "arrivals_vs_normal": ratio,
                "estimated_surplus_qtl_per_day": x.get("estimated_surplus_qtl_per_day"),
                "status": status,
                "recent_price": x.get("recent_price"),
                "price_change_pct": x.get("price_change_pct"),
            }
        )
    alerts = [
        {"type": a["type"], "severity": a["severity"], "market": a["market"], "value": a.get("value")}
        for a in sg["alerts"][:MAX_ROWS]
    ]
    return {
        "ok": True,
        **_crop_out(db, cid, lang),
        "kind": "supply_demand",
        "markets": markets,
        "alerts": alerts,
        "important": "Arrivals are reported supply. Demand is NOT reported by mandis: the 'estimated demand' is the app's normal level from past arrivals, an estimate, not consumer demand.",
        **_source_info(sg["summary"]),
        "no_data": not markets,
    }


def run_market_simulation(
    db: Session,
    settings: Settings,
    *,
    crop: str,
    market: str,
    arrival_change_pct: float,
    demand_change_pct: float | None = None,
    lang: str = "en",
) -> dict[str, Any]:
    cid = resolve_crop(db, crop, lang)
    m = resolve_market(db, market)
    res = hub.simulate(
        db, SimulateRequest(crop_id=cid, market_key=m["market_key"], arrival_change_pct=arrival_change_pct)
    )  # type: ignore[index]
    return {
        "ok": True,
        **_crop_out(db, cid, lang),
        **m,  # type: ignore[dict-item]
        "kind": "simulated",
        "based_on_date": res["last_date"],
        "original": {"arrivals_qtl": res["base_arrivals_qtl"], "modal_price": res["baseline"]["price"]},
        "scenario": {
            "arrival_change_pct": arrival_change_pct,
            "arrivals_qtl": res["scenario_arrivals_qtl"],
            "modal_price": res["scenario"]["price"],
        },
        "price_change_pct": res["price_change_pct"],
        "price_response_basis": res["flexibility_basis"],
        "demand_change_pct": None,
        "warnings": [
            "This is a simulation, not a forecast and not a recorded price. Stored records are not changed.",
            *(
                ["Demand changes cannot be simulated: AgriSense only models a change in arrivals."]
                if demand_change_pct
                else []
            ),
            *(
                [
                    "Too little history to estimate how this mandi's price reacts; a default assumption was used."
                ]
                if res["flexibility_basis"] != "estimated_from_history"
                else []
            ),
        ],
        "data_kinds": res.get("data_kinds", []),
    }


def get_crop_information(db: Session, settings: Settings, *, crop: str, lang: str = "en") -> dict[str, Any]:
    cid = resolve_crop(db, crop, lang)
    c = crop_master.get(db, cid) or {}
    return {
        "ok": True,
        **_crop_out(db, cid, lang),
        "names": c.get("names", {}),
        "category": c.get("category"),
        "shelf_life_days": c.get("shelf_life_days"),
        "seasons": c.get("seasons", []),
        "varieties_reported": [{"name": v or "—", "records": n} for v, n in rec_repo.varieties(db, cid)][:12],
        "latest_report_date": (lambda d: d.isoformat() if d else None)(rec_repo.latest_date(db, crop_id=cid)),
    }


@lru_cache(maxsize=1)
def _pages() -> dict[str, Any]:
    return json.loads(PAGES_FILE.read_text(encoding="utf-8"))


def get_website_help(
    db: Session, settings: Settings, *, topic: str | None = None, lang: str = "en"
) -> dict[str, Any]:
    pages = _pages()["pages"]
    if topic:
        t = crop_master.norm(topic)
        hit = [
            p
            for p in pages
            if t in (crop_master.norm(p["id"]), crop_master.norm(p["name"]))
            or any(t in crop_master.norm(k) for k in p.get("keywords", []))
        ]
        if hit:
            return {"ok": True, "pages": hit}
    return {"ok": True, "pages": [{k: p[k] for k in ("id", "name", "route", "purpose")} for p in pages]}


def get_available_locations(
    db: Session,
    settings: Settings,
    *,
    state: str | None = None,
    district: str | None = None,
    lang: str = "en",
) -> dict[str, Any]:
    sc = resolve_state(state)
    if district:
        d, sc = resolve_district(db, district, sc)
        rows = rec_repo.mandis(db, state_code=sc, district=d, limit=60)
        return {
            "ok": True,
            "level": "mandis",
            "state_code": sc,
            "district": d,
            "mandis": [r.name for r in rows],
            "count": len(rows),
        }
    if sc:
        rows = rec_repo.districts(db, sc)
        return {
            "ok": True,
            "level": "districts",
            "state_code": sc,
            "state": regions.state_name(sc),
            "districts": [{"district": dd, "mandis": n} for _, dd, n in rows],
            "count": len(rows),
        }
    counts: dict[str | None, int] = {}
    for c, _, n in rec_repo.districts(db):
        counts[c] = counts.get(c, 0) + n
    states = [
        {"state_code": r["code"], "state": r["name"], "mandis": counts.get(r["code"], 0)}
        for r in regions.regions()
    ]
    with_data = [s for s in states if s["mandis"]]
    return {
        "ok": True,
        "level": "states",
        "states_with_data": with_data,
        "states_without_data": [s["state"] for s in states if not s["mandis"]],
        "note": "Only places that appear in stored mandi records are listed. Coverage depends on what mandis have reported.",
    }


TOOLS = {
    "get_market_prices": get_market_prices,
    "get_price_forecast": get_price_forecast,
    "get_best_market": get_best_market,
    "get_supply_demand": get_supply_demand,
    "run_market_simulation": run_market_simulation,
    "get_crop_information": get_crop_information,
    "get_website_help": get_website_help,
    "get_available_locations": get_available_locations,
}

__all__ = ["TOOLS", "ToolInputError", "nlu"]
