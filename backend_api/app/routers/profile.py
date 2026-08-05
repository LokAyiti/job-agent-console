"""Profile read/write endpoints."""
from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, HTTPException

from backend_api.app.dependencies import (
    DemoState,
    get_demo_state,
    get_settings_dependency,
    read_profile_json,
    write_profile_json,
)
from backend_api.app.schemas import ProfileResponse

router = APIRouter(tags=["profile"])


@router.get("/api/profile", response_model=ProfileResponse)
def get_profile(demo: DemoState = Depends(get_demo_state)) -> ProfileResponse:
    settings = get_settings_dependency()
    profile = read_profile_json(settings)
    return ProfileResponse(profile=profile, path=str(settings.profile_json))


@router.post("/api/profile", response_model=ProfileResponse)
def post_profile(
    profile: dict[str, Any],
    demo: DemoState = Depends(get_demo_state),
) -> ProfileResponse:
    settings = get_settings_dependency()
    try:
        path = write_profile_json(settings, profile)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to write profile: {exc}") from exc
    return ProfileResponse(profile=profile, path=str(path))
