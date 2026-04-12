"""
EcoTraffic — Scoring heuristic prototype (standalone script)

Run this to understand and experiment with the scoring formula without
spinning up the full backend. Uses the same constants as app/scoring/config.py.

Usage:
    python scoring_heuristic.py

Future: Replace heuristic with a trained model using real GPS + traffic data.
        See ml/README.md for the training data schema.
"""

import math
from dataclasses import dataclass
from typing import List

# ── Formula constants (mirror of app/scoring/config.py) ───────────────────────
BASE_EMISSION_FACTOR_G_PER_KM = 120.0
CONGESTION_EMISSION_FACTOR = 0.5
IDLE_EMISSION_G_PER_MIN = 10.0

WEIGHT_ETA = 0.40
WEIGHT_CONGESTION = 0.35
WEIGHT_EMISSIONS = 0.25


@dataclass
class Route:
    name: str
    duration_min: float
    free_flow_min: float
    distance_km: float


def congestion_ratio(r: Route) -> float:
    if r.free_flow_min > 0:
        return (r.duration_min - r.free_flow_min) / r.free_flow_min
    return 0.0


def idle_minutes(r: Route) -> float:
    return max(0, r.duration_min - r.free_flow_min)


def emissions_g(r: Route) -> float:
    cong = congestion_ratio(r)
    cong_mult = 1.0 + (cong * CONGESTION_EMISSION_FACTOR)
    idle_penalty = 1.0 + (idle_minutes(r) * IDLE_EMISSION_G_PER_MIN / 100.0)
    return r.distance_km * BASE_EMISSION_FACTOR_G_PER_KM * cong_mult * idle_penalty


def normalise(values: List[float], invert: bool = False) -> List[float]:
    lo, hi = min(values), max(values)
    if hi == lo:
        return [1.0] * len(values)
    normed = [(v - lo) / (hi - lo) for v in values]
    return [1.0 - n for n in normed] if invert else normed


def score_routes(routes: List[Route]) -> None:
    eta_raw = [r.duration_min for r in routes]
    cong_raw = [congestion_ratio(r) for r in routes]
    em_raw = [emissions_g(r) for r in routes]

    eta_norm = normalise(eta_raw, invert=True)
    cong_norm = normalise(cong_raw, invert=True)
    em_norm = normalise(em_raw, invert=True)

    overall = [
        WEIGHT_ETA * eta_norm[i] + WEIGHT_CONGESTION * cong_norm[i] + WEIGHT_EMISSIONS * em_norm[i]
        for i in range(len(routes))
    ]

    print(f"\n{'Route':<20} {'ETA':>6} {'FreeFlow':>9} {'Dist':>7} {'Cong%':>7} {'Em(g)':>8} "
          f"{'ETA_s':>6} {'Cong_s':>7} {'Em_s':>5} {'Overall':>8}")
    print("-" * 95)
    for i, r in enumerate(routes):
        print(
            f"{r.name:<20} {r.duration_min:>6.0f} {r.free_flow_min:>9.0f} "
            f"{r.distance_km:>7.1f} {congestion_ratio(r)*100:>7.1f} {em_raw[i]:>8.1f} "
            f"{eta_norm[i]:>6.3f} {cong_norm[i]:>7.3f} {em_norm[i]:>5.3f} {overall[i]:>8.3f}"
        )

    best = overall.index(max(overall))
    print(f"\n=> Best Balanced: {routes[best].name} (score {overall[best]:.3f})")
    fastest = eta_raw.index(min(eta_raw))
    print(f"=> Fastest:       {routes[fastest].name} ({routes[fastest].duration_min:.0f} min)")
    cleanest = em_raw.index(min(em_raw))
    print(f"=> Cleanest:      {routes[cleanest].name} ({em_raw[cleanest]:.1f} g estimated CO2)")


if __name__ == "__main__":
    demo_routes = [
        Route("Bay Bridge / I-80", duration_min=24, free_flow_min=18, distance_km=13.2),
        Route("I-580 via Maze",    duration_min=32, free_flow_min=22, distance_km=16.8),
        Route("San Mateo Bridge",  duration_min=43, free_flow_min=38, distance_km=32.0),
    ]
    print("EcoTraffic — heuristic scoring demo")
    score_routes(demo_routes)
