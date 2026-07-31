# Deploy Schedule Builder on Vercel and Render

Use Vercel for the Vite React frontend and Render for the FastAPI API. Keep local, preview, and production settings separate so release readiness can be checked without exposing secrets.

## Quick path

1. Create separate Neon databases or branches for preview and production.
2. Create a Render Web Service from `render.yaml` for the API.
3. Create a Vercel project for the frontend and set `VITE_API_BASE_URL` to the exact Render API origin for each environment.
4. Register Google OAuth redirect URIs for each API environment: `{API_BASE_URL}/auth/google/callback`.
5. Complete the release checklist before promoting production.

## Deployment targets

| Layer | Target | Source | Build | Runtime check |
|---|---|---|---|---|
| Frontend | Vercel | `frontend/` | `npm install` then `npm run build` | Open the Vercel URL and generate an anonymous schedule. |
| API | Render Web Service | `backend.main:app` | `pip install -r requirements.txt` | `GET /health` returns 200 and `GET /ready` returns ready when DB and migrations are current. |
| Database | Neon Postgres | Managed service | Alembic migrations via Render start command | `/ready` reports database connectivity and migration status. |

## Readiness signals

`GET /health` is a lightweight application liveness check. `GET /ready` is the release gate: it returns HTTP 200 only when the configured database accepts a query and the applied Alembic revision matches the migration head. The readiness payload intentionally exposes only non-secret operational facts:

- `environment`
- database `connected`, `configured`, `dialect`, `driver`, and whether persistence is required for the environment
- migration `current_revision`, `head_revision`, and `up_to_date`

The payload MUST NOT include database URLs, usernames, passwords, hosts, OAuth values, session secrets, tokens, or cookie values.

## Environment separation

| Environment | Owner | Frontend URL | API URL | Database | Notes |
|---|---|---|---|---|---|
| Local | Developer | `http://127.0.0.1:5173` | `http://127.0.0.1:8000` | Local SQLite or disposable local Postgres | Use `.env`; never commit real secrets. |
| Preview | Vercel/Render preview services | Vercel preview URL | Render preview API URL | Neon preview branch/database | Must use preview OAuth credentials or redirect URI. |
| Production | Vercel/Render production services | Production Vercel domain | Production Render API URL | Neon production database | Must use production secrets and exact Google redirect URI. |

## Required environment values

### Frontend: Vercel

| Variable | Preview | Production | Secret? | Purpose |
|---|---|---|---|---|
| `VITE_API_BASE_URL` | Preview Render API origin | Production Render API origin | No | Browser API target used by the React app. |

`VITE_API_BASE_URL` must be only the API origin, with no trailing endpoint path. For example, use `https://schedule-api-preview.onrender.com`, not `/schedules` or a stale local URL. Rebuild and redeploy the Vite bundle after changing this value; already-built browser assets keep the value that existed at build time.

### API: Render

| Variable | Preview | Production | Secret? | Purpose |
|---|---|---|---|---|
| `APP_ENV` | `preview` | `production` | No | Enables non-local startup validation. |
| `DATABASE_URL` | Neon preview connection string | Neon production connection string | Yes | Runtime SQLModel/SQLAlchemy database connection. |
| `MIGRATION_DATABASE_URL` | Neon preview direct connection string | Neon production direct connection string | Yes | Alembic migration connection; use when pooled runtime URLs are not suitable for migrations. |
| `SECRET_KEY` | Strong preview value | Strong production value | Yes | Signs session cookies. Use at least 32 random characters. |
| `API_BASE_URL` | Preview Render API origin | Production Render API origin | No | Builds the Google OAuth callback URL. |
| `FRONTEND_BASE_URL` | Preview Vercel URL | Production Vercel URL | No | OAuth success redirect target. |
| `CORS_ORIGINS` | Preview Vercel URL | Production Vercel URL | No | Comma-separated browser origins allowed to send credentialed requests. |
| `GOOGLE_OAUTH_CLIENT_ID` | Preview OAuth client ID | Production OAuth client ID | Yes | Google authorization-code flow client ID. |
| `GOOGLE_OAUTH_CLIENT_SECRET` | Preview OAuth client secret | Production OAuth client secret | Yes | Server-side Google token exchange secret. |
| `SESSION_COOKIE_SECURE` | `true` | `true` | No | Required for HTTPS cookie transport. |
| `SESSION_EXPIRE_MINUTES` | `10080` | `10080` | No | Session lifetime in minutes. |

`CORS_ORIGINS` must list every browser origin that will call the API exactly, separated by commas when there is more than one value. Preview and production must use explicit HTTPS origins and must not use `*`. Local development defaults include `http://127.0.0.1:5173`, `http://localhost:5173`, `http://127.0.0.1:3000`, and `http://localhost:3000`.

## Browser smoke prerequisites

Before treating a preview or production deployment as recovered, confirm these configuration pairs match:

- The deployed Vite bundle was built after `VITE_API_BASE_URL` was set to the target Render API origin.
- The Render API `CORS_ORIGINS` value includes the exact deployed Vercel browser origin.
- `API_BASE_URL` matches the Render API origin used for OAuth redirects and browser API calls.
- `FRONTEND_BASE_URL` matches the Vercel origin users return to after OAuth.
- `GET /health` succeeds, and `GET /ready` is ready before browser schedule generation is tested.

## Google OAuth setup

Register these authorized redirect URI patterns in Google Cloud for each deployed API environment:

```text
https://<preview-api-host>/auth/google/callback
https://<production-api-host>/auth/google/callback
```

The redirect URI must exactly match `API_BASE_URL` plus `/auth/google/callback`. The client secret stays only in Render; Vercel must never receive Google secrets.

## Release checklist

### Frontend readiness

- [ ] Vercel preview has `VITE_API_BASE_URL` pointing to the preview Render API.
- [ ] Vercel production has `VITE_API_BASE_URL` pointing to the production Render API.
- [ ] `npm run build` passes in `frontend/`.
- [ ] Anonymous paste, preview, edit, generate, and ranked explanation flow works against the deployed API.

### API readiness

- [ ] Render preview and production services use distinct `APP_ENV`, `DATABASE_URL`, and OAuth values.
- [ ] `GET /health` returns HTTP 200 for each API environment.
- [ ] `GET /ready` returns HTTP 200 only when the database is reachable and migrations are current, and its payload contains no database URL, host, password, OAuth secret, session secret, token, or cookie value.
- [ ] `DATABASE_URL`, `MIGRATION_DATABASE_URL`, `SECRET_KEY`, and Google secrets are stored as Render secrets and are not printed in logs.
- [ ] Google OAuth start, callback, save, and saved-schedule list flows work with HTTP-only cookies.

### Environment and scope guardrails

- [ ] Local, preview, and production URLs are distinct and documented above.
- [ ] Preview uses a preview Neon database or branch, not production data.
- [ ] Production uses HTTPS origins for `API_BASE_URL`, `FRONTEND_BASE_URL`, and `CORS_ORIGINS`.
- [ ] OCR, FAU portal automation, scraping, browser automation, and custom deployment automation are not required for release.

## Rollback

Frontend rollback is a Vercel redeploy of the previous frontend build. API rollback is a Render redeploy of the previous service revision plus database migration rollback only if the migration has a tested downgrade path and no production data would be lost.
