# Proposal: Student Schedule MVP

## Intent
Deliver a production-ready MVP in small dependency-ordered slices: first make the stack safe and testable, then ship schedule generation, then add saved schedules, then prepare deployment.

## Scope

### In Scope
- Slice 1: environment-based settings/secrets, mandatory Neon Postgres, migrations, pytest backend harness, and GitHub Actions PR checks.
- Slice 2: React + Tailwind frontend with guided pasted-course input, editable preview, conflict-free generation, and explainable preference-weighted ranking.
- Slice 3: anonymous exploration, Google OAuth only at save, and user-owned saved schedules.
- Slice 4: Vercel Git-backed frontend previews/production, Render-hosted API by default, environment separation, and production checklist.

### Out of Scope
- OCR, FAU portal scraping/import, or browser automation.
- Complex E2E testing beyond lightweight PR checks.
- Collaboration, sharing, analytics, and custom CI deployment automation.

## Capabilities

### New Capabilities
- `engineering-foundation`: Environment settings, Neon-backed persistence, migrations, pytest, and CI checks.
- `guided-course-entry`: Pasted course input, editable preview, and validation feedback.
- `schedule-generation`: Conflict-free combinations with preference-weighted, explainable ranking.
- `saved-schedules`: Google OAuth-gated saves and user-owned retrieval.
- `deployment-readiness`: Vercel frontend, Render API, environment separation, and release checklist.

### Modified Capabilities
- None; no existing `openspec/specs/` capabilities were found.

## Approach
Deliver in order. Stabilize FastAPI configuration, Neon migrations, tests, and CI first. Then replace the static UI path with React + Tailwind for paste/review/generate/rank. Add OAuth and persistence only for saving. Finish with Vercel + Render deployment documentation and environment checks.

## Affected Areas

| Area | Impact | Description |
|------|--------|-------------|
| `backend/config.py`, `.env*`, migrations | New/Modified | Env settings, secret removal, Neon target. |
| `backend/tests/*`, `.github/workflows/*` | New | Pytest harness and PR CI. |
| `frontend/*` | Modified | React + Tailwind schedule UX. |
| `backend/logic.py`, routers, models | Modified | Generation, ranking, auth, saved schedules. |
| deployment docs/config | New | Vercel frontend, Render API, checklist. |

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| Neon migration exposes config gaps. | Med | Ship foundation first with env validation and rollbackable migrations. |
| Ranking feels arbitrary. | Med | Show scoring factors and test tie-break behavior. |
| Deployment scope expands. | Med | Use Vercel + Render defaults; defer custom automation. |

## Rollback Plan
Rollback by slice: revert CI/config changes before release, disable the new frontend route if scheduling regresses, gate saved-schedule APIs off if OAuth/persistence fails, and keep deployment checklist changes documentation-only until production cutover.

## Dependencies

- Neon Postgres project and environment-specific `DATABASE_URL` values.
- Google OAuth client configuration.
- Vercel project for frontend and Render service for API.
- Documented first-pass pasted-course format.

## Success Criteria

- [ ] No hardcoded secrets/config remain; Neon migrations and pytest CI run on PRs.
- [ ] Students paste, edit, generate, and understand ranked conflict-free schedules anonymously.
- [ ] Google OAuth is required only to save; saved schedules are user-owned and persistent.
- [ ] Vercel + Render deployment readiness is documented with separated environments.
