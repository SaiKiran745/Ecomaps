import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import routes_router, health_router
from app.config import settings

logging.basicConfig(level=logging.INFO, format="%(levelname)s:%(name)s: %(message)s")
logger = logging.getLogger("ecotraffic")


@asynccontextmanager
async def lifespan(app: FastAPI):
    key = settings.google_maps_api_key
    key_status = f"present ({len(key)} chars, starts {key[:8]}…)" if key else "NOT SET"
    logger.info("─── EcoTraffic startup ───────────────────────────")
    logger.info("  env_file   : %s", settings.model_config.get("env_file"))
    logger.info("  backend key: %s", key_status)
    logger.info("  provider   : %s", settings.routing_provider.upper())
    logger.info("  mock forced: %s", settings.use_mock_provider)
    logger.info("─────────────────────────────────────────────────")
    yield


app = FastAPI(
    title="EcoTraffic API",
    description="Route comparison with congestion and estimated emissions scoring.",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_router, prefix="/api")
app.include_router(routes_router, prefix="/api")


@app.get("/")
async def root():
    return {"message": "EcoTraffic API", "docs": "/docs", "health": "/api/health"}
