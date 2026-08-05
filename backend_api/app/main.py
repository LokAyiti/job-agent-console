"""FastAPI application entrypoint for the job-agent console API."""
from __future__ import annotations

import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from loguru import logger

from backend_api.app.dependencies import _apply_path_defaults, get_settings_dependency
from backend_api.app.routers import (
    admin_router,
    applications_router,
    discovery_router,
    email_router,
    health_router,
    pipeline_router,
    profile_router,
    scoring_router,
    tailoring_router,
)
from backend_api.app.services.log_stream import log_buffer


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Ensure defaults are applied and directories exist before handling traffic.
    _apply_path_defaults()
    settings = get_settings_dependency()
    logger.info(f"Starting job-agent console API (demo={os.environ.get('DEMO_MODE', 'true')})")
    logger.info(f"Profile path: {settings.profile_json}")
    logger.info(f"SQLite path: {settings.sqlite_db}")
    log_buffer.install()
    yield
    logger.info("Shutting down job-agent console API")


app = FastAPI(
    title="Job Agent Console API",
    description="FastAPI facade for the LokAyiti/Job_agent job application pipeline.",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_router)
app.include_router(admin_router)
app.include_router(profile_router)
app.include_router(discovery_router)
app.include_router(scoring_router)
app.include_router(tailoring_router)
app.include_router(pipeline_router)
app.include_router(applications_router)
app.include_router(email_router)


@app.get("/")
def root() -> dict:
    return {"message": "Job Agent Console API", "docs": "/docs"}
