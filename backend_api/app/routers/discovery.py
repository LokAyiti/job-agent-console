"""Job discovery endpoints."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from loguru import logger

from backend_api.app.dependencies import DemoState, get_demo_state, get_orchestrator, get_settings_dependency
from backend_api.app.schemas import DiscoverRequest, DiscoverResponse, JobModel
from backend_api.app.services.demo_data import get_demo_jobs
from job_agent.models import JobApplication
from job_agent.persistence.sqlite_queue import SQLiteQueue

router = APIRouter(tags=["discovery"])


def _job_to_model(job: JobApplication) -> JobModel:
    return JobModel(
        id=job.id,
        title=job.title,
        company=job.company,
        url=job.url,
        location=job.location,
        description=job.description,
        requirements=job.requirements,
        status=job.status.value,
        source=job.source,
        platform=job.platform,
        fit_score=job.fit_score,
        resume_path=str(job.resume_path) if job.resume_path else None,
        notes=job.notes,
        error_message=job.error_message,
        retry_count=job.retry_count,
    )


@router.post("/api/discover", response_model=DiscoverResponse)
def discover_jobs(
    request: DiscoverRequest,
    demo: DemoState = Depends(get_demo_state),
) -> DiscoverResponse:
    settings = get_settings_dependency()

    if demo.enabled:
        logger.info(f"Demo discover called with sources: {request.sources}")
        jobs = [JobApplication(**job) for job in get_demo_jobs()]
        queue = SQLiteQueue(settings.sqlite_db)
        queue.add_many(jobs)
        return DiscoverResponse(
            jobs=[_job_to_model(job) for job in jobs],
            count=len(jobs),
            demo=True,
        )

    orchestrator = get_orchestrator()
    if orchestrator is None:
        raise HTTPException(status_code=503, detail="Orchestrator not available")

    try:
        discovered = orchestrator.discover_jobs(request.sources)
        return DiscoverResponse(
            jobs=[_job_to_model(job) for job in discovered],
            count=len(discovered),
            demo=False,
        )
    except Exception as exc:
        logger.exception(f"Discovery failed: {exc}")
        raise HTTPException(status_code=500, detail=f"Discovery failed: {exc}") from exc


@router.get("/api/jobs", response_model=DiscoverResponse)
def list_jobs(demo: DemoState = Depends(get_demo_state)) -> DiscoverResponse:
    settings = get_settings_dependency()
    queue = SQLiteQueue(settings.sqlite_db)
    jobs = queue.list_by_status()
    return DiscoverResponse(
        jobs=[_job_to_model(job) for job in jobs],
        count=len(jobs),
        demo=demo.enabled,
    )
