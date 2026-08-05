"""Deterministic demo data for the job-agent console API.

When DEMO_MODE is enabled the API never performs real external calls and
returns the mock payloads defined here.
"""
from __future__ import annotations

import json
from pathlib import Path
from typing import Any

# Try to load demo jobs shipped with the console repository. In the Docker image
# the sample_data directory is mounted read-only at /app/sample_data.
_DEMO_JOBS_PATHS = [
    Path(__file__).resolve().parents[3] / "sample_data" / "demo_jobs.json",
    Path("/app/sample_data/demo_jobs.json"),
    Path("/app/job_agent/job-agent-console/sample_data/demo_jobs.json"),
]


_FALLBACK_DEMO_JOBS: list[dict[str, Any]] = [
    {
        "id": "demo-001",
        "title": "Senior Data Analyst",
        "company": "TechFlow",
        "url": "https://boards.greenhouse.io/techflow/jobs/12345",
        "location": "Remote",
        "description": (
            "We are looking for a Senior Data Analyst to drive insights across product, "
            "marketing, and operations. You will build dashboards, run A/B tests, and "
            "partner with leadership."
        ),
        "requirements": "SQL, Python, Tableau, statistics, A/B testing, 4+ years experience.",
        "source": "demo",
        "platform": "greenhouse",
        "status": "pending",
        "fit_score": 88,
        "notes": "Strong match: SQL, Python, Tableau all present.",
    },
    {
        "id": "demo-002",
        "title": "Machine Learning Engineer",
        "company": "OpenAI",
        "url": "https://boards.greenhouse.io/openai/jobs/67890",
        "location": "San Francisco, CA",
        "description": (
            "Build and deploy large-scale ML systems. Collaborate with research and "
            "product teams to productionize models."
        ),
        "requirements": "Python, PyTorch, distributed systems, 3+ years ML engineering.",
        "source": "demo",
        "platform": "greenhouse",
        "status": "pending",
        "fit_score": 72,
        "notes": "Good match but missing deep ML systems experience.",
    },
    {
        "id": "demo-003",
        "title": "Business Analyst - Manufacturing",
        "company": "Industrial Next",
        "url": "https://careers.industrialnext.com/jobs/ba-mfg",
        "location": "Austin, TX",
        "description": (
            "Analyze manufacturing data, build operational reports, and support "
            "supply-chain decisions."
        ),
        "requirements": "Excel, SQL, Power BI, supply chain knowledge.",
        "source": "demo",
        "platform": "workday",
        "status": "pending",
        "fit_score": 65,
        "notes": "Decent match; domain knowledge gap noted.",
    },
    {
        "id": "demo-004",
        "title": "AI Infrastructure Engineer",
        "company": "Anthropic",
        "url": "https://boards.greenhouse.io/anthropic/jobs/ai-infra",
        "location": "Remote",
        "description": (
            "Design and maintain the infrastructure that trains and serves frontier AI models."
        ),
        "requirements": "Python, Kubernetes, CUDA, distributed training, 5+ years infrastructure.",
        "source": "demo",
        "platform": "greenhouse",
        "status": "pending",
        "fit_score": 55,
        "notes": "Significant infra experience gap.",
    },
    {
        "id": "demo-005",
        "title": "Data Engineer",
        "company": "Fivetran",
        "url": "https://jobs.lever.co/fivetran/data-eng",
        "location": "Remote",
        "description": "Build data pipelines and ELT infrastructure for thousands of customers.",
        "requirements": "SQL, Python, ETL/ELT, dbt, Snowflake or BigQuery.",
        "source": "demo",
        "platform": "lever",
        "status": "pending",
        "fit_score": 82,
        "notes": "Strong ETL/ELT and SQL alignment.",
    },
    {
        "id": "demo-006",
        "title": "Junior Marketing Analyst",
        "company": "BrandUp",
        "url": "https://brandup.com/careers/junior-marketing-analyst",
        "location": "New York, NY",
        "description": "Support marketing analytics and campaign reporting.",
        "requirements": "Excel, Google Analytics, basic SQL.",
        "source": "demo",
        "platform": "universal",
        "status": "pending",
        "fit_score": 35,
        "notes": "Below threshold; role is junior and off-target.",
    },
]


