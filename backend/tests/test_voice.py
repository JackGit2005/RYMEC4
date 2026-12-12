"""AgriSense Voice Assistant: session token endpoint (ElevenLabs mocked) and the read-only data tools."""

import json
import re
from pathlib import Path

import httpx
import pytest
from pydantic import SecretStr

from app.api.routes import voice as voice_routes
from app.services.assistant import tools, voice

API = "/api/v1"
ROOT = Path(__file__).resolve().parents[2]


@pytest.fixture(autouse=True)
def _reset_limits():
    voice_routes.voice_limiter.reset()
    voice_routes.tool_limiter.reset()


@pytest.fixture
def data_client(client):
    assert client.post(f"{API}/sources/synthetic", json={"days": 120}).status_code == 201
    return client


def tool(c, name, **body):
    r = c.post(f"{API}/assistant/tools/{name}", json=body)
    assert r.status_code == 200, r.text
    return r.json()


# ------------------------------------------------------------------ voice session


def test_voice_config_without_key_uses_public_agent(client):
    r = client.get(f"{API}/voice/config").json()
    assert r["voice_configured"] is True and r["mode"] == "public"
    assert "key" not in json.dumps(r).lower()


def test_voice_session_public_agent_without_key(client, monkeypatch):
    def handler(req):  # pragma: no cover - must not be called
        raise AssertionError("no ElevenLabs call without a key")

    _mock_elevenlabs(monkeypatch, handler)
    r = client.post(f"{API}/voice/session")
    assert r.status_code == 200, r.text
    assert r.json() == {
        "agent_id": "agent_9701m9p1k2n3ek1942dwszt6zng6",
        "connection_type": "websocket",
        "mode": "public",
    }


def test_voice_session_not_configured(client, settings):
    settings.elevenlabs_agent_id = ""
    assert client.get(f"{API}/voice/config").json()["mode"] == "off"
    r = client.post(f"{API}/voice/session")
    assert r.status_code == 503
    assert r.json()["error"]["code"] == "voice_not_configured"


def _mock_elevenlabs(monkeypatch, handler):
    real = httpx.Client

    def fake_client(*a, **kw):
        kw["transport"] = httpx.MockTransport(handler)
        return real(*a, **kw)

    monkeypatch.setattr(voice.httpx, "Client", fake_client)


def _configure(settings):
    settings.elevenlabs_api_key = SecretStr("test-eleven-key")
    settings.elevenlabs_agent_id = "agent_test123"


def test_voice_session_returns_token_and_never_the_key(client, settings, monkeypatch):
    _configure(settings)
    seen = {}

    def handler(req: httpx.Request) -> httpx.Response:
        seen["url"], seen["key"] = str(req.url), req.headers.get("xi-api-key")
        return httpx.Response(200, json={"token": "short-lived-token"})

    _mock_elevenlabs(monkeypatch, handler)
    r = client.post(f"{API}/voice/session")
    assert r.status_code == 200, r.text
    assert r.json() == {
        "conversation_token": "short-lived-token",
        "connection_type": "webrtc",
        "mode": "token",
    }
    assert "test-eleven-key" not in r.text
    assert seen["key"] == "test-eleven-key"
    assert seen["url"].startswith(
        "https://api.elevenlabs.io/v1/convai/conversation/token?agent_id=agent_test123"
    )
    assert client.get(f"{API}/voice/config").json()["mode"] == "token"


@pytest.mark.parametrize(
    ("status", "code"),
    [
        (401, "voice_auth_failed"),
        (404, "voice_agent_not_found"),
        (429, "voice_quota"),
        (500, "voice_unavailable"),
    ],
)
def test_voice_session_errors_are_safe(client, settings, monkeypatch, status, code):
    _configure(settings)
    _mock_elevenlabs(monkeypatch, lambda req: httpx.Response(status, text="internal detail xyz"))
    r = client.post(f"{API}/voice/session")
    assert r.status_code == 503
    assert r.json()["error"]["code"] == code
    assert "internal detail" not in r.text and "test-eleven-key" not in r.text


def test_voice_session_network_down(client, settings, monkeypatch):
    _configure(settings)

    def handler(req):
        raise httpx.ConnectError("no route")

    _mock_elevenlabs(monkeypatch, handler)
    r = client.post(f"{API}/voice/session")
    assert r.status_code == 503 and r.json()["error"]["code"] == "voice_unreachable"


def test_voice_session_rate_limited(client, settings, monkeypatch):
    _configure(settings)
    settings.voice_session_rate_limit_per_minute = 2
    _mock_elevenlabs(monkeypatch, lambda req: httpx.Response(200, json={"token": "t"}))
    codes = [client.post(f"{API}/voice/session").status_code for _ in range(3)]
    assert codes == [200, 200, 429]


# ------------------------------------------------------------------ data tools


def test_tool_list_matches_tools():
    assert set(voice_routes.SCHEMAS) == set(tools.TOOLS)


