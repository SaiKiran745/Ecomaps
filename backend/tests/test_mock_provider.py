"""Tests for the mock routing provider."""
import pytest
from app.providers.mock import MockRoutingProvider
from app.providers.base import RawRoute


@pytest.mark.asyncio
async def test_mock_returns_three_routes():
    provider = MockRoutingProvider()
    routes = await provider.get_routes("San Francisco, CA", "Oakland, CA")
    assert len(routes) == 3


@pytest.mark.asyncio
async def test_mock_route_fields():
    provider = MockRoutingProvider()
    routes = await provider.get_routes("A", "B")
    for r in routes:
        assert isinstance(r, RawRoute)
        assert r.duration_seconds > 0
        assert r.static_duration_seconds > 0
        assert r.distance_meters > 0
        assert r.polyline  # must have a non-empty encoded polyline


@pytest.mark.asyncio
async def test_mock_provider_name():
    assert MockRoutingProvider().provider_name == "mock"


@pytest.mark.asyncio
async def test_mock_routes_have_unique_ids():
    provider = MockRoutingProvider()
    routes = await provider.get_routes("X", "Y")
    ids = [r.id for r in routes]
    assert len(ids) == len(set(ids)), "Route IDs must be unique"
