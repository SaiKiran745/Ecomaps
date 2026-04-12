"""Apple Maps routing provider — STUB for future integration.

To implement:
1. Obtain an Apple Developer account and enable Maps Server API.
2. Generate a Maps auth token (JWT signed with your private key).
3. Call: GET https://maps-api.apple.com/v1/directions
   with query params: origin, destination, transportType=Automobile
4. Parse the response into RawRoute objects (similar to GoogleRoutingProvider).

Apple MapKit JS (browser-side map rendering):
- Load MapKit JS: <script src="https://cdn.apple-mapkit.com/mk/5.x.x/mapkit.js">
- Initialize with your token and call mapkit.route() for directions.
- Swap MapView.tsx to use mapkit.Map instead of google.maps.Map.

Reference:
  https://developer.apple.com/documentation/applemapsserverapi
  https://developer.apple.com/documentation/mapkitjs
"""
from typing import List, Optional
from .base import BaseRoutingProvider, RawRoute


class AppleRoutingProvider(BaseRoutingProvider):
    def __init__(self, auth_token: str):
        self.auth_token = auth_token

    @property
    def provider_name(self) -> str:
        return "apple"

    async def get_routes(
        self,
        origin: str,
        destination: str,
        departure_time: Optional[str] = None,
    ) -> List[RawRoute]:
        raise NotImplementedError(
            "Apple Maps provider is not yet implemented. "
            "See docstring in this file for integration guide."
        )
