"""FastAPI dependencies and shared state for the job-agent console API."""
from __future__ import annotations

import os
import threading
from pathlib import Path
from typing import Any

from loguru import logger

# Default path overrides for the Docker image. These are applied before the
# job_agent Settings singleton is first instantiated.
_DEFAULT_PATH_ENV = {
    "PROFILE_JSON": "/app/data/profile.json",
    "BASE_RESUME_DIR": "/app/data/base_resume",
    "RESUME_DIR": "/app/data/resume",
    "LOG_FILE": "/app/data/logs/applications.xlsx",
    "SQLITE_DB": "/app/data/logs/job_queue.db",
    "SCREENSHOT_DIR": "/app/data/logs/screenshots",
    "HTML_SNAPSHOT_DIR": "/app/data/logs/html_snapshots",
    "JOB_DESCRIPTIONS_DIR": "/app/data/job_descriptions",
    "AGENT_LOG_FILE": "/app/data/logs/job_agent.log",
    "ADAPTER_DRAFTS_DIR": "/app/data/adapter_drafts",
    "ADAPTER_REGISTRY_FILE": "/app/data/adapter_drafts.json",
    "ADAPTER_PROMOTION_FILE": "/app/data/promotion_status.json",
    "ANSWER_CACHE_FILE": "/app/data/answer_cache.json",
}


def _apply_path_defaults() -> None:
    """Set container path defaults when the corresponding env var is missing."""
    for key, value in _DEFAULT_PATH_ENV.items():
        if not os.environ.get(key):
            os.environ[key] = value


_apply_path_defaults()

from job_agent.agents.orchestrator import Orchestrator  # noqa: E402
from job_agent.config import Settings, get_settings  # noqa: E402


class DemoState:
    """Thread-safe in-memory demo mode toggle."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._enabled = self._read_env()

    @staticmethod
    def _read_env() -> bool:
        return os.environ.get("DEMO_MODE", "true").strip().lower() in {"1", "true", "yes", "on"}

    @property
    def enabled(self) -> bool:
        with self._lock:
            return self._enabled

    @enabled.setter
    def enabled(self, value: bool) -> None:
        with self._lock:
            self._enabled = value

    def toggle(self, value: bool | None = None) -> bool:
        with self._lock:
            if value is not None:
                self._enabled = value
            else:
                self._enabled = not self._enabled
            return self._enabled


demo_state = DemoState()


def get_demo_state() -> DemoState:
    return demo_state


def get_settings_dependency() -> Settings:
    settings = get_settings()
    settings.ensure_dirs()
    # Safety: never allow auto-submit to be turned on implicitly.
    if not os.environ.get("ENABLE_AUTO_SUBMIT"):
        settings.enable_auto_submit = False
    return settings


_orchestrator_lock = threading.Lock()
_orchestrator_instance: Orchestrator | None = None


def get_orchestrator() -> Orchestrator | None:
    """Return a lazily-created Orchestrator, or None when in demo mode."""
    if demo_state.enabled:
        return None

    global _orchestrator_instance
    if _orchestrator_instance is None:
        with _orchestrator_lock:
            if _orchestrator_instance is None:
                try:
                    settings = get_settings_dependency()
                    _orchestrator_instance = Orchestrator(settings)
                except Exception as exc:
                    logger.exception(f"Failed to instantiate Orchestrator: {exc}")
                    raise RuntimeError(f"Orchestrator initialization failed: {exc}") from exc
    return _orchestrator_instance


def reset_orchestrator() -> None:
    """Drop the cached Orchestrator instance (useful after settings changes)."""
    global _orchestrator_instance
    with _orchestrator_lock:
        _orchestrator_instance = None


def read_profile_json(settings: Settings) -> dict[str, Any]:
    """Read the active profile JSON, creating a minimal default if missing."""
    path = settings.profile_json or Path("/app/data/profile.json")
    if path and path.exists():
        try:
            import json

            with open(path, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception as exc:
            logger.warning(f"Could not read profile {path}: {exc}")
    return settings.load_profile()


def write_profile_json(settings: Settings, profile: dict[str, Any]) -> Path:
    """Persist the profile JSON to the path expected by job_agent."""
    import json

    path = settings.profile_json or Path("/app/data/profile.json")
    if path is None:
        raise RuntimeError("No profile_json path configured")
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(profile, f, indent=2)
    return path