def _load_demo_jobs() -> list[dict[str, Any]]:
    for path in _DEMO_JOBS_PATHS:
        if path.exists():
            try:
                with open(path, "r", encoding="utf-8") as f:
                    data = json.load(f)
                if isinstance(data, list) and len(data) >= 1:
                    return data
            except Exception:
                continue
    return _FALLBACK_DEMO_JOBS


_DEMO_JOBS = _load_demo_jobs()


def get_demo_jobs() -> list[dict[str, Any]]:
    """Return a shallow copy of the demo job list."""
    return [dict(job) for job in _DEMO_JOBS]


def _missing_skills_for_job(job: dict[str, Any]) -> list[str]:
    """Return a deterministic heuristic list of missing skills for a demo job."""
    requirements = (job.get("requirements") or "").lower()
    candidate_skills = {
        "sql",
        "python",
        "tableau",
        "power bi",
        "excel",
        "azure",
        "aws",
        "etl/elt",
        "statistics",
        "machine learning",
        "docker",
        "kubernetes",
    }
    missing: list[str] = []
    for skill in candidate_skills:
        if skill in requirements and job.get("fit_score", 0) < 85:
            missing.append(skill)
    missing = sorted(set(missing))[:3]
    return missing if missing else ["domain-specific tooling"]


def get_demo_score(job_id: str, requirements: str | None = None) -> dict[str, Any]:
    """Return a deterministic fit score for a demo job."""
    job = next((j for j in _DEMO_JOBS if j.get("id") == job_id), None)
    if job is not None:
        return {
            "job_id": job_id,
            "score": job.get("fit_score", 70),
            "reason": job.get("notes", "Demo scoring: solid match overall."),
            "missing_skills": _missing_skills_for_job(job),
        }

    digest = sum(ord(c) for c in job_id)
    score = 50 + (digest % 46)
    return {
        "job_id": job_id,
        "score": score,
        "reason": f"Demo scoring: fit estimate {score}/100 based on keyword overlap.",
        "missing_skills": _missing_skills_for_job({"requirements": requirements or ""}),
    }


def get_mock_applications() -> list[dict[str, Any]]:
    return [
        {
            "id": "demo-app-001",
            "title": "Senior Data Analyst",
            "company": "TechFlow",
            "url": "https://boards.greenhouse.io/techflow/jobs/12345",
            "location": "Remote",
            "status": "queued",
            "date_applied": "2026-08-01T14:30:00",
            "resume_path": "/app/resume/Lokesh_Ayiti_Senior_Data_Analyst.pdf",
            "fit_score": 88,
            "source": "demo",
            "platform": "greenhouse",
            "notes": "Dry-run completed; approve platform to enable auto-submit.",
            "error_message": None,
        },
        {
            "id": "demo-app-002",
            "title": "Data Engineer",
            "company": "Fivetran",
            "url": "https://jobs.lever.co/fivetran/data-eng",
            "location": "Remote",
            "status": "submitted",
            "date_applied": "2026-08-02T09:15:00",
            "resume_path": "/app/resume/Lokesh_Ayiti_Data_Engineer.pdf",
            "fit_score": 82,
            "source": "demo",
            "platform": "lever",
            "notes": "Submitted via https://jobs.lever.co/fivetran/data-eng",
            "error_message": None,
        },
    ]


def get_mock_email_updates() -> list[dict[str, Any]]:
    return [
        {
            "job_id": "demo-app-002",
            "new_status": "responded",
            "reason": "Email: Interview request for Data Engineer role | We'd like to schedule a phone screen.",
        },
    ]


def get_mock_email_drafts() -> list[dict[str, Any]]:
    return [
        {
            "job_id": "demo-app-002",
            "to": "recruiter@fivetran.example.com",
            "subject": "Re: Interview request for Data Engineer role",
            "body": (
                "Hi there,\n\n"
                "Thank you for reaching out regarding the Data Engineer role at Fivetran. "
                "I really appreciate the update and am happy to provide any additional information "
                "you might need.\n\n"
                "Looking forward to hearing from you.\n\n"
                "Best,\nLokesh"
            ),
            "provider": "gmail",
        },
    ]


def demo_tailored_resume_path(job_id: str) -> str:
    """Return a deterministic mock tailored resume path."""
    return f"/app/resume/Lokesh_Ayiti_{job_id}_tailored.pdf"
