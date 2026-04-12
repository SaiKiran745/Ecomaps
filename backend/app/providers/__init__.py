from .base import BaseRoutingProvider, RawRoute
from .mock import MockRoutingProvider
from .google import GoogleRoutingProvider
from .apple import AppleRoutingProvider


def get_provider(api_key: str = "", use_mock: bool = False) -> BaseRoutingProvider:
    """Factory — returns the appropriate provider based on config."""
    if use_mock or not api_key:
        return MockRoutingProvider()
    return GoogleRoutingProvider(api_key=api_key)
