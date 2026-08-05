"""Admin endpoints for toggling demo mode."""
from __future__ import annotations

from fastapi import APIRouter, Depends

from backend_api.app.dependencies import DemoState, get_demo_state
from backend_api.app.schemas import AdminDemoToggle, HealthResponse

router = APIRouter(tags=["admin"])


@router.get("/api/admin/demo", response_model=HealthResponse)
def get_demo_status(demo: DemoState = Depends(get_demo_state)) -> HealthResponse:
    return HealthResponse(status="ok", version="0.1.0", demo_mode=demo.enabled)


@router.post("/api/admin/demo", response_model=HealthResponse)
def toggle_demo(
    payload: AdminDemoToggle,
    demo: DemoState = Depends(get_demo_state),
) -> HealthResponse:
    new_state = demo.toggle(payload.enabled)
    return HealthResponse(status="ok", version="0.1.0", demo_mode=new_state)
