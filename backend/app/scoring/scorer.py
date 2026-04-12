"""Main scoring engine — vehicle-aware, miles output."""
from typing import List
from app.providers.base import RawRoute
from app.schemas.route import RouteResult
from app.scoring import config
from app.scoring.emissions import estimate_emissions_g
from app.scoring.congestion import compute_congestion_ratio, congestion_delay_minutes

KM_TO_MILES = 0.621371


def _normalise(values: List[float], invert: bool = False) -> List[float]:
    """Min-max normalise. If invert=True, lower raw value → higher score."""
    lo, hi = min(values), max(values)
    if hi == lo:
        return [1.0] * len(values)
    normed = [(v - lo) / (hi - lo) for v in values]
    if invert:
        normed = [1.0 - n for n in normed]
    return normed


def _make_explanation(
    route_idx: int,
    routes_raw: List[RawRoute],
    congestion_ratios: List[float],
    emissions_g: List[float],
    eta_norm: List[float],
    congestion_norm: List[float],
    emissions_norm: List[float],
    travel_mode: str,
) -> List[str]:
    r = routes_raw[route_idx]
    i = route_idx
    bullets = []

    eta_min = r.duration_seconds / 60
    others_eta = [routes_raw[j].duration_seconds / 60 for j in range(len(routes_raw)) if j != i]
    if others_eta and eta_min < min(others_eta):
        bullets.append(f"Fastest option — saves {int(min(others_eta) - eta_min)} min vs next best")
    elif others_eta and eta_min > max(others_eta):
        bullets.append(f"Slowest option — {int(eta_min - min(others_eta))} min longer than fastest")

    if travel_mode in ("DRIVE", "TWO_WHEELER", "TRANSIT"):
        if congestion_ratios[i] < 0.15:
            bullets.append("Minimal traffic congestion on this route")
        elif congestion_ratios[i] > 0.5:
            bullets.append(f"High congestion — {int(congestion_ratios[i]*100)}% slower than free flow")
        else:
            bullets.append(f"Moderate traffic delay ({int(congestion_ratios[i]*100)}% above free flow)")

    if emissions_g[i] > 0:
        others_em = [emissions_g[j] for j in range(len(routes_raw)) if j != i]
        if others_em and emissions_g[i] < min(others_em) and min(others_em) > 0:
            savings_pct = int((1 - emissions_g[i] / min(others_em)) * 100)
            bullets.append(f"Estimated cleanest route (~{savings_pct}% lower emissions than next best)")
        elif others_em and emissions_g[i] > max(others_em):
            bullets.append("Highest estimated emissions — longer distance or more congestion")

    if r.is_eco_route:
        bullets.append("Google labeled this as the fuel-efficient route alternative")

    dist_km = r.distance_meters / 1000
    dist_mi = dist_km * KM_TO_MILES
    bullets.append(f"Distance: {dist_mi:.1f} mi ({dist_km:.1f} km)")

    return bullets


def score_routes(
    raw_routes: List[RawRoute],
    departure_time: str = "now",
    vehicle_emission_type: str = "GASOLINE",
    travel_mode: str = "DRIVE",
) -> List[RouteResult]:
    if not raw_routes:
        return []

    eta_raw = [r.duration_seconds / 60.0 for r in raw_routes]
    dist_km = [r.distance_meters / 1000.0 for r in raw_routes]
    dist_mi = [d * KM_TO_MILES for d in dist_km]

    # Congestion is meaningful for motorised modes only
    motorised = travel_mode in ("DRIVE", "TWO_WHEELER", "TRANSIT")
    congestion_ratios = [
        compute_congestion_ratio(r.duration_seconds, r.static_duration_seconds, departure_time)
        if motorised else 0.0
        for r in raw_routes
    ]
    delay_mins = [
        congestion_delay_minutes(r.duration_seconds, r.static_duration_seconds)
        if motorised else 0.0
        for r in raw_routes
    ]

    emissions_g = [
        estimate_emissions_g(
            dist_km[i], congestion_ratios[i], delay_mins[i],
            vehicle_emission_type=vehicle_emission_type,
            travel_mode=travel_mode,
        )
        for i in range(len(raw_routes))
    ]

    eta_norm = _normalise(eta_raw, invert=True)
    congestion_norm = _normalise(congestion_ratios, invert=True)
    emissions_norm = _normalise(emissions_g, invert=True)

    overall = [
        config.WEIGHT_ETA * eta_norm[i]
        + config.WEIGHT_CONGESTION * congestion_norm[i]
        + config.WEIGHT_EMISSIONS * emissions_norm[i]
        for i in range(len(raw_routes))
    ]

    fastest_idx = eta_norm.index(max(eta_norm))
    cleanest_idx = emissions_norm.index(max(emissions_norm))
    balanced_idx = overall.index(max(overall))

    labels = [""] * len(raw_routes)
    labels[fastest_idx] = "Fastest"
    labels[cleanest_idx] = "Cleanest"
    labels[balanced_idx] = "Best Balanced"
    for i in range(len(raw_routes)):
        if not labels[i]:
            labels[i] = "Alternative"

    results = []
    for i, r in enumerate(raw_routes):
        explanation = _make_explanation(
            i, raw_routes, congestion_ratios, emissions_g,
            eta_norm, congestion_norm, emissions_norm, travel_mode,
        )
        results.append(
            RouteResult(
                id=r.id,
                provider=r.provider,
                travel_mode=r.travel_mode or travel_mode,
                eta_minutes=round(eta_raw[i], 1),
                distance_km=round(dist_km[i], 2),
                distance_miles=round(dist_mi[i], 2),
                congestion_score=round(congestion_ratios[i], 3),
                emissions_score=round(1 - emissions_norm[i], 3),
                overall_score=round(overall[i], 3),
                recommendation_label=labels[i],
                polyline=r.polyline,
                explanation=explanation,
                is_eco_route=r.is_eco_route,
                vehicle_emission_type=vehicle_emission_type,
                free_flow_minutes=round(r.static_duration_seconds / 60.0, 1),
                estimated_emissions_g=round(emissions_g[i], 1),
                congestion_delay_pct=round(congestion_ratios[i] * 100, 1),
            )
        )

    results.sort(key=lambda x: x.overall_score, reverse=True)
    return results
