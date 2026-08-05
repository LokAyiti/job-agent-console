"""FastAPI routers for the job-agent console API."""
from .admin import router as admin_router
from .applications import router as applications_router
from .discovery import router as discovery_router
from .email import router as email_router
from .health import router as health_router
from .pipeline import router as pipeline_router
from .profile import router as profile_router
from .scoring import router as scoring_router
from .tailoring import router as tailoring_router

__all__ = [
    "admin_router",
    "applications_router",
    "discovery_router",
    "email_router",
    "health_router",
    "pipeline_router",
    "profile_router",
    "scoring_router",
    "tailoring_router",
]
