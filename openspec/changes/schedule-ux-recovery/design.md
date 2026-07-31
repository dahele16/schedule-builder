# Design: Schedule UX Recovery

## Technical Approach

Recover the existing React/Vite flow without changing product scope: make API reachability explicit, classify network/CORS failures in the service layer, surface persistent corrective UI state, and tighten the paste → preview → correct → generate path already present in `App.jsx`, `PasteInput.jsx`, and `CoursePreview.jsx`. Backend work is limited to CORS/API configuration defaults and validation in `backend/config.py` and existing FastAPI middleware wiring in `backend/main.py`.

## Architecture Decisions

| Option | Tradeoff | Decision |
|---|---|---|
| Add a new API health client before generation | More code and another request path | Reject for MVP; generation failure already proves reachability, while `/health`/`/ready` remain verification tools. |
| Centralize API error classification in `frontend/src/services/api.js` | Keeps UI simple but requires a small contract extension | Choose this: emit typed `ApiError` with `kind: 'reachability' | 'http' | 'validation'` and include the API base URL. |
| Add local Vite origin to backend CORS defaults | Slightly broader local default | Choose this: include `http://127.0.0.1:5173` and `http://localhost:5173`; preview/production still reject wildcard origins. |
| Split guided workflow into new route/state machine | Cleaner long-term but unnecessary churn | Reject; use existing component boundaries and derived state to stay within recovery scope. |

## Data Flow

```text
PasteInput -> App.parsePaste -> CoursePreview validation -> api.generateSchedules
     |              |                    |                    |
     |              v                    v                    v
     +-------- guided copy/errors ---- generate gate ---- ScheduleResults
                                                   |
                                             reachability error
```

## File Changes

| File | Action | Description |
|---|---|---|
| `backend/config.py` | Modify | Add Vite 5173 local CORS defaults; validate preview/production CORS has explicit HTTPS origins and no wildcard. |
| `backend/tests/test_config.py` | Modify | Cover comma-separated CORS parsing and local Vite defaults/production rejection. |
| `frontend/src/services/api.js` | Modify | Normalize API base URL, classify fetch/network failures as reachability errors with corrective metadata. |
| `frontend/src/App.jsx` | Modify | Track request outcome separately from validation, preserve edits, gate generation, and clear stale results predictably. |
| `frontend/src/components/PasteInput.jsx` | Modify | Strengthen Step 1 guidance and preview affordance only. |
| `frontend/src/components/CoursePreview.jsx` | Modify | Add visible field labels/hints, row-specific validation, and disabled generate guidance. |
| `frontend/src/components/ScheduleResults.jsx` | Modify | Render persistent reachability/config error guidance distinct from no-results and validation messages. |
| `docs/deployment.md` | Modify | Document `VITE_API_BASE_URL`, `CORS_ORIGINS`, bundle freshness, and browser smoke evidence. |

## Interfaces / Contracts

```js
new ApiError(message, { status, kind, apiBaseUrl })
// kind: 'reachability' for TypeError/fetch/CORS-style failures,
//       'http' for non-2xx API responses,
//       'validation' for UI-side blocking preview errors.
```

Environment contract: frontend `VITE_API_BASE_URL` MUST match backend `API_BASE_URL` origin used for browser requests; backend `CORS_ORIGINS` MUST include each deployed frontend origin exactly. Local defaults include Vite 5173 and legacy 3000 origins.

## Testing Strategy

| Layer | What to Test | Approach |
|---|---|---|
| Unit | CORS parsing/defaults and preview/production rejection | Extend `backend/tests/test_config.py`; run `python -m pytest backend/tests/test_config.py`. |
| Build | Current Vite bundle compiles | Run `npm run build` from `frontend/`. |
| Manual/browser | Runtime, CORS, error state, labels, guided flow | Browser smoke: load app, generate with valid rows, test blocked invalid row, test wrong API URL/unavailable API, capture outcome in verify report. |

## Work-Unit Boundaries

- Unit 1 (<400 changed lines): backend CORS config + config tests + deployment doc updates.
- Unit 2 (<400 changed lines): frontend API error contract + `App.jsx` request outcome/gating.
- Unit 3 (<400 changed lines): UI copy/labels/hints across paste, preview, results + verification notes.

## Migration / Rollout

No data migration required. Roll out by setting exact frontend/API environment values, rebuilding Vite, redeploying frontend/backend, then running the browser/API smoke plan before promotion.

## Open Questions

None.
