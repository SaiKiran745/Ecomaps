"""Mock routing provider — returns realistic seeded data so the app works without any API keys."""
import math
from typing import List, Optional
from .base import BaseRoutingProvider, RawRoute

# Pre-encoded polylines for three demo corridors
# These are real Google-encoded polylines for SF → Oakland routes
_MOCK_POLYLINES = [
    # Route A: Bay Bridge (direct)
    "wqkeFnbchV~BrEpCbFnBnDjBfDfBpCtBtC|AdBzAlBvAjArAdAnAhAjAjAvAlAvAlA~@lA`AlA`ApApAbBbApBbBrBtBtBzBvBzBzBzB`C|B`C~B~B`C`C`C`C|B~B|BzB",
    # Route B: 580 via Maze
    "wqkeFnbchVxEhJtDbHnCvFhCpEfClEnBpDjBjDlBjDtBnDxBnDzBpD|BrD~BpD`CnD`CpDbCpDbCnDbCpD`CnD~BrD|BtDzBtD",
    # Route C: San Mateo Bridge (longer but avoids Bay Bridge)
    "wqkeFnbchVbFrJ~EpIzElI|EjI|EjI~EjI~EhI`FhI`FfI`FfIbFfIbFdIbFdIbFbIbFbI`FbI`F`I`F`I",
]

_MOCK_ROUTES = [
    {
        "id": "route_a",
        "summary": "Bay Bridge / I-80",
        "duration_seconds": 1440,        # 24 min
        "static_duration_seconds": 1080, # 18 min free flow
        "distance_meters": 13200,
        "polyline": _MOCK_POLYLINES[0],
    },
    {
        "id": "route_b",
        "summary": "I-580 via Maze",
        "duration_seconds": 1920,        # 32 min
        "static_duration_seconds": 1320, # 22 min free flow
        "distance_meters": 16800,
        "polyline": _MOCK_POLYLINES[1],
    },
    {
        "id": "route_c",
        "summary": "San Mateo Bridge / CA-92",
        "duration_seconds": 2580,        # 43 min
        "static_duration_seconds": 2280, # 38 min free flow
        "distance_meters": 32000,
        "polyline": _MOCK_POLYLINES[2],
    },
]


class MockRoutingProvider(BaseRoutingProvider):
    @property
    def provider_name(self) -> str:
        return "mock"

    async def get_routes(
        self,
        origin: str,
        destination: str,
        departure_time: Optional[str] = None,
        travel_mode: str = "DRIVE",
        vehicle_emission_type: str = "GASOLINE",
    ) -> List[RawRoute]:
        # Return mock routes regardless of origin/destination so demo always works
        routes = []
        for r in _MOCK_ROUTES:
            routes.append(
                RawRoute(
                    id=r["id"],
                    provider=self.provider_name,
                    duration_seconds=r["duration_seconds"],
                    static_duration_seconds=r["static_duration_seconds"],
                    distance_meters=r["distance_meters"],
                    polyline=r["polyline"],
                    summary=r["summary"],
                )
            )
        return routes
