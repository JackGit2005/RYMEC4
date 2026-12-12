import json
from urllib.parse import parse_qs, urlparse

from app.api.routes import produce

API = "/api/v1"


class FakeResponse:
    def __init__(self, payload: dict):
        self.payload = payload

    def __enter__(self):
        return self

    def __exit__(self, *_args):
        return False

    def read(self):
        return json.dumps(self.payload).encode("utf-8")


def test_produce_catalog_covers_fruits_and_vegetables(client):
    response = client.get("/api/v1/produce/catalog")
    assert response.status_code == 200
    body = response.json()
    crops = {item["id"]: item for item in body["crops"]}
    assert len(crops) >= 40
    assert crops["potato"]["category"] == "vegetable"
    assert crops["mango"]["category"] == "fruit"
    assert crops["tomato"]["has_bundled_demo_history"] is True
    assert crops["banana"]["has_bundled_demo_history"] is False


def test_live_produce_prices_map_internal_crop_and_preserve_source(monkeypatch, client):
    captured = {}

    def fake_urlopen(request, timeout):
        captured["url"] = request.full_url
        captured["timeout"] = timeout
        return FakeResponse(
            {
                "data": [
                    {
                        "date": "2026-12-12",
                        "state": "Karnataka",
                        "district": "Dharwad",
                        "market": "APMC Hubballi",
                        "commodity": "Potato",
                        "variety": "Local",
                        "grade": "FAQ",
                        "min_price": 1200,
                        "max_price": 1800,
                        "modal_price": 1500,
                    }
                ],
                "meta": {
                    "total": 1,
                    "note": "Prices in rupees per quintal.",
                    "source": {
                        "name": "Agmarknet daily market reports",
                        "url": "https://www.data.gov.in/resource/example",
                        "licence": "Government Open Data License - India",
                        "attribution": "Mandi prices from Agmarknet.",
                        "retrieved": "2026-12-12T10:00:00Z",
                    },
                },
            }
        )

    monkeypatch.setattr(produce, "urlopen", fake_urlopen)
    response = client.get(
        "/api/v1/produce/prices",
        params={
            "commodity": "potato",
            "state": "Karnataka",
            "district": "Dharwad",
            "market": "APMC Hubballi",
        },
    )

    assert response.status_code == 200
    body = response.json()
    assert body["commodity"] == "potato"
    assert body["agmarknet_name"] == "Potato"
    assert body["data"][0]["modal_price"] == 1500
    assert body["source"]["licence"] == "Government Open Data License - India"

    query = parse_qs(urlparse(captured["url"]).query)
    assert query["commodity"] == ["Potato"]
    assert query["state"] == ["Karnataka"]
    assert query["district"] == ["Dharwad"]
    assert query["market"] == ["APMC Hubballi"]
    assert captured["timeout"] <= 15


def test_live_produce_prices_reject_unknown_catalog_item(client):
    response = client.get("/api/v1/produce/prices?commodity=dragonfruit&state=Karnataka")
    assert response.status_code == 404


def test_catalog_crop_is_allowed_for_analytics_but_requires_its_own_history(seeded):
    response = seeded.get(API + "/forecasts?commodity=potato&market=hubballi")
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "no_series"
