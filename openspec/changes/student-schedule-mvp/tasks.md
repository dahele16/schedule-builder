# Tasks: Student Schedule MVP

## Review Workload Forecast

| Field | Value |
|-------|-------|
| Estimated changed lines | 650-850 |
| 400-line budget risk | High |
| Chained PRs recommended | Yes |
| Suggested split | PR 1 → PR 2 → PR 3 → PR 4 |
| Delivery strategy | ask-on-risk |
| Chain strategy | pending |

Decision needed before apply: Yes
Chained PRs recommended: Yes
Chain strategy: pending
400-line budget risk: High

### Suggested Work Units

| Unit | Goal | Likely PR | Focused test command | Runtime harness | Rollback boundary |
|------|------|-----------|----------------------|-----------------|-------------------|
| 1 | Env/config + migration/CI foundation | PR 1 | `python -m pytest backend/tests/test_config.py -q` | Start API with valid/missing env against ephemeral Postgres; confirm health/readiness | `backend/config.py`, `backend/database.py`, `backend/main.py`, `backend/tests/test_config.py`, `alembic/`, `.github/workflows/pr-ci.yml` |
| 2 | Parser/ranking/generate flow | PR 2 | `python -m pytest backend/tests/test_parsing.py backend/tests/test_ranking.py -q` | Submit one-line paste, generate schedules, verify no conflicts and stable ordering | `backend/parsing.py`, `backend/ranking.py`, `backend/schemas.py`, `backend/routers/schedules.py` |
| 3 | Guided React/Tailwind UI | PR 3 | `npm run build` | Paste/edit/correct sample courses in browser and generate from `VITE_API_BASE_URL` | `frontend/package.json`, `frontend/index.html`, `frontend/src/App.jsx`, `frontend/src/components/*`, `frontend/src/services/api.js`, `frontend/tailwind.config.js` |
| 4 | Google save flow + deployment readiness | PR 4 | `python -m pytest backend/tests/test_saved_schedules.py backend/tests/test_auth_google.py -q` | Save from signed-in and signed-out states; verify preview/Render checklist | `backend/auth.py`, `backend/models.py`, `backend/routers/*`, `docs/deployment.md`, `.env.example`, `render.yaml`, `vercel.json` |

## Phase 1: Foundation

- [x] 1.1 RED: Add failing tests for env validation, readiness, and migration-backed DB startup in `backend/tests/test_config.py` and `backend/tests/test_health.py`.
- [x] 1.2 GREEN: Implement `backend/config.py`, refactor `backend/database.py`/`backend/main.py`, add `backend/routers/health.py`, and create the Alembic baseline.
- [x] 1.3 CI: Replace ad hoc startup checks with `pytest.ini` plus `.github/workflows/pr-ci.yml` using ephemeral Postgres.

## Phase 2: Core Scheduling

- [x] 2.1 RED: Add parser/ranking tests for supported paste grammar, malformed rows, no-conflict filtering, and stable ties.
- [x] 2.2 GREEN: Implement `backend/parsing.py`, `backend/ranking.py`, `backend/schemas.py`, and update `backend/routers/schedules.py` to return ranked explanations.
- [x] 2.3 Wire the React schedule flow with pasted-course preview and validation in the new frontend shell.

## Phase 3: Saved Schedules

- [x] 3.1 RED: Add OAuth/save ownership tests for anonymous generation, save-required login, and user isolation.
- [x] 3.2 GREEN: Implement Google OAuth callback/state handling, session/cookie auth, and user-owned save/list APIs in backend routers/models.
- [x] 3.3 Connect save CTA and auth state in `frontend/src/services/api.js` and `frontend/src/App.jsx`.

## Phase 4: Deployment

- [x] 4.1 Document Vercel frontend, Render API, env separation, and release checklist in `docs/deployment.md`, `.env.example`, `render.yaml`, and `vercel.json`.
- [x] 4.2 Add readiness/health checks that surface DB connectivity and migration status without exposing secrets.
- [x] 4.3 Remove or isolate legacy SQLite/static-JS paths only after the React + Postgres flow is verified.
