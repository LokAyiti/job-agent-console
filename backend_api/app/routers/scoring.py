"""Fit scoring endpoint."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from loguru import logger

from backend_api.app.dependencies import DemoState, get_demo_state, get_orchestrator, get_settings_dependency
from backend_api.app.schemas import ScoreRequest, ScoreResponse
from backend_api.app.services.demo_data import get_demo_score
from job_agent.agents.scoring_agent import ScoringAgent
from job_agent.models import JobApplication
from job_agent.persistence.sqlite_queue import SQLiteQueue

router = APIRouter(tags=["scoring"])


def _missing_skills_heuristic(job: JobApplication, profile: dict) -> list[str]:
    """Simple keyword-gap heuristic."""
    import re

    job_text = " ".join(
        str(field)
        for field in [job.title, job.description or "", job.requirements or ""]
    ).lower()
    candidate_skills = {skill.lower() for skill in profile.get("skills", [])}
    missing: list[str] = []
    for skill in candidate_skills:
        tokens = re.findall(r"[a-z0-9+#/\-]+", skill)
        if tokens and not any(token in job_text for token in tokens if len(token) >= 3):
            missing.append(skill)
    return missing[:5]


@router.post("/api/score", response_model=ScoreResponse)
def score_job(
    request: ScoreRequest,
    demo: DemoState = Depends(get_demo_state),
) -> ScoreResponse:
    settings = get_settings_dependency()
    job: JobApplication | None = None

    if request.job:
        job = JobApplication(**request.job.model_dump(exclude_unset=True))
    elif request.job_id:
        queue = SQLiteQueue(settings.sqlite_db)
        job = queue.get(request.job_id)
        if job is None:
            raise HTTPException(status_code=404, detail=f"Job {request.job_id} not found")
    else:
        raise HTTPException(status_code=422, detail="Provide job_id or job")

    if demo.enabled:
        logger.info(f"Demo score for job {job.id}: {job.title}")
        result = get_demo_score(job.id, job.requirements)
        return ScoreResponse(**result)

    try:
        agent = ScoringAgent(settings)
        score, reason = agent.score(job)
        profile = settings.load_profile()
        missing = _missing_skills_heuristic(job, profile)
        return ScoreResponse(job_id=job.id, score=score, reason=reason, missing_skills=missing)
    except Exception as exc:
        logger.exception(f"Scoring failed: {exc}")
        raise HTTPException(status_code=500, detail=f"Scoring failed: {exc}") from exc
