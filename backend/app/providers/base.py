from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import List, Optional


@dataclass
class RawRoute:
    """Normalized route data returned by any routing provider."""
    id: str
    provider: str
    duration_seconds: int           # traffic-aware travel time
    static_duration_seconds: int    # free-flow travel time
    distance_meters: int
    polyline: str                   # encoded polyline
    summary: str = ""
    travel_mode: str = "DRIVE"
    is_eco_route: bool = False      # True if provider labeled as eco/fuel-efficient
    steps: List[dict] = field(default_factory=list)
    warnings: List[str] = field(default_factory=list)


class BaseRoutingProvider(ABC):
    """Abstract interface for routing providers."""

    @property
    @abstractmethod
    def provider_name(self) -> str: ...

    @abstractmethod
    async def get_routes(
        self,
        origin: str,
        destination: str,
        departure_time: Optional[str] = None,
        travel_mode: str = "DRIVE",
        vehicle_emission_type: str = "GASOLINE",
    ) -> List[RawRoute]: ...
