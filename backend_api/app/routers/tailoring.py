"""Resume tailoring endpoint."""
from __future__ import annotations

from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException
from loguru import logger

from backend_api.app.dependencies import DemoState, get_demo_state, get_orchestrator, get_settings_dependency
from backend_api.app.schemas import TailorRequest, TailorResponse
from backend_api.app.services.demo_data import demo_tailored_resume_path
from job_agent.agents.tailoring_agent import TailoringAgent
from job_agent.persistence.sqlite_queue import SQLiteQueue

router = APIRouter(tags=["tailoring"])


@router.post("/api/tailor", response_model=TailorResponse)
def tailor_resume(
    request: TailorRequest,
    demo: DemoState = Depends(get_demo_state),
) -> TailorResponse:
    settings = get_settings_dependency()
    queue = SQLiteQueue(settings.sqlite_db)
    job = queue.get(request.job_id)
    if job is None:
        raise HTTPException(status_code=404, detail=f"Job {request.job_id} not found")

    if demo.enabled:
        logger.info(f"Demo tailor for job {job.id}: {job.title}")
        resume_path = demo_tailored_resume_path(job.id)
        Path(resume_path).parent.mkdir(parents=True, exist_ok=True)
        return TailorResponse(job_id=job.id, resume_path=resume_path, success=True)

    try:
        agent = TailoringAgent(settings)
        path = agent.tailor_for_job(job)
        if path is None:
            return TailorResponse(
                job_id=job.id,
                resume_path="",
                success=False,
                message="Tailoring failed; see logs for details.",
            )
        return TailorResponse(job_id=job.id, resume_path=str(path), success=True)
    except Exception as exc:
        logger.exception(f"Tailoring failed: {exc}")
        raise HTTPException(status_code=500, detail=f"Tailoring failed: {exc}") from exc
