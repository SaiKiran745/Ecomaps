from pydantic import BaseModel, field_validator
from typing import List, Optional
from enum import Enum


class TravelMode(str, Enum):
    DRIVE = "DRIVE"
    TWO_WHEELER = "TWO_WHEELER"
    BICYCLE = "BICYCLE"
    WALK = "WALK"
    TRANSIT = "TRANSIT"


class VehicleEmissionType(str, Enum):
    GASOLINE = "GASOLINE"
    DIESEL = "DIESEL"
    HYBRID = "HYBRID"
    ELECTRIC = "ELECTRIC"
    NONE = "NONE"  # non-motorized modes


class RouteRequest(BaseModel):
    origin: str
    destination: str
    departure_time: Optional[str] = None
    travel_mode: TravelMode = TravelMode.DRIVE
    vehicle_emission_type: VehicleEmissionType = VehicleEmissionType.GASOLINE

    @field_validator("origin", "destination")
    @classmethod
    def not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("must not be empty")
        return v.strip()


class RouteResult(BaseModel):
    id: str
    provider: str
    travel_mode: str
    eta_minutes: float
    distance_km: float
    distance_miles: float
    congestion_score: float          # 0=no congestion, 1=severe
    emissions_score: float           # 0=cleanest, 1=most polluting (normalized)
    overall_score: float             # 0=worst, 1=best (higher is better)
    recommendation_label: str        # "Fastest" | "Cleanest" | "Best Balanced"
    polyline: str
    explanation: List[str]
    is_eco_route: bool = False       # True if Google labeled as FUEL_EFFICIENT
    vehicle_emission_type: str = "GASOLINE"
    # raw internals for the analytics panel
    free_flow_minutes: Optional[float] = None
    estimated_emissions_g: Optional[float] = None
    congestion_delay_pct: Optional[float] = None


class RouteCompareResponse(BaseModel):
    origin: str
    destination: str
    provider: str
    is_mock: bool
    travel_mode: str
    vehicle_emission_type: str
    # Set when a real provider was attempted but fell back to mock
    fallback_reason: Optional[str] = None
    # True when GOOGLE_MAPS_API_KEY is non-empty in backend config
    google_key_configured: bool = False
    routes: List[RouteResult]
    score_weights: dict


class HealthResponse(BaseModel):
    status: str
    provider: str
    google_key_configured: bool
    apple_mapkit_configured: bool
    app_env: str
    version: str


class ConfigResponse(BaseModel):
    routing_provider: str
    google_key_configured: bool
    mock_mode: bool
    app_env: str
    score_weights: dict
    emissions_formula: str
    disclaimer: str
