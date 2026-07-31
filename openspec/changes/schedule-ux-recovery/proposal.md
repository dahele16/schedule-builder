# Proposal: Schedule UX Recovery

## Intent

Recover the browser schedule-building experience by removing environment ambiguity, making API failures actionable, and turning the existing paste/edit/generate flow into a guided path users can complete without guessing.

## Scope

### In Scope
- Frontend API reachability and backend CORS/origin alignment for local Vite, preview, and production.
- Vite runtime/bundle consistency checks so deployed code matches current React source.
- Actionable API-unreachable and misconfiguration error state.
- Readable, labeled time/day controls with validation hints.
- Guided paste → preview → correct → generate UX with generation gated by valid preview data.

### Out of Scope
- Authentication, saved schedules, persistence, ranking algorithm, parser format expansion, OCR/scraping, or portal automation.
- Replacing React/Vite, changing backend data models, or implementing application code in this proposal phase.

## Capabilities

### New Capabilities
- `schedule-ux-recovery`: Browser recovery requirements for API reachability, runtime consistency, actionable errors, readable time controls, and guided paste-preview-correct-generate flow.

### Modified Capabilities
- None; no existing OpenSpec specs are present.

## Approach

Use the exploration’s recovery order: first prove browser-to-API connectivity and CORS configuration, then confirm the shipped Vite bundle is current, then improve the existing React flow copy/control states without expanding product scope.

## Affected Areas

| Area | Impact | Description |
|------|--------|-------------|
| `frontend/src/services/api.js` | Modified | API base URL behavior and user-facing unreachable errors. |
| `backend/config.py` | Modified | CORS defaults/validation for Vite and deployed frontend origins. |
| `frontend/src/main.jsx` | Modified | Runtime/bundle consistency verification target. |
| `frontend/src/App.jsx` | Modified | Flow state, generate gating, and actionable result messaging. |
| `frontend/src/components/PasteInput.jsx` | Modified | Step 1 guidance and preview affordance. |
| `frontend/src/components/CoursePreview.jsx` | Modified | Step 2 validation, readable time/day editing, generate CTA state. |
| `docs/deployment.md` | Modified | Required API URL, CORS, and bundle deployment expectations. |

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| Stale deployment mimics source bug | Med | Verify Vite build output and deployed bundle before source-level runtime changes. |
| URL fix without CORS still fails | High | Treat API base URL and CORS origins as one acceptance path. |
| UX polish expands scope | Med | Keep changes to recovery flow only; no auth, persistence, ranking, or parser expansion. |

## Rollback Plan

Revert the change files and restore prior environment values. If deployed, redeploy the previous frontend bundle and backend config, then re-run the browser smoke path.

## Dependencies

- Correct `VITE_API_BASE_URL`, backend API URL, and allowed frontend origins for each environment.
- Frontend build command: `npm run build` from `frontend/`.

## Success Criteria

- [ ] App loads with no React runtime console errors from the shipped bundle.
- [ ] Browser origin can call the backend without `Failed to fetch`.
- [ ] Missing or unreachable API configuration shows clear corrective guidance.
- [ ] Time/day controls are labeled, readable, editable, and validated.
- [ ] Users can paste, preview, correct, and generate only after valid preview data exists.
