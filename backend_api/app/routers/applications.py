"""Application log endpoint."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from loguru import logger

from backend_api.app.dependencies import DemoState, get_demo_state, get_settings_dependency
from backend_api.app.schemas import ApplicationModel, ApplicationsResponse
from backend_api.app.services.demo_data import get_mock_applications
from job_agent.persistence.excel_logger import ExcelLogger

router = APIRouter(tags=["applications"])


def _application_to_model(app) -> ApplicationModel:
    return ApplicationModel(
        id=app.id,
        title=app.title,
        company=app.company,
        url=app.url,
        location=app.location,
        status=app.status.value,
        date_applied=app.date_applied.isoformat() if app.date_applied else None,
        resume_path=str(app.resume_path) if app.resume_path else None,
        fit_score=app.fit_score,
        source=app.source,
        platform=app.platform,
        notes=app.notes,
        error_message=app.error_message,
    )


@router.get("/api/applications", response_model=ApplicationsResponse)
def list_applications(demo: DemoState = Depends(get_demo_state)) -> ApplicationsResponse:
    if demo.enabled:
        apps = [ApplicationModel(**app) for app in get_mock_applications()]
        return ApplicationsResponse(applications=apps, count=len(apps))

    settings = get_settings_dependency()
    try:
        excel = ExcelLogger(settings.log_file)
        apps = [_application_to_model(app) for app in excel.list_applications()]
        return ApplicationsResponse(applications=apps, count=len(apps))
    except Exception as exc:
        logger.exception(f"Failed to list applications: {exc}")
        raise HTTPException(status_code=500, detail=f"Failed to list applications: {exc}") from exc
