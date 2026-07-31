# Exploration: schedule-ux-recovery

## Status
success

## Executive Summary
- The source code already imports React in every JSX module, so the reported classic-runtime symptom is more likely a build/deploy mismatch or stale browser bundle than missing imports in source.
- The `Failed to fetch` path is likely real and immediate: the frontend defaults to `http://127.0.0.1:8000`, while backend CORS defaults only allow port `3000`, not the Vite dev server on `5173`.
- Time editing works, but the current controls are visually weak; the paste → preview → correct → generate flow is functional but still feels like a raw form instead of a guided recovery workflow.

## Artifacts
- OpenSpec: `openspec/changes/schedule-ux-recovery/exploration.md`
- Engram: `sdd/schedule-ux-recovery/explore`

## Current State
- Frontend entrypoint is Vite-based (`frontend/index.html` → `frontend/src/main.jsx` → `frontend/src/App.jsx`).
- All JSX files currently import React explicitly, including `main.jsx` and every component under `frontend/src/components/`.
- API access is centralized in `frontend/src/services/api.js`, which falls back to localhost if `VITE_API_BASE_URL` is unset.
- Backend CORS allowlist comes from `backend/config.py`; local defaults do not include the Vite dev origin.
- The schedule builder UI already has a 3-step mental model, but the preview/edit/generate handoff is not emphasized enough.

## Affected Areas
- `frontend/src/main.jsx` — app bootstrap and React runtime entry.
- `frontend/src/App.jsx` — paste parsing, edit flow, generate action, and state coordination.
- `frontend/src/components/CoursePreview.jsx` — time editability and readability.
- `frontend/src/components/PasteInput.jsx` — first-step input and preview affordance.
- `frontend/src/services/api.js` — browser API target and fetch behavior.
- `backend/config.py` — CORS defaults and environment validation.
- `docs/deployment.md` — environment expectations for preview/prod.

## Prioritized Recovery Plan
1. **Restore browser → API connectivity**
   - Align `VITE_API_BASE_URL` with the deployed API in every non-local environment.
   - Expand CORS/origin guidance to cover local Vite (`5173`) and deployed frontend origins.
   - Remove ambiguity in browser errors by surfacing a clear “API unreachable / env missing” state.

2. **Normalize the runtime/build path**
   - Confirm the shipped frontend is the Vite-built bundle, not stale output.
   - Verify the deployed bundle matches the current source so React runtime errors are not coming from old artifacts.

3. **Make time editing legible**
   - Keep the edit controls, but present clearer labels, spacing, and validation hints so start/end times are obvious.
   - Reduce visual ambiguity around time format and error state.

4. **Guide the paste → review → generate flow**
   - Make the 3-step flow explicit in UI copy and control states.
   - Prevent generation until previewed/validated data is present.
   - Ensure correction and regeneration are obvious after a failed parse.

## Acceptance Criteria
- The app loads with no browser console errors related to React runtime imports.
- The frontend can reach the backend from the intended browser origin without `Failed to fetch`.
- Missing/misconfigured API base URL produces a clear, actionable UI/state instead of silent failure.
- Time inputs are readable, labeled, and editable without guessing the expected format.
- Users can paste, preview, correct, and generate in a clearly guided sequence.
- Generate remains disabled until the previewed data is valid.
- The recovery path preserves anonymous generation and does not expand scope into auth or persistence changes.

## Verification Approach
- Build the frontend and confirm the shipped bundle matches the current source.
- Open the app in a browser, paste sample rows, and verify preview/edit/generate with no console or network errors.
- Confirm the browser can call the backend from the configured frontend origin.
- Validate backend CORS/environment settings against the local Vite origin and deployed preview/prod origins.
- Smoke test the primary flow: paste → preview → edit time → generate → view ranked results.

## Risks
- A stale deployment artifact could masquerade as a source-level React import problem.
- Fixing only the frontend URL without CORS/origin alignment will leave `Failed to fetch` unresolved.
- Overstating the UX repair could expand scope beyond a recovery slice and delay the real fix.

## Next Recommended
sdd-propose

## Skill Resolution
fallback-path
