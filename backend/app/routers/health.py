import time
from fastapi import APIRouter, HTTPException
from fastapi.responses import PlainTextResponse
from app.config import settings
from app.schemas.route import HealthResponse, ConfigResponse
from app.scoring import config as scoring_config

router = APIRouter(tags=["system"])


@router.get("/health", response_model=HealthResponse)
async def health():
    return HealthResponse(
        status="ok",
        provider=settings.routing_provider,
        google_key_configured=bool(settings.google_maps_api_key),
        apple_mapkit_configured=settings.apple_mapkit_configured,
        app_env=settings.app_env,
        version="2.0.0",
    )


@router.get("/config", response_model=ConfigResponse)
async def get_config():
    return ConfigResponse(
        routing_provider=settings.routing_provider,
        google_key_configured=bool(settings.google_maps_api_key),
        mock_mode=settings.routing_provider == "mock",
        app_env=settings.app_env,
        score_weights={
            "eta": scoring_config.WEIGHT_ETA,
            "congestion": scoring_config.WEIGHT_CONGESTION,
            "emissions": scoring_config.WEIGHT_EMISSIONS,
        },
        emissions_formula=(
            "estimated_g = distance_km × base_factor_g_per_km(vehicle)"
            " × (1 + congestion_ratio × 0.5)"
            " × (1 + idle_minutes × 0.1)  [idle not applied to EVs]"
        ),
        disclaimer=(
            "Emissions figures are heuristic estimates for relative route comparison. "
            "Electric vehicle scores reflect zero direct tailpipe emissions. "
            "Actual values vary by vehicle, load, and driving conditions."
        ),
    )


@router.get("/mapkit-token", response_class=PlainTextResponse)
async def get_mapkit_token():
    """Generate a short-lived MapKit JS JWT for the frontend map renderer.

    Requires APPLE_MAPS_TEAM_ID, APPLE_MAPS_KEY_ID, APPLE_MAPS_PRIVATE_KEY in backend/.env.
    The private key is the .p8 file content from Apple Developer Portal → MapKit JS Keys.
    Store newlines as \\n in the env file.
    """
    if not settings.apple_mapkit_configured:
        raise HTTPException(
            status_code=503,
            detail={
                "error": "Apple MapKit not configured",
                "required_env_vars": [
                    "APPLE_MAPS_TEAM_ID",
                    "APPLE_MAPS_KEY_ID",
                    "APPLE_MAPS_PRIVATE_KEY",
                ],
                "how_to_get": (
                    "1. Sign in to developer.apple.com\n"
                    "2. Go to Certificates, Identifiers & Profiles → Keys\n"
                    "3. Create a MapKit JS key, download the .p8 file\n"
                    "4. Note your Team ID (top-right of the portal) and Key ID"
                ),
            },
        )

    try:
        import jwt  # PyJWT
        now = int(time.time())
        private_key = settings.apple_maps_private_key.replace("\\n", "\n")
        token = jwt.encode(
            {"iss": settings.apple_maps_team_id, "iat": now, "exp": now + 3600},
            private_key,
            algorithm="ES256",
            headers={"kid": settings.apple_maps_key_id},
        )
        return token
    except ImportError:
        raise HTTPException(503, "PyJWT not installed — add PyJWT[crypto] to requirements.txt")
    except Exception as exc:
        raise HTTPException(500, f"Token generation failed: {exc}")
