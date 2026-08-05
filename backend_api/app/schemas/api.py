"""Pydantic request/response models for the job-agent console API."""
from __future__ import annotations

from datetime import datetime
from enum import Enum
from typing import Any

from pydantic import BaseModel, Field


class JobModel(BaseModel):
    """Public job representation."""

    id: str
    title: str
    company: str
    url: str
    location: str | None = None
    description: str | None = None
    requirements: str | None = None
    status: str = "pending"
    source: str | None = None
    platform: str | None = None
    fit_score: int | None = None
    resume_path: str | None = None
    notes: str | None = None
    error_message: str | None = None
    retry_count: int = 0


class DiscoverRequest(BaseModel):
    sources: list[str] = Field(default_factory=lambda: ["governmentjobs", "greenhouse"])


class DiscoverResponse(BaseModel):
    jobs: list[JobModel]
    count: int
    demo: bool = False


class ScoreRequest(BaseModel):
    job_id: str | None = None
    job: JobModel | None = None


class ScoreResponse(BaseModel):
    job_id: str
    score: int
    reason: str
    missing_skills: list[str] = Field(default_factory=list)


class TailorRequest(BaseModel):
    job_id: str


class TailorResponse(BaseModel):
    job_id: str
    resume_path: str
    success: bool
    message: str | None = None


class PipelineRequest(BaseModel):
    sources: list[str] = Field(default_factory=lambda: ["governmentjobs", "greenhouse"])
    dry_run: bool = True


class PipelineStatus(str, Enum):
    QUEUED = "queued"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"


class PipelineStatusResponse(BaseModel):
    run_id: str
    status: PipelineStatus
    sources: list[str]
    dry_run: bool
    created_at: datetime
    updated_at: datetime | None = None
    jobs_processed: int = 0
    jobs_submitted: int = 0
    jobs_failed: int = 0
    message: str | None = None


class ProfileResponse(BaseModel):
    profile: dict[str, Any]
    path: str


class ApplicationModel(BaseModel):
    id: str
    title: str
    company: str
    url: str
    location: str | None = None
    status: str
    date_applied: str | None = None
    resume_path: str | None = None
    fit_score: int | None = None
    source: str | None = None
    platform: str | None = None
    notes: str | None = None
    error_message: str | None = None


class ApplicationsResponse(BaseModel):
    applications: list[ApplicationModel]
    count: int


class EmailUpdate(BaseModel):
    job_id: str
    new_status: str
    reason: str


class EmailDraft(BaseModel):
    job_id: str
    to: str
    subject: str
    body: str
    provider: str


class EmailCheckResponse(BaseModel):
    updates: list[EmailUpdate]
    drafts: list[EmailDraft]
    demo: bool = False


class IntegrationStatus(BaseModel):
    configured: bool
    healthy: bool
    message: str | None = None


class ConfigStatusResponse(BaseModel):
    demo_mode: bool
    environment: str = "production"
    profile_loaded: bool
    captcha_configured: bool
    gmail_configured: bool
    outlook_configured: bool
    google_sync_configured: bool
    scrapling_configured: bool
    auto_submit_enabled: bool
    has_login_credentials: bool
    integrations: dict[str, IntegrationStatus] = Field(default_factory=dict)
    secrets_masked: dict[str, str] = Field(default_factory=dict)


class HealthCheck(BaseModel):
    status: str
    message: str | None = None


class HealthResponse(BaseModel):
    status: str
    version: str
    demo_mode: bool
    uptime_seconds: float = 0.0
    checks: dict[str, HealthCheck] = Field(default_factory=dict)


class AdminDemoToggle(BaseModel):
    enabled: bool | None = None


class LogLine(BaseModel):
    timestamp: str
    level: str
    message: str