def test_market_prices_tool_is_grounded(data_client):
    r = tool(data_client, "get_market_prices", crop="tomato", state="Karnataka")
    assert r["ok"] and r["crop_id"] == "tomato" and r["area"]["state_code"] == "KA"
    assert r["rows"] and r["rows"][0]["date"] and r["unit"] == "rupees per quintal"
    assert "synthetic" in json.dumps(r)  # demo data is labelled as such, never as government data


def test_tools_accept_regional_crop_names(data_client):
    assert tool(data_client, "get_market_prices", crop="ಟೊಮೇಟೊ")["crop_id"] == "tomato"
    assert tool(data_client, "get_crop_information", crop="प्याज")["crop_id"] == "onion"


def test_unknown_crop_and_state_are_explained(data_client):
    r = tool(data_client, "get_market_prices", crop="unobtainium")
    assert r == {**r, "ok": False, "code": "unknown_crop"}
    r = tool(data_client, "get_market_prices", crop="tomato", state="Atlantis")
    assert r["ok"] is False and r["code"] == "unknown_state"


def test_forecast_needs_a_mandi_then_forecasts(data_client):
    r = tool(data_client, "get_price_forecast", crop="onion")
    assert r["ok"] is False and r["code"] == "need_market" and r["candidates"]
    r = tool(data_client, "get_price_forecast", crop="onion", market="Lasalgaon")
    assert r["ok"] and len(r["forecast"]) == 7 and "not guaranteed" in r["important"]
    assert r["accuracy_on_past_data"]["mae_rupees"] is not None


def test_best_market_without_transport_does_not_invent_costs(data_client):
    r = tool(data_client, "get_best_market", crop="onion", quantity_qtl=20)
    assert r["ranked_by"] == "reported_price_only" and r["warning"]
    assert all(row["estimated_net_revenue"] is None for row in r["rows"])
    r = tool(data_client, "get_best_market", crop="onion", quantity_qtl=20, transport_cost_per_qtl=40)
    assert r["ranked_by"] == "estimated_net_revenue" and r["rows"][0]["estimated_net_revenue"] is not None


def test_supply_demand_labels_demand_as_estimate(data_client):
    r = tool(data_client, "get_supply_demand", crop="tomato")
    assert r["ok"] and "estimate" in r["important"]


def test_simulation_is_labelled_and_does_not_change_records(data_client):
    before = data_client.get(f"{API}/market-data/prices", params={"crop_id": "onion"})
    assert before.status_code == 200 and before.json()["rows"]
    r = tool(
        data_client,
        "run_market_simulation",
        crop="onion",
        market="Lasalgaon",
        arrival_change_pct=25,
        demand_change_pct=10,
    )
    assert r["ok"] and r["kind"] == "simulated"
    assert any("Demand changes cannot be simulated" in w for w in r["warnings"])
    after = data_client.get(f"{API}/market-data/prices", params={"crop_id": "onion"})
    assert before.json() == after.json()


def test_locations_and_help(data_client):
    r = tool(data_client, "get_available_locations")
    assert r["level"] == "states" and any(s["state_code"] == "KA" for s in r["states_with_data"])
    r = tool(data_client, "get_available_locations", state="Karnataka")
    assert r["level"] == "districts" and r["districts"]
    r = tool(data_client, "get_website_help", topic="forecast")
    assert r["pages"][0]["route"] == "/price-prediction"


@pytest.mark.parametrize(
    ("name", "body"),
    [
        ("get_market_prices", {}),
        ("get_market_prices", {"crop": "x" * 200}),
        ("get_market_prices", {"crop": "tomato; DROP TABLE records"}),
        ("get_market_prices", {"crop": "tomato", "date_from": "yesterday"}),
        ("get_price_forecast", {"crop": "tomato", "days": 90}),
        ("run_market_simulation", {"crop": "tomato", "market": "Kolar", "arrival_change_pct": 5000}),
        ("get_market_prices", {"crop": "tomato", "lang": "fr"}),
    ],
)
def test_tool_parameters_are_validated(data_client, name, body):
    r = data_client.post(f"{API}/assistant/tools/{name}", json=body)
    assert r.status_code == 422, r.text


def test_unknown_tool_rejected(client):
    r = client.post(f"{API}/assistant/tools/run_sql", json={"query": "select 1"})
    assert r.status_code == 400 and r.json()["error"]["code"] == "unknown_tool"


def test_tools_are_rate_limited(data_client, settings):
    settings.assistant_tool_rate_limit_per_minute = 2
    codes = [
        data_client.post(f"{API}/assistant/tools/get_website_help", json={}).status_code for _ in range(3)
    ]
    assert codes == [200, 200, 429]


def test_website_pages_match_frontend_navigation():
    pages = json.loads((ROOT / "backend/app/data/website_pages.json").read_text(encoding="utf-8"))["pages"]
    nav = (ROOT / "frontend/src/config/navigation.ts").read_text(encoding="utf-8")
    nav_paths = set(re.findall(r"path:\s*'([^']+)'", nav))
    assert {p["route"] for p in pages} == nav_paths
