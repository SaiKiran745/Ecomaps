"""Congestion scoring logic.

Primary: use (traffic_duration - free_flow_duration) / free_flow_duration
Fallback: apply peak-hour heuristic if traffic data is missing.
"""
import datetime
from . import config


def compute_congestion_ratio(
    duration_seconds: int,
    static_duration_seconds: int,
    departure_time: str = "now",
) -> float:
    """Return raw congestion ratio in [0, CONGESTION_DELAY_CAP].

    0 = perfectly free flow
    1 = traffic doubled the trip
    """
    if static_duration_seconds > 0 and duration_seconds > static_duration_seconds:
        raw = (duration_seconds - static_duration_seconds) / static_duration_seconds
    else:
        # No useful traffic delta — fall back to time-of-day heuristic
        raw = _peak_hour_heuristic(departure_time)

    return min(raw, config.CONGESTION_DELAY_CAP)


def _peak_hour_heuristic(departure_time: str) -> float:
    """Return estimated congestion fraction based on time of day."""
    try:
        if departure_time and departure_time != "now":
            dt = datetime.datetime.fromisoformat(departure_time)
        else:
            dt = datetime.datetime.now()
        hour = dt.hour
        if hour in config.AM_PEAK_HOURS or hour in config.PM_PEAK_HOURS:
            return config.PEAK_HOUR_DELAY_FRACTION
    except Exception:
        pass
    return 0.10  # baseline light traffic assumption


def congestion_delay_minutes(
    duration_seconds: int,
    static_duration_seconds: int,
) -> float:
    """Return extra minutes added by congestion."""
    delay_s = max(0, duration_seconds - static_duration_seconds)
    return delay_s / 60.0
