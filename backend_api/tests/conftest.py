"""Pytest configuration for the backend API tests."""
from __future__ import annotations

import os
import sys
from pathlib import Path

# Make the local job_agent package importable when tests run outside Docker.
_job_agent_root = Path(__file__).resolve().parents[3]
if str(_job_agent_root) not in sys.path:
    sys.path.insert(0, str(_job_agent_root))

# Force demo mode and safe defaults for tests.
os.environ.setdefault("DEMO_MODE", "true")
os.environ.setdefault("ENABLE_AUTO_SUBMIT", "false")
