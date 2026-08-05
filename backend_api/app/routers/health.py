"""Health and configuration status endpoints."""
from __future__ import annotations

import os
from pathlib import Path

from fastapi import APIRouter, Depends

from backend_api.app.dependencies import DemoState, get_demo_state, get_settings_dependency
from backend_api.app.schemas import ConfigStatusResponse, HealthCheck, HealthResponse, IntegrationStatus
from backend_api.app.services.log_stream import log_buffer

router = APIRouter(tags=["health"])


def _mask_secret(value: str | None) -> str:
    if not value:
        return ""
    if len(value) <= 8:
        return "*" * len(value)
    return value[:4] + "..." + value[-4:]


@router.get("/api/health", response_model=HealthResponse)
def health(demo: DemoState = Depends(get_demo_state)) -> HealthResponse:
    settings = get_settings_dependency()
    checks: dict[str, HealthCheck] = {
        "profile": HealthCheck(
            status="ok" if settings.profile_json and Path(settings.profile_json).exists() else "error",
            message=str(settings.profile_json),
        ),
        "sqlite": HealthCheck(
            status="ok" if settings.sqlite_db.parent.exists() else "error",
            message=str(settings.sqlite_db),
        ),
        "resume_dir": HealthCheck(
            status="ok" if settings.resume_dir.exists() else "error",
            message=str(settings.resume_dir),
        ),
        "auto_submit": HealthCheck(
            status="ok" if not settings.enable_auto_submit else "warning",
            message="Auto-submit is disabled" if not settings.enable_auto_submit else "Auto-submit is enabled",
        ),
    }
    return HealthResponse(
        status="ok",
        version="0.1.0",
        demo_mode=demo.enabled,
        uptime_seconds=round(log_buffer.uptime_seconds(), 2),
        checks=checks,
    )


@router.get("/api/config/status", response_model=ConfigStatusResponse)
def config_status(
    demo: DemoState = Depends(get_demo_state),
) -> ConfigStatusResponse:
    settings = get_settings_dependency()
    profile = settings.load_profile()
    profile_loaded = bool(profile and profile.get("personal_info", {}).get("name"))

    integrations = {
        "captcha": IntegrationStatus(
            configured=settings.captcha_enabled,
            healthy=settings.captcha_enabled,
            message="2Captcha API key present" if settings.captcha_enabled else "Not configured",
        ),
        "gmail": IntegrationStatus(
            configured=settings.gmail_enabled,
            healthy=settings.gmail_enabled,
            message="Gmail credentials present" if settings.gmail_enabled else "Not configured",
        ),
        "outlook": IntegrationStatus(
            configured=settings.outlook_enabled,
            healthy=settings.outlook_enabled,
            message="Outlook client id present" if settings.outlook_enabled else "Not configured",
        ),
        "google_sync": IntegrationStatus(
            configured=settings.google_sync_enabled,
            healthy=settings.google_sync_enabled,
            message="Google service account present" if settings.google_sync_enabled else "Not configured",
        ),
        "scrapling": IntegrationStatus(
            configured=bool(settings.scrapling_use_service and settings.scrapling_service_url),
            healthy=bool(settings.scrapling_use_service and settings.scrapling_service_url),
            message="Scrapling service enabled" if settings.scrapling_use_service else "Not configured",
        ),
        "login_credentials": IntegrationStatus(
            configured=settings.has_login_credentials,
            healthy=settings.has_login_credentials,
            message="Login credentials present" if settings.has_login_credentials else "Not configured",
        ),
    }

    secrets = {
        "OPENROUTER_API_KEY": _mask_secret(os.environ.get("OPENROUTER_API_KEY")),
        "DATABRICKS_TOKEN": _mask_secret(os.environ.get("DATABRICKS_TOKEN")),
        "TWOCAPTCHA_API_KEY": _mask_secret(os.environ.get("TWOCAPTCHA_API_KEY")),
        "GMAIL_SENDER_EMAIL": _mask_secret(os.environ.get("GMAIL_SENDER_EMAIL")),
        "OUTLOOK_CLIENT_ID": _mask_secret(os.environ.get("OUTLOOK_CLIENT_ID")),
    }
    secrets = {k: v for k, v in secrets.items() if v}

    return ConfigStatusResponse(
        demo_mode=demo.enabled,
        environment=os.environ.get("ENVIRONMENT", "production"),
        profile_loaded=profile_loaded,
        captcha_configured=settings.captcha_enabled,
        gmail_configured=settings.gmail_enabled,
        outlook_configured=settings.outlook_enabled,
        google_sync_configured=settings.google_sync_enabled,
        scrapling_configured=bool(settings.scrapling_use_service and settings.scrapling_service_url),
        auto_submit_enabled=settings.enable_auto_submit,
        has_login_credentials=settings.has_login_credentials,
        integrations=integrations,
        secrets_masked=secrets,
    )
