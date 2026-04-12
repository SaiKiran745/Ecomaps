"""Vehicle-aware emissions estimator.

Formula:
    g = distance_km × base_factor_g_per_km
          × (1 + congestion_ratio × CONGESTION_EMISSION_FACTOR)
          × (1 + idle_minutes × IDLE_EMISSION_G_PER_MIN / 100)

Electric vehicles always return 0 (zero direct tailpipe emissions).
Non-motorised modes (WALK, BICYCLE) always return 0.
These are heuristic approximations for relative route comparison only.
"""
from . import config


def _base_factor(vehicle_emission_type: str, travel_mode: str) -> float:
    """Return g CO₂/km base factor for the given vehicle/mode combination."""
    # Non-motorised modes are always zero
    if travel_mode in ("WALK", "BICYCLE"):
        return 0.0
    # Two-wheelers use their own factor regardless of emission_type
    if travel_mode == "TWO_WHEELER":
        return config.VEHICLE_EMISSION_FACTORS_G_PER_KM["TWO_WHEELER"]
    if travel_mode == "TRANSIT":
        return config.VEHICLE_EMISSION_FACTORS_G_PER_KM["TRANSIT"]
    # DRIVE modes keyed by emission type
    return config.VEHICLE_EMISSION_FACTORS_G_PER_KM.get(
        vehicle_emission_type,
        config.BASE_EMISSION_FACTOR_G_PER_KM,
    )


def estimate_emissions_g(
    distance_km: float,
    congestion_ratio: float,
    congestion_delay_minutes: float = 0.0,
    vehicle_emission_type: str = "GASOLINE",
    travel_mode: str = "DRIVE",
) -> float:
    """Return estimated grams of CO₂-equivalent for one route leg."""
    base = _base_factor(vehicle_emission_type, travel_mode)
    if base == 0.0:
        return 0.0

    congestion_mult = 1.0 + (congestion_ratio * config.CONGESTION_EMISSION_FACTOR)
    # No idle penalty for EVs (they don't idle-burn fuel)
    if vehicle_emission_type == "ELECTRIC":
        idle_penalty = 1.0
    else:
        idle_penalty = 1.0 + (congestion_delay_minutes * config.IDLE_EMISSION_G_PER_MIN / 100.0)

    return distance_km * base * congestion_mult * idle_penalty
