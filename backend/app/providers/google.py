"""Google Routes API v2 provider."""
import httpx
import logging
from typing import List, Optional
from .base import BaseRoutingProvider, RawRoute

logger = logging.getLogger("ecotraffic.providers.google")

ROUTES_API_URL = "https://routes.googleapis.com/directions/v2:computeRoutes"

FIELD_MASK = (
    "routes.duration,"
    "routes.staticDuration,"
    "routes.distanceMeters,"
    "routes.polyline.encodedPolyline,"
    "routes.description,"
    "routes.routeLabels,"
    "routes.legs.steps.navigationInstruction"
)

# Modes that support alternative routes from Google Routes API
_ALTERNATIVES_SUPPORTED = {"DRIVE", "TWO_WHEELER", "WALK", "BICYCLE"}

# Modes where vehicle emission type applies
_DRIVE_MODES = {"DRIVE"}


def _parse_duration(duration_str: str) -> int:
    """Parse Google duration string '123s' → integer seconds."""
    if not duration_str:
        return 0
    return int(duration_str.rstrip("s"))


class GoogleRoutingProvider(BaseRoutingProvider):
    def __init__(self, api_key: str):
        self.api_key = api_key

    @property
    def provider_name(self) -> str:
        return "google"

    async def get_routes(
        self,
        origin: str,
        destination: str,
        departure_time: Optional[str] = None,
        travel_mode: str = "DRIVE",
        vehicle_emission_type: str = "GASOLINE",
    ) -> List[RawRoute]:
        payload: dict = {
            "origin": {"address": origin},
            "destination": {"address": destination},
            "travelMode": travel_mode,
            "computeAlternativeRoutes": travel_mode in _ALTERNATIVES_SUPPORTED,
            "languageCode": "en-US",
            "units": "METRIC",
        }

        # Traffic-aware routing only for supported modes
        if travel_mode in ("DRIVE", "TWO_WHEELER"):
            payload["routingPreference"] = "TRAFFIC_AWARE"

        # Vehicle emission type and eco route only for DRIVE
        if travel_mode in _DRIVE_MODES:
            payload["routeModifiers"] = {
                "vehicleInfo": {"emissionType": vehicle_emission_type}
            }
            # Request an eco-friendly reference route alongside the main routes
            if vehicle_emission_type in ("GASOLINE", "DIESEL", "HYBRID"):
                payload["requestedReferenceRoutes"] = ["FUEL_EFFICIENT"]

        headers = {
            "Content-Type": "application/json",
            "X-Goog-Api-Key": self.api_key,
            "X-Goog-FieldMask": FIELD_MASK,
        }

        logger.debug("Routes API payload: mode=%s emission=%s origin=%r dest=%r",
                     travel_mode, vehicle_emission_type, origin, destination)

        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.post(ROUTES_API_URL, json=payload, headers=headers)
            resp.raise_for_status()
            data = resp.json()

        raw_routes = data.get("routes", [])
        if not raw_routes:
            logger.warning("Google Routes returned no routes for %r → %r", origin, destination)
            return []

        results: List[RawRoute] = []
        for idx, r in enumerate(raw_routes):
            duration_s = _parse_duration(r.get("duration", "0s"))
            static_s = _parse_duration(r.get("staticDuration", "0s"))
            if static_s == 0:
                static_s = duration_s

            labels = r.get("routeLabels", [])
            is_eco = "FUEL_EFFICIENT" in labels

            results.append(
                RawRoute(
                    id=f"route_{chr(97 + idx)}",
                    provider=self.provider_name,
                    duration_seconds=duration_s,
                    static_duration_seconds=static_s,
                    distance_meters=r.get("distanceMeters", 0),
                    polyline=r.get("polyline", {}).get("encodedPolyline", ""),
                    summary=r.get("description", f"Route {idx + 1}"),
                    travel_mode=travel_mode,
                    is_eco_route=is_eco,
                    warnings=labels,
                )
            )

        return results
