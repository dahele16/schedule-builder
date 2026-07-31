# Design: Student Schedule MVP

## Technical Approach

Deliver four reviewable slices without changing MVP scope. Slice 1 replaces hardcoded SQLite/secrets with env-driven FastAPI settings, production Neon Postgres, Alembic migrations, pytest/TestClient, and GitHub Actions backed by an ephemeral Postgres service. Slice 2 modernizes the static UI to React + Tailwind and adds guided paste using the approved one-line-per-section grammar, editable validation, conflict-free generation, and deterministic explanations. Slice 3 keeps entry/generation anonymous and gates only saving behind Google OAuth. Slice 4 documents Vercel frontend and Render API rollout.

## Architecture Decisions

| Area | Choice | Alternatives considered | Rationale |
|---|---|---|---|
| Delivery | Four slices: foundation, scheduling UX, saved schedules, deployment | One bulk PR | Keeps review load and rollback boundaries safe. |
| Config/DB | `backend/config.py` loads env; SQLAlchemy/SQLModel uses Neon `DATABASE_URL` for preview/production; Alembic uses a direct migration URL outside CI | Keep SQLite/create_all | Persistent environments need managed Postgres; migrations must not depend on `create_all`. |
| Tests/CI | `pytest`, FastAPI `TestClient`, per-test isolated schema/data, GitHub Actions `postgres` service container | CI against Neon or production secrets; keep `backend/test.py` | CI must be repeatable without external databases or secrets. |
| Frontend | Vite React + Tailwind app; `VITE_API_BASE_URL` | CDN/static JS | React supports preview/edit state and deployable builds. |
| Paste format | Initial parser accepts `course | section | days | start-end`, one section per line | FAU-specific registrar parsing now | Simple grammar ships quickly; FAU compatibility is later work. |
| Ranking | Pure backend function returns ranked schedules with score breakdown and stable tie key | Client-only ranking/random order | Deterministic server contract is testable and explainable. |
| Auth | Google authorization-code flow only for save APIs; server exchanges code; httpOnly session/JWT cookie | Password auth or browser token exchange | Matches Google security guidance and removes current hardcoded JWT secret path. |

## Data Flow

Paste text lines (`course | section | days | start-end`) -> React parser preview -> field validation -> `POST /schedules/generate` -> backend validates sections -> combines non-overlapping sections -> ranks by weighted preferences -> React displays calendar + explanations. Save flow: Save click -> `GET /auth/google/start` with state -> Google redirect exact URI -> `GET /auth/google/callback` validates state, exchanges code server-side -> user/session created -> `POST /saved-schedules` persists selected generated payload.

## File Changes

| File | Action | Description |
|---|---|---|
| `backend/config.py` | Create | Pydantic settings, env validation, safe public config. |
| `backend/database.py` | Modify | Env engine, `pool_pre_ping`, session dependency; stop `create_all` in production. |
| `backend/models.py` | Modify | Fix PK defaults; add Google user and saved schedule tables. |
| `backend/schemas.py`, `backend/ranking.py`, `backend/parsing.py` | Create | API DTOs, deterministic ranking, parser/validators for `course | section | days | start-end`. |
| `backend/routers/schedules.py`, `auth_google.py`, `saved_schedules.py`, `health.py` | Create/Modify | Generation, OAuth, owned saves, readiness. |
| `alembic/*` | Create | Migration discipline using direct DB URL. |
| `backend/tests/*`, `pytest.ini` | Create | Unit/integration tests with isolated DB. |
| `.github/workflows/pr-ci.yml` | Create | PR backend tests/config checks using a GitHub Actions ephemeral Postgres service, not Neon/secrets. |
| `frontend/package.json`, `src/App.jsx`, `src/components/*`, `src/services/api.js`, `tailwind.config.js` | Create/Modify | React/Tailwind scheduling app and env API base. |
| `docs/deployment.md`, `.env.example`, `render.yaml`, `vercel.json` | Create | Vercel/Render env and release checklist. |

## Interfaces / Contracts

Initial paste grammar is one section per line: `course | section | days | start-end`, for example `COP3530 | 001 | MW | 09:00-10:15`. FAU-specific formats, OCR, scraping, and portal import are unsupported compatibility work. `POST /schedules/generate` accepts `{courses:[{code,name,sections:[{id,label,meetings:[{day,start,end}]}]}], preferences:{compactness,morning,dayBalance}}`; returns `{schedules:[{id,sections,score,explanation:[{factor,weight,impact}]}]}`. Invalid paste/edit returns 422 with row/field errors and never mutates confirmed data. `POST /saved-schedules` requires authenticated session and stores only owner-visible schedules.

OAuth essentials: registered redirect URI MUST exactly match `{API_BASE_URL}/auth/google/callback`; client secret stays server env only; frontend receives no secret; state is random, stored server-side or signed httpOnly cookie, and validated before token exchange; code is exchanged server-side against Google's token endpoint.

## Testing Strategy

| Layer | What to Test | Approach |
|---|---|---|
| Unit | approved paste grammar rows, malformed rows, conflict detection, ranking weights/ties | pytest pure functions. |
| Integration | config failure, health DB status, generate/save/OAuth callback errors | TestClient against isolated data on ephemeral Postgres. |
| CI | dependency install, migration check, pytest | GitHub Actions `postgres` service with generated test credentials; no Neon, production DB, or secrets. |
| Frontend | build and core validation states | Vite build; component tests optional after tool choice. |

## Threat Matrix

| Boundary | Applicability | Design response | Planned RED tests |
|---|---|---|---|
| Documentation-like paths | N/A: no executable-file classification. | No execution from uploaded/pasted content. | N/A |
| Git repository selection | N/A: no VCS automation. | CI runs fixed repo checkout. | N/A |
| Commit state | N/A: no commit automation. | N/A | N/A |
| Push state | N/A: no push automation. | N/A | N/A |
| PR commands | N/A: no PR command composition. | GitHub Actions only. | N/A |

## Migration / Rollout

Slice 1: add config, Alembic baseline, production/preview Neon env docs, and CI with ephemeral Postgres. Slice 2: ship anonymous React generation using the simple paste grammar; FAU-specific format compatibility stays deferred. Slice 3: add OAuth and saved schedules migration; existing anonymous flow unchanged. Slice 4: configure Vercel previews/prod and Render defaults; release only after checklist confirms env separation and DB readiness.

## Security Boundaries

CORS allowlist comes from env; no wildcard production credentials. Anonymous endpoints cannot write persisted user data. Save/list APIs filter by authenticated user id. CI uses disposable Postgres credentials generated inside GitHub Actions and must not read Neon or production secrets. Logs must never print `DATABASE_URL`, OAuth secret, tokens, or state values. OCR, scraping, portal login, shell execution, and browser automation remain unsupported.

## Open Questions

None.
