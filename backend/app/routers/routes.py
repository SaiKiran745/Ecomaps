import logging
from typing import Optional
from fastapi import APIRouter, HTTPException
from app.config import settings
from app.providers import get_provider
from app.schemas.route import RouteRequest, RouteCompareResponse, TravelMode, VehicleEmissionType
from app.scoring.scorer import score_routes
from app.scoring import config as scoring_config

router = APIRouter(tags=["routes"])
logger = logging.getLogger("ecotraffic.routes")


@router.post("/routes/compare", response_model=RouteCompareResponse)
async def compare_routes(req: RouteRequest):
    travel_mode = req.travel_mode.value
    vehicle_emission_type = req.vehicle_emission_type.value

    # ── Production gate ───────────────────────────────────────────────────────
    if settings.is_production and not settings.google_maps_api_key:
        raise HTTPException(
            status_code=503,
            detail={
                "error": "Routing service unavailable",
                "reason": "GOOGLE_MAPS_API_KEY not configured on the server",
                "env": "production",
            },
        )

    provider = get_provider(
        api_key=settings.google_maps_api_key,
        use_mock=settings.use_mock_provider,
    )
    logger.info(
        "compare: origin=%r dest=%r mode=%s emission=%s provider=%s",
        req.origin, req.destination, travel_mode, vehicle_emission_type, provider.provider_name,
    )

    used_provider = provider
    fallback_reason: Optional[str] = None

    try:
        raw_routes = await provider.get_routes(
            origin=req.origin,
            destination=req.destination,
            departure_time=req.departure_time or "now",
            travel_mode=travel_mode,
            vehicle_emission_type=vehicle_emission_type,
        )
        if not raw_routes:
            raise ValueError("Provider returned zero route alternatives")
    except Exception as exc:
        if settings.is_production:
            # In production, surface the real error — no silent fallback
            logger.error("provider=%s failed (production): %s", provider.provider_name, exc)
            raise HTTPException(
                status_code=502,
                detail={
                    "error": "Routing provider failed",
                    "provider": provider.provider_name,
                    "reason": str(exc),
                },
            )
        # Development: fall back to mock with reason logged
        fallback_reason = str(exc)
        logger.warning("provider=%s failed — mock fallback. reason: %s", provider.provider_name, exc)
        from app.providers.mock import MockRoutingProvider
        used_provider = MockRoutingProvider()
        raw_routes = await used_provider.get_routes(req.origin, req.destination)

    if not raw_routes:
        raise HTTPException(status_code=404, detail="No routes found between provided locations.")

    scored = score_routes(
        raw_routes,
        departure_time=req.departure_time or "now",
        vehicle_emission_type=vehicle_emission_type,
        travel_mode=travel_mode,
    )
    logger.info(
        "returning %d routes via provider=%s is_mock=%s",
        len(scored), used_provider.provider_name, used_provider.provider_name == "mock",
    )

    return RouteCompareResponse(
        origin=req.origin,
        destination=req.destination,
        provider=used_provider.provider_name,
        is_mock=used_provider.provider_name == "mock",
        travel_mode=travel_mode,
        vehicle_emission_type=vehicle_emission_type,
        fallback_reason=fallback_reason,
        google_key_configured=bool(settings.google_maps_api_key),
        routes=scored,
        score_weights={
            "eta": scoring_config.WEIGHT_ETA,
            "congestion": scoring_config.WEIGHT_CONGESTION,
            "emissions": scoring_config.WEIGHT_EMISSIONS,
        },
    )


@router.get("/demo", response_model=RouteCompareResponse)
async def demo_routes():
    """Pre-seeded SF → Oakland mock routes. Always available, no API key required."""
    from app.providers.mock import MockRoutingProvider
    provider = MockRoutingProvider()
    raw = await provider.get_routes("San Francisco, CA", "Oakland, CA")
    scored = score_routes(raw, vehicle_emission_type="GASOLINE", travel_mode="DRIVE")
    return RouteCompareResponse(
        origin="San Francisco, CA",
        destination="Oakland, CA",
        provider="mock",
        is_mock=True,
        travel_mode="DRIVE",
        vehicle_emission_type="GASOLINE",
        google_key_configured=bool(settings.google_maps_api_key),
        routes=scored,
        score_weights={
            "eta": scoring_config.WEIGHT_ETA,
            "congestion": scoring_config.WEIGHT_CONGESTION,
            "emissions": scoring_config.WEIGHT_EMISSIONS,
        },
    )
