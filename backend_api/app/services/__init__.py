"""Service helpers for the job-agent console API."""
from .demo_data import get_demo_jobs, get_mock_applications, get_mock_email_drafts, get_mock_email_updates
from .log_stream import log_buffer

__all__ = [
    "get_demo_jobs",
    "get_mock_applications",
    "get_mock_email_drafts",
    "get_mock_email_updates",
    "log_buffer",
]
