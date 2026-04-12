from pathlib import Path
from pydantic_settings import BaseSettings
from typing import List

# Resolve .env relative to this file (backend/app/config.py → backend/.env)
_ENV_FILE = Path(__file__).resolve().parent.parent / ".env"


class Settings(BaseSettings):
    # ── Core ──────────────────────────────────────────────────────────────────
    app_env: str = "development"    # development | production
    google_maps_api_key: str = ""   # Google Routes API key (backend)
    # Optional separate Places key; falls back to google_maps_api_key if blank
    google_places_api_key: str = ""
    use_mock_provider: bool = False
    cors_origins_raw: str = "http://localhost:3000,http://127.0.0.1:3000"
    database_url: str = "sqlite+aiosqlite:///./ecotraffic.db"
    debug: bool = False

    # ── Apple MapKit JS token generation (optional backend signing) ───────────
    # Set all three to enable the /api/mapkit-token endpoint.
    # Get these from Apple Developer Portal → MapKit JS Keys.
    apple_maps_team_id: str = ""        # 10-char Apple Team ID
    apple_maps_key_id: str = ""         # Key ID from the portal
    apple_maps_private_key: str = ""    # .p8 file contents (newlines as \n)

    model_config = {
        "env_file": str(_ENV_FILE),
        "env_file_encoding": "utf-8",
        "populate_by_name": True,
    }

    @property
    def cors_origins(self) -> List[str]:
        return [o.strip() for o in self.cors_origins_raw.split(",") if o.strip()]

    @property
    def routing_provider(self) -> str:
        if self.use_mock_provider or not self.google_maps_api_key:
            return "mock"
        return "google"

    @property
    def places_key(self) -> str:
        """Return the Places API key (falls back to routing key if not set separately)."""
        return self.google_places_api_key or self.google_maps_api_key

    @property
    def is_production(self) -> bool:
        return self.app_env.lower() == "production"

    @property
    def apple_mapkit_configured(self) -> bool:
        return bool(self.apple_maps_team_id and self.apple_maps_key_id and self.apple_maps_private_key)


settings = Settings()
