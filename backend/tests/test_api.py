"""API endpoint tests — shape, vehicle params, production mode, error handling."""
import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
from main import app


@pytest_asyncio.fixture
async def client():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
        yield c


@pytest.mark.asyncio
async def test_health_ok(client):
    resp = await client.get("/api/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert "provider" in data
    assert "google_key_configured" in data
    assert "apple_mapkit_configured" in data
    assert "app_env" in data


@pytest.mark.asyncio
async def test_demo_endpoint_shape(client):
    resp = await client.get("/api/demo")
    assert resp.status_code == 200
    data = resp.json()
    assert data["origin"] == "San Francisco, CA"
    assert data["is_mock"] is True
    assert len(data["routes"]) >= 2
    assert "travel_mode" in data
    assert "vehicle_emission_type" in data

    route = data["routes"][0]
    required = {
        "id", "provider", "eta_minutes", "distance_km", "distance_miles",
        "congestion_score", "emissions_score", "overall_score",
        "recommendation_label", "polyline", "explanation", "travel_mode",
    }
    assert required.issubset(set(route.keys()))


@pytest.mark.asyncio
async def test_compare_default_vehicle_params(client):
    """compare should accept a request with no vehicle params and use defaults."""
    resp = await client.post("/api/routes/compare",
                             json={"origin": "San Francisco, CA", "destination": "Oakland, CA"})
    assert resp.status_code == 200
    data = resp.json()
    assert len(data["routes"]) >= 1
    assert data["travel_mode"] == "DRIVE"
    assert data["vehicle_emission_type"] == "GASOLINE"


@pytest.mark.asyncio
async def test_compare_routes_mock_fallback(client, monkeypatch):
    """When key is cleared at runtime, compare must use mock in dev mode."""
    import app.config as cfg
    monkeypatch.setattr(cfg.settings, "google_maps_api_key", "")
    monkeypatch.setattr(cfg.settings, "use_mock_provider", False)
    monkeypatch.setattr(cfg.settings, "app_env", "development")

    resp = await client.post("/api/routes/compare",
                             json={"origin": "San Francisco, CA", "destination": "Oakland, CA"})
    assert resp.status_code == 200
    data = resp.json()
    assert len(data["routes"]) >= 1
    assert data["is_mock"] is True


@pytest.mark.asyncio
async def test_compare_production_fails_without_key(client, monkeypatch):
    """Production mode must return 503 when no API key, not silently mock."""
    import app.config as cfg
    monkeypatch.setattr(cfg.settings, "google_maps_api_key", "")
    monkeypatch.setattr(cfg.settings, "app_env", "production")

    resp = await client.post("/api/routes/compare",
                             json={"origin": "A", "destination": "B"})
    assert resp.status_code == 503


@pytest.mark.asyncio
async def test_compare_missing_destination(client):
    resp = await client.post("/api/routes/compare", json={"origin": "San Francisco"})
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_score_weights_sum_to_one(client):
    resp = await client.get("/api/demo")
    weights = resp.json()["score_weights"]
    assert abs(sum(weights.values()) - 1.0) < 0.01


@pytest.mark.asyncio
async def test_demo_routes_have_miles(client):
    resp = await client.get("/api/demo")
    for route in resp.json()["routes"]:
        assert route["distance_miles"] > 0
        assert route["distance_miles"] == pytest.approx(route["distance_km"] * 0.621371, rel=1e-2)
