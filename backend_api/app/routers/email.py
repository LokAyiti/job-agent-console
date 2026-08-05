"""Email check endpoint."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from loguru import logger

from backend_api.app.dependencies import DemoState, get_demo_state, get_orchestrator
from backend_api.app.schemas import EmailCheckResponse, EmailDraft, EmailUpdate
from backend_api.app.services.demo_data import get_mock_email_drafts, get_mock_email_updates

router = APIRouter(tags=["email"])


@router.post("/api/email/check", response_model=EmailCheckResponse)
def check_email(
    demo: DemoState = Depends(get_demo_state),
) -> EmailCheckResponse:
    if demo.enabled:
        logger.info("Demo email check")
        updates = [EmailUpdate(**u) for u in get_mock_email_updates()]
        drafts = [EmailDraft(**d) for d in get_mock_email_drafts()]
        return EmailCheckResponse(updates=updates, drafts=drafts, demo=True)

    orchestrator = get_orchestrator()
    if orchestrator is None:
        raise HTTPException(status_code=503, detail="Orchestrator not available")

    try:
        orchestrator.check_email_updates()
        drafts = orchestrator.create_email_drafts()
        return EmailCheckResponse(
            updates=[],
            drafts=[
                EmailDraft(
                    job_id=d.job_id,
                    to=d.to,
                    subject=d.subject,
                    body=d.body,
                    provider=d.provider,
                )
                for d in drafts
            ],
            demo=False,
        )
    except Exception as exc:
        logger.exception(f"Email check failed: {exc}")
        raise HTTPException(status_code=500, detail=f"Email check failed: {exc}") from exc
