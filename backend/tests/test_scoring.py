"""Tests for the scoring engine — normalisation, vehicle emissions, labels."""
import pytest
from app.providers.base import RawRoute
from app.scoring.scorer import _normalise, score_routes
from app.scoring.emissions import estimate_emissions_g


# ── _normalise ────────────────────────────────────────────────────────────────

def test_normalise_basic():
    result = _normalise([10.0, 20.0, 30.0], invert=False)
    assert result[0] == pytest.approx(0.0)
    assert result[2] == pytest.approx(1.0)


def test_normalise_inverted():
    result = _normalise([10.0, 20.0, 30.0], invert=True)
    assert result[0] == pytest.approx(1.0)
    assert result[2] == pytest.approx(0.0)


def test_normalise_all_equal():
    result = _normalise([5.0, 5.0, 5.0])
    assert all(v == pytest.approx(1.0) for v in result)


# ── emissions by vehicle ──────────────────────────────────────────────────────

def test_emissions_electric_is_zero():
    g = estimate_emissions_g(10.0, 0.3, 5.0, vehicle_emission_type="ELECTRIC", travel_mode="DRIVE")
    assert g == pytest.approx(0.0)


def test_emissions_walk_is_zero():
    g = estimate_emissions_g(5.0, 0.0, 0.0, vehicle_emission_type="NONE", travel_mode="WALK")
    assert g == pytest.approx(0.0)


def test_emissions_gasoline_positive():
    g = estimate_emissions_g(10.0, 0.2, 3.0, vehicle_emission_type="GASOLINE", travel_mode="DRIVE")
    assert g > 0


def test_emissions_hybrid_less_than_gasoline():
    g_gas = estimate_emissions_g(10.0, 0.2, 3.0, vehicle_emission_type="GASOLINE", travel_mode="DRIVE")
    g_hyb = estimate_emissions_g(10.0, 0.2, 3.0, vehicle_emission_type="HYBRID", travel_mode="DRIVE")
    assert g_hyb < g_gas


# ── score_routes ──────────────────────────────────────────────────────────────

def _make_routes(n: int = 3) -> list:
    return [
        RawRoute(
            id=f"route_{chr(97+i)}",
            provider="mock",
            duration_seconds=1200 + i * 300,
            static_duration_seconds=900 + i * 200,
            distance_meters=15000 + i * 2000,
            polyline="abc",
            travel_mode="DRIVE",
        )
        for i in range(n)
    ]


def test_score_routes_returns_n():
    assert len(score_routes(_make_routes(3))) == 3


def test_score_routes_sorted_descending():
    scores = [r.overall_score for r in score_routes(_make_routes(3))]
    assert scores == sorted(scores, reverse=True)


def test_score_routes_overall_in_range():
    for r in score_routes(_make_routes(3)):
        assert 0.0 <= r.overall_score <= 1.0


def test_score_routes_labels_assigned():
    labels = {r.recommendation_label for r in score_routes(_make_routes(3))}
    assert "Best Balanced" in labels


def test_score_routes_empty_input():
    assert score_routes([]) == []


def test_score_routes_single_route():
    result = score_routes(_make_routes(1))
    assert result[0].overall_score == pytest.approx(1.0)


def test_score_routes_has_explanation():
    for r in score_routes(_make_routes(3)):
        assert len(r.explanation) > 0


def test_score_routes_distance_miles():
    for r in score_routes(_make_routes(3)):
        assert r.distance_miles == pytest.approx(r.distance_km * 0.621371, rel=1e-3)


def test_score_routes_electric_emissions_zero():
    result = score_routes(_make_routes(3), vehicle_emission_type="ELECTRIC", travel_mode="DRIVE")
    for r in result:
        assert r.estimated_emissions_g == pytest.approx(0.0)


def test_score_routes_emissions_g_positive():
    result = score_routes(_make_routes(3), vehicle_emission_type="GASOLINE", travel_mode="DRIVE")
    for r in result:
        assert r.estimated_emissions_g > 0
