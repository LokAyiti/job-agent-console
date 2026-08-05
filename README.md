# Job Agent Console

A premium web application that lets non-technical users test the autonomous job-application agent from a browser — no CLI required.

- **Frontend**: Next.js 15 + TypeScript + Tailwind CSS + shadcn/ui + custom canvas effects.
- **Backend facade**: FastAPI layer that wraps the existing [`LokAyiti/Job_agent`](https://github.com/LokAyiti/Job_agent.git) Python logic.
- **Deployment**: one-command Docker Compose stack.
- **Safety first**: `DEMO_MODE=true` and dry-run are the defaults; no real submissions happen without explicit configuration.

## What it does

1. **Profile setup wizard** — collect name, email, target roles, locations, salary floor, work authorization, skills, and resume assets.
2. **Job discovery** — run discovery against configured sources and browse results.
3. **Fit scoring** — score jobs against the profile and approve/reject before tailoring.
4. **Resume tailoring** — generate tailored resumes and preview/download outputs.
5. **Pipeline run** — run discovery → scoring → tailoring → submission with dry-run always available and a live log panel.
6. **Applications tracker** — monitor submitted, queued, failed, duplicate, responded, and needs-human statuses.
7. **Recruiter replies** — view detected recruiter responses and draft reply suggestions.
8. **Admin / settings** — safe environment overview, integration status, health checks, and demo-mode toggle.

## Repository structure

```
job-agent-console/
├── backend_api/          # FastAPI facade (clones Job_agent at Docker build time)
├── frontend/             # Next.js 15 application
├── shared/               # JSON schemas and contracts
├── sample_data/          # Demo job fixtures
├── docker-compose.yml
├── .env.example
└── README.md
```

## Quick start

### 1. Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop) installed and running.
- (Optional) A copy of your base resume PDF/DOCX placed in `base resume/`.

### 2. Clone and configure

```bash
git clone https://github.com/LokAyiti/job-agent-console.git
cd job-agent-console
cp .env.example .env
```

By default `.env` has `DEMO_MODE=true`, so the app works without any API keys.

### 3. Run the stack

```bash
docker compose up --build
```

Wait for both services to start, then open:

- **Frontend**: http://localhost:3000
- **Backend API docs**: http://localhost:8000/docs

### 4. Try the demo

1. Open http://localhost:3000.
2. Click **Start profile setup** and fill in the wizard.
3. Go to **Discover**, select sources, and run discovery.
4. Go to **Score** to view match scores.
5. Go to **Pipeline**, keep dry-run on, and start a run.
6. Watch the live logs and check the **Tracker** for results.

## Demo mode

`DEMO_MODE` (default `true`) returns deterministic mock data for every flow:
- Discovery returns 6 synthetic jobs.
- Scoring returns realistic keyword-based scores.
- Tailoring returns a sample resume path.
- Pipeline marks jobs as `queued` without any real submission.
- Email shows mock recruiter replies.
- Secrets and external credentials are never used.

Toggle demo mode from the **Admin** page or restart with `DEMO_MODE=false`.

## Using real backend logic

To run against the real `Job_agent` modules:

1. Set `DEMO_MODE=false` in `.env`.
2. Provide the required credentials for the sources you want to use (e.g., `OPENROUTER_API_KEY`, Gmail/Outlook tokens, Scrapling service URL).
3. Mount or copy your base resume into `base resume/`.
4. Keep `ENABLE_AUTO_SUBMIT=false` until you explicitly trust a platform.

The FastAPI backend clones `https://github.com/LokAyiti/Job_agent.git` during the Docker build and imports its modules directly, so existing business logic stays the source of truth.

## Environment variables

See `.env.example` for the full list. Key variables:

| Variable | Default | Meaning |
|----------|---------|---------|
| `DEMO_MODE` | `true` | Return mock data; skip external API calls. |
| `ENABLE_AUTO_SUBMIT` | `false` | Never submit applications automatically unless explicitly enabled and the platform is trusted. |
| `PROFILE_JSON` | `profile.json` | Path to unified profile JSON. |
| `BASE_RESUME_DIR` | `base resume` | Folder with base resume templates. |
| `RESUME_DIR` | `resume` | Output folder for tailored resumes. |
| `LOG_FILE` | `logs/applications.xlsx` | Excel application log. |
| `SQLITE_DB` | `logs/job_queue.db` | SQLite job queue. |
| `MIN_FIT_SCORE` | `60` | Minimum fit score to pass filtering. |
| `OPENROUTER_API_KEY` | — | LLM provider key for real scoring/tailoring. |
| `SCRAPLING_SERVICE_URL` | `http://scrapling-service:8723` | Optional Scrapling anti-bot service. |

## API endpoints

All routes are prefixed with `/api`:

- `POST /api/profile` — save profile
- `GET /api/profile` — load profile
- `POST /api/discover` — run job discovery
- `GET /api/jobs` — list queued jobs
- `POST /api/score` — score a job
- `POST /api/tailor` — tailor a resume
- `POST /api/pipeline/run` — run full pipeline
- `GET /api/logs/stream` — SSE log stream
- `GET /api/applications` — list applications from Excel log
- `POST /api/email/check` — check recruiter email updates
- `GET /api/health` — health check
- `GET /api/config/status` — integration status (secrets masked)
- `GET /api/admin/demo` / `POST /api/admin/demo` — demo mode toggle

## Development

### Backend only

```bash
cd backend_api
cp ../.env .env
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### Frontend only

```bash
cd frontend
npm install
npm run dev
```

The dev server expects the backend at `http://localhost:8000`.

## Running tests

### Backend tests

```bash
cd backend_api
pytest
```

### Frontend lint / type check

```bash
cd frontend
npm run lint
npm run type-check
```

## Architecture highlights

- **Existing logic preserved**: the FastAPI app imports `Orchestrator`, `Settings`, `ScoringAgent`, `TailoringAgent`, and other classes from `LokAyiti/Job_agent` instead of rewriting them.
- **Demo isolation**: all external calls are bypassed when `DEMO_MODE=true`; mock data lives in `backend_api/app/services/demo_data.py`.
- **Safe by default**: dry-run is the pipeline default and auto-submit is disabled unless `ENABLE_AUTO_SUBMIT=true` and the platform is in the trusted list.
- **Log streaming**: an in-memory ring buffer feeds the `/api/logs/stream` SSE endpoint so the frontend can show live pipeline output.
- **Custom visuals**: Canvas UI-style gradient/particle effects are custom-built; no Canvas UI components are copied, respecting the source license.

## License

The new frontend and backend facade code is provided as-is for your own use. The underlying `LokAyiti/Job_agent` logic remains under its own repository license.
