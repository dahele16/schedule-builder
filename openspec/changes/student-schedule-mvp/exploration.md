# Exploration: student-schedule-mvp

### Current State
The app is still a manual, static prototype: users add subjects/sections/blocks one at a time in browser JS, the backend generates only conflict-free combinations, and persistence is SQLite with ad hoc auth. There is no bulk import path, no schedule ranking model, no OCR pipeline, and no React/Tailwind build stack yet.

### Affected Areas
- `backend/logic.py` — current schedule generation is conflict-only and must evolve into ranking-aware search.
- `backend/models.py` — data model is too small for preferences, imported course catalogs, and user-owned plans.
- `backend/database.py` — SQLite must be replaced with Neon Postgres for deployment and concurrency.
- `backend/auth.py`, `backend/routers/login.py`, `backend/routers/users.py` — current username/password JWT flow is not the target; Google OAuth belongs behind FastAPI.
- `frontend/index.html`, `frontend/src/js/app.js`, `frontend/src/js/components/*`, `frontend/src/js/services/api.js` — current UI is DOM-first and one-item-at-a-time.
- `openspec/config.yaml` — testing is still ad hoc; formalize tests before risky backend changes.

### Approaches
1. **Core scheduling slice first** — add bulk course/section ingestion, conflict-free generation, and preference-weighted ranking behind the existing backend/API.
   - Pros: delivers the user-visible value first; keeps scope tight; avoids OCR/auth complexity.
   - Cons: still lives on the legacy frontend stack for one more slice; deployment/auth remain unfinished.
   - Effort: Medium

2. **Foundation-first vertical slice** — modernize persistence and auth first (Neon Postgres + Google OAuth), then rebuild ingestion/ranking on top.
   - Pros: production-ready base; cleaner security and hosting story.
   - Cons: slower time-to-value; high risk of spending the first slice on plumbing.
   - Effort: High

3. **OCR-assisted ingestion later** — treat FAU screenshots as optional user uploads for OCR extraction, not portal scraping or browser automation.
   - Pros: respects privacy boundaries; can reduce manual typing when bulk import is hard to obtain.
   - Cons: OCR quality is variable; needs explicit consent, review, and correction UX.
   - Effort: High

### Recommendation
Start with the **core scheduling slice**: structured bulk input (JSON/CSV/paste), conflict-free schedule generation, and preference-weighted ranking. Keep Google OAuth, Neon migration, React/Tailwind modernization, and OCR as follow-on slices so the first delivery proves the app is useful before expanding scope.

### Risks
- Screenshot-based intake can expose sensitive portal data; it must be opt-in, user-uploaded OCR only, with clear review/edit before saving.
- The current backend auth and persistence are not secure or production-ready, so they need explicit hardening before deployment.
- Ranking logic can become untrustworthy if weights, tie-breaking, and conflict detection are not tested early.

### Ready for Proposal
Yes — propose a first slice centered on bulk ingestion plus ranked schedule generation, and state that OCR and Google OAuth are intentionally deferred unless the user explicitly wants them in slice 1.
