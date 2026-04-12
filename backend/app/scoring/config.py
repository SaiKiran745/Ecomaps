"""Scoring configuration — all tunable constants live here."""

# ── Vehicle emission factors (g CO₂ per km) ──────────────────────────────────
VEHICLE_EMISSION_FACTORS_G_PER_KM: dict = {
    "GASOLINE":    120.0,   # avg petrol passenger car
    "DIESEL":      130.0,   # diesel car (slightly higher NOx/CO2)
    "HYBRID":       75.0,   # petrol-electric hybrid
    "ELECTRIC":      0.0,   # zero direct tailpipe (grid CO2 excluded)
    "TWO_WHEELER":  80.0,   # motorcycle / scooter (gasoline)
    "BICYCLE":       0.0,
    "WALK":          0.0,
    "TRANSIT":      68.0,   # avg per-passenger bus/rail CO2 equivalent
    "NONE":          0.0,
}

# ── Emission formula parameters ───────────────────────────────────────────────
# Default base factor (used when vehicle type is unknown)
BASE_EMISSION_FACTOR_G_PER_KM: float = 120.0

# Congestion multiplier: at congestion_score=1.0, emissions scale by (1 + factor)
CONGESTION_EMISSION_FACTOR: float = 0.5

# Extra g CO2 per minute of stop-go / idling (not applied to EVs)
IDLE_EMISSION_G_PER_MIN: float = 10.0

# ── Score weights (must sum to 1.0) ───────────────────────────────────────────
WEIGHT_ETA: float = 0.40
WEIGHT_CONGESTION: float = 0.35
WEIGHT_EMISSIONS: float = 0.25

# ── Congestion inference ──────────────────────────────────────────────────────
PEAK_HOUR_DELAY_FRACTION: float = 0.35
AM_PEAK_HOURS = range(7, 10)
PM_PEAK_HOURS = range(16, 19)
CONGESTION_DELAY_CAP: float = 2.0

# ── Road type multipliers (reserved for v2 with segment data) ─────────────────
ROAD_TYPE_MULTIPLIERS: dict = {
    "highway": 0.85,
    "arterial": 1.0,
    "local": 1.15,
}
