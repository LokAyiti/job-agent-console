"""Critical endpoint tests for the job-agent console API."""
from __future__ import annotations

import os
import sys
from pathlib import Path

# Make backend_api importable when running pytest from the repo root.
sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

import pytest
from fastapi.testclient import TestClient

# Ensure test defaults before app imports.
os.environ["DEMO_MODE"] = "true"
os.environ["ENABLE_AUTO_SUBMIT"] = "false"

from backend_api.app.dependencies import get_settings_dependency  # noqa: E402
from backend_api.app.main import app  # noqa: E402


@pytest.fixture
def client(tmp_path: Path) -> TestClient:
    settings = get_settings_dependency()
    # Redirect data paths under the temp directory so tests are hermetic.
    settings.profile_json = tmp_path / "profile.json"
    settings.sqlite_db = tmp_path / "job_queue.db"
    settings.log_file = tmp_path / "applications.xlsx"
    settings.resume_dir = tmp_path / "resume"
    settings.ensure_dirs()
    return TestClient(app)


def test_health(client: TestClient) -> None:
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert data["demo_mode"] is True


def test_config_status(client: TestClient) -> None:
    response = client.get("/api/config/status")
    assert response.status_code == 200
    data = response.json()
    assert "captcha_configured" in data
    assert "gmail_configured" in data
    assert "auto_submit_enabled" in data
    assert data["demo_mode"] is True


def test_profile_roundtrip(client: TestClient) -> None:
    profile = {
        "personal_info": {"name": "Test User", "email": "test@example.com"},
        "preferences": {"target_roles": ["Data Analyst"], "target_locations": ["Remote"]},
        "assets": {},
        "skills": ["Python", "SQL"],
    }
    response = client.post("/api/profile", json=profile)
    assert response.status_code == 200
    data = response.json()
    assert data["profile"]["personal_info"]["name"] == "Test User"

    response = client.get("/api/profile")
    assert response.status_code == 200
    data = response.json()
    assert data["profile"]["personal_info"]["name"] == "Test User"


def test_discovery_demo(client: TestClient) -> None:
    response = client.post("/api/discover", json={"sources": ["greenhouse"]})
    assert response.status_code == 200
    data = response.json()
    assert data["demo"] is True
    assert data["count"] >= 1
    assert all(key in data["jobs"][0] for key in ("id", "title", "company", "url"))


def test_jobs_list_after_discovery(client: TestClient) -> None:
    client.post("/api/discover", json={"sources": ["greenhouse"]})
    response = client.get("/api/jobs")
    assert response.status_code == 200
    data = response.json()
    assert data["count"] >= 1


def test_score_demo(client: TestClient) -> None:
    client.post("/api/discover", json={"sources": ["greenhouse"]})
    response = client.post("/api/score", json={"job_id": "demo-001"})
    assert response.status_code == 200
    data = response.json()
    assert 0 <= data["score"] <= 100
    assert data["reason"]
    assert "missing_skills" in data


def test_tailor_demo(client: TestClient) -> None:
    # Seed a job first.
    client.post("/api/discover", json={"sources": ["greenhouse"]})
    response = client.post("/api/tailor", json={"job_id": "demo-001"})
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["resume_path"].endswith(".pdf")


def test_pipeline_demo(client: TestClient) -> None:
    response = client.post("/api/pipeline/run", json={"sources": ["greenhouse"], "dry_run": True})
    assert response.status_code == 200
    data = response.json()
    assert data["status"] in ("queued", "running", "completed")
    assert data["dry_run"] is True

    # The background task runs synchronously in TestClient; status should resolve.
    response = client.get(f"/api/pipeline/{data['run_id']}")
    assert response.status_code == 200
    status_data = response.json()
    assert status_data["status"] == "completed"


def test_admin_demo_toggle(client: TestClient) -> None:
    response = client.get("/api/admin/demo")
    assert response.status_code == 200
    assert response.json()["demo_mode"] is True

    response = client.post("/api/admin/demo", json={"enabled": False})
    assert response.status_code == 200
    assert response.json()["demo_mode"] is False

    # Restore demo mode for subsequent tests.
    response = client.post("/api/admin/demo", json={"enabled": True})
    assert response.status_code == 200
    assert response.json()["demo_mode"] is True


def test_applications_demo(client: TestClient) -> None:
    response = client.get("/api/applications")
    assert response.status_code == 200
    data = response.json()
    assert data["count"] >= 1


def test_email_check_demo(client: TestClient) -> None:
    response = client.post("/api/email/check")
    assert response.status_code == 200
    data = response.json()
    assert data["demo"] is True
    assert "updates" in data
    assert "drafts" in data
