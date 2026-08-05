"""Pipeline run and log streaming endpoints."""
from __future__ import annotations

import asyncio
import time
import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from loguru import logger
from starlette.responses import StreamingResponse

from backend_api.app.dependencies import DemoState, get_demo_state, get_orchestrator
from backend_api.app.schemas import PipelineRequest, PipelineStatus, PipelineStatusResponse
from backend_api.app.services.demo_data import get_demo_jobs
from backend_api.app.services.log_stream import get_log_buffer
from job_agent.models import ApplicationStatus, JobApplication
from job_agent.persistence.sqlite_queue import SQLiteQueue

router = APIRouter(tags=["pipeline"])

# In-memory run status store. In a multi-replica deployment this should be backed
# by Redis or the SQLite database.
_pipeline_runs: dict[str, PipelineStatusResponse] = {}
_pipeline_executor = ThreadPoolExecutor(max_workers=2, thread_name_prefix="pipeline")


def _run_pipeline_sync(run_id: str, sources: list[str], dry_run: bool) -> None:
    """Synchronous wrapper that executes the pipeline in a worker thread."""
    from backend_api.app.dependencies import get_settings_dependency

    settings = get_settings_dependency()
    run = _pipeline_runs.get(run_id)
    if run is None:
        return

    run.status = PipelineStatus.RUNNING
    run.updated_at = datetime.utcnow()
    logger.info(f"Starting pipeline run {run_id}: sources={sources}, dry_run={dry_run}")

    try:
        orchestrator = get_orchestrator()
        if orchestrator is None:
            raise RuntimeError("Orchestrator not available")

        discovered = orchestrator.discover_jobs(sources)
        scored = orchestrator.score_jobs(discovered)

        submitted = 0
        failed = 0
        for job in scored:
            if dry_run:
                job.status = ApplicationStatus.QUEUED
                job.notes = "Dry-run completed; approve platform to enable auto-submit"
                orchestrator._persist(job)
                submitted += 1
                continue

            result = asyncio.run(orchestrator.process_job(job))
            if result.status == ApplicationStatus.SUBMITTED:
                submitted += 1
            elif result.status == ApplicationStatus.QUEUED:
                submitted += 1
            else:
                failed += 1

        run.jobs_processed = len(discovered)
        run.jobs_submitted = submitted
        run.jobs_failed = failed
        run.status = PipelineStatus.COMPLETED
        run.message = f"Processed {len(discovered)} jobs, submitted {submitted}, failed {failed}"
        logger.info(f"Pipeline run {run_id} completed: {run.message}")
    except Exception as exc:
        logger.exception(f"Pipeline run {run_id} failed: {exc}")
        run.status = PipelineStatus.FAILED
        run.message = str(exc)
    finally:
        run.updated_at = datetime.utcnow()


def _run_demo_pipeline(run_id: str, sources: list[str], dry_run: bool) -> None:
    """Demo pipeline: stage demo jobs through queued/submitted states."""
    run = _pipeline_runs.get(run_id)
    if run is None:
        return

    run.status = PipelineStatus.RUNNING
    run.updated_at = datetime.utcnow()
    logger.info(f"Demo pipeline run {run_id}: sources={sources}, dry_run={dry_run}")

    from backend_api.app.dependencies import get_settings_dependency

    settings = get_settings_dependency()
    jobs = [JobApplication(**job) for job in get_demo_jobs()]
    queue = SQLiteQueue(settings.sqlite_db)
    queue.add_many(jobs)

    time.sleep(0.5)
    submitted = 0
    failed = 0
    for job in jobs:
        if job.fit_score is not None and job.fit_score >= 60:
            job.status = ApplicationStatus.QUEUED if dry_run else ApplicationStatus.SUBMITTED
            submitted += 1
        else:
            job.status = ApplicationStatus.FAILED
            job.error_message = f"Fit score {job.fit_score} below threshold"
            failed += 1
        queue.add_or_update(job)

    run.jobs_processed = len(jobs)
    run.jobs_submitted = submitted
    run.jobs_failed = failed
    run.status = PipelineStatus.COMPLETED
    run.message = f"Demo pipeline completed: {len(jobs)} jobs, {submitted} queued/submitted, {failed} filtered"
    logger.info(f"Demo pipeline run {run_id} completed: {run.message}")
    run.updated_at = datetime.utcnow()


@router.post("/api/pipeline/run", response_model=PipelineStatusResponse)
def run_pipeline(
    request: PipelineRequest,
    background_tasks: BackgroundTasks,
    demo: DemoState = Depends(get_demo_state),
) -> PipelineStatusResponse:
    run_id = str(uuid.uuid4())[:8]
    now = datetime.utcnow()
    status = PipelineStatusResponse(
        run_id=run_id,
        status=PipelineStatus.QUEUED,
        sources=request.sources,
        dry_run=request.dry_run,
        created_at=now,
        updated_at=now,
    )
    _pipeline_runs[run_id] = status

    if demo.enabled:
        background_tasks.add_task(_run_demo_pipeline, run_id, request.sources, request.dry_run)
    else:
        background_tasks.add_task(_run_pipeline_sync, run_id, request.sources, request.dry_run)

    return status


@router.get("/api/pipeline/{run_id}", response_model=PipelineStatusResponse)
def get_pipeline_status(run_id: str) -> PipelineStatusResponse:
    run = _pipeline_runs.get(run_id)
    if run is None:
        raise HTTPException(status_code=404, detail=f"Pipeline run {run_id} not found")
    return run


async def _sse_stream():
    buffer = get_log_buffer()
    queue = buffer.subscribe()
    try:
        async for record in buffer.stream(queue):
            yield f"data: {record.timestamp} [{record.level}] {record.message}\n\n"
    finally:
        buffer.unsubscribe(queue)


@router.get("/api/logs/stream")
def logs_stream() -> StreamingResponse:
    return StreamingResponse(
        _sse_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
        },
    )
