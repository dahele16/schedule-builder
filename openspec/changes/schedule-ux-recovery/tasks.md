# Tasks: Schedule UX Recovery

## Phase 1: Work Unit 1 — Backend recovery contract

- [x] 1.1 Update `backend/config.py` to default CORS for `http://localhost:5173` and `http://127.0.0.1:5173`, and reject wildcard origins in preview/production.
- [x] 1.2 Extend `backend/tests/test_config.py` for comma-separated CORS parsing, local Vite defaults, and preview/prod validation.
- [x] 1.3 Update `docs/deployment.md` with exact `VITE_API_BASE_URL` / `CORS_ORIGINS` expectations and browser smoke prerequisites.

## Phase 2: Work Unit 2 — API error contract + gating

- [x] 2.1 Update `frontend/src/services/api.js` to normalize the base URL and emit typed `ApiError` kinds for reachability, HTTP, and validation failures.
- [x] 2.2 Refactor `frontend/src/App.jsx` to keep pasted edits, separate validation from request outcome, and gate generate until preview data is valid.
- [x] 2.3 Wire retry/reset behavior so stale success data clears only on a fresh failure and the current request outcome stays visible.

## Phase 3: Work Unit 3 — Guided UX + verification

- [x] 3.1 Refresh `frontend/src/components/PasteInput.jsx` copy so step 1 clearly drives paste → preview.
- [x] 3.2 Update `frontend/src/components/CoursePreview.jsx` with visible day/time labels, readable edit controls, inline validation hints, and disabled-generate guidance.
- [x] 3.3 Update `frontend/src/components/ScheduleResults.jsx` to show persistent reachability/configuration guidance distinct from empty or validation states.
- [x] 3.4 Verify backend config with `python backend/test.py`, verify frontend bundle with `npm run build` in `frontend/`, and capture browser smoke notes for the recovery flow.
