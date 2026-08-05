# Smoke Test Checklist

Run through this checklist after `docker compose up --build` finishes and both services are healthy.

## 1. Service health

- [ ] Backend responds at http://localhost:8000/health with `{"status":"ok"}`.
- [ ] Backend docs load at http://localhost:8000/docs.
- [ ] Frontend loads at http://localhost:3000.
- [ ] Demo badge is visible in the UI.

## 2. Landing page

- [ ] Animated hero renders without errors.
- [ ] Value props are visible (profile, discovery, scoring, tailoring, tracking).
- [ ] "Start profile setup" CTA navigates to `/profile`.

## 3. Profile setup

- [ ] Open `/profile`.
- [ ] Complete all wizard steps: personal info, preferences, skills, experience, education, assets.
- [ ] Submit the form and see a success toast/confirmation.
- [ ] Refresh the page; previously saved values reload from the backend.

## 4. Discovery

- [ ] Open `/discover`.
- [ ] Select sources (e.g., `demo`).
- [ ] Click **Run discovery**.
- [ ] A table of jobs appears with title, company, location, source.
- [ ] Search and sort controls work.
- [ ] Bookmark/shortlist toggle updates the UI.

## 5. Fit scoring

- [ ] Open `/score`.
- [ ] Click **Run scoring**.
- [ ] Each job shows a match score (0-100), reason, and missing skills list.
- [ ] Approve/reject actions update job status.

## 6. Resume tailoring

- [ ] Open `/tailor`.
- [ ] Select a job and click **Generate tailored resume**.
- [ ] A result card appears with a downloadable PDF path/URL and consistency notes.
- [ ] In demo mode the path points to a sample/mock file.

## 7. Pipeline run

- [ ] Open `/pipeline`.
- [ ] Confirm **Dry-run** toggle is ON.
- [ ] Click **Start pipeline**.
- [ ] Live logs stream into the logs panel via SSE.
- [ ] Jobs finish with statuses like `queued`, `failed`, or `duplicate` — never `submitted` while dry-run is on.

## 8. Applications tracker

- [ ] Open `/tracker`.
- [ ] Table shows status, source, company, title, date, and notes.
- [ ] Filters for submitted, queued, failed, duplicate, responded, needs_human work.

## 9. Recruiter replies

- [ ] Open `/replies`.
- [ ] Click **Check email**.
- [ ] Detected recruiter responses are listed.
- [ ] Draft reply suggestions are shown if available.

## 10. Admin / settings

- [ ] Open `/admin`.
- [ ] Integration status shows which services are configured (all should show "not configured" in demo mode).
- [ ] Health panel shows backend status.
- [ ] Toggle demo mode off/on and verify the demo badge appears/disappears.
- [ ] Secrets are masked (show as `***` or omitted).

## 11. Demo mode safety

- [ ] With `DEMO_MODE=true` and no API keys, all flows complete successfully.
- [ ] No external API calls are made (no LLM, Gmail, Outlook, 2Captcha, Scrapling).
- [ ] No real job submissions occur.

## 12. Responsiveness

- [ ] UI is usable at 375px width (mobile).
- [ ] Sidebar collapses or hides on mobile.
- [ ] Tables horizontally scroll on small screens.

## 13. Accessibility

- [ ] Keyboard navigation works through forms and sidebar.
- [ ] Focus rings are visible.
- [ ] `prefers-reduced-motion` disables heavy canvas animation.

## Troubleshooting

| Symptom | Check |
|---------|-------|
| Frontend can't reach backend | `NEXT_PUBLIC_API_URL` and backend container logs. |
| Backend fails to import `job_agent` | Dockerfile clone step and `PYTHONPATH`. |
| Discovery returns empty | `DEMO_MODE` and backend logs. |
| Pipeline logs don't stream | `/api/logs/stream` SSE endpoint and browser network tab. |
| Profile doesn't persist | `PROFILE_JSON` path inside container and volume mounts. |
