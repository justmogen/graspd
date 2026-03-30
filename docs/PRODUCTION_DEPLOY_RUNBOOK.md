# Production Deploy Runbook (Lean)

Use this checklist for every deploy.

## 1) Environment Variables

Backend required:
- `NODE_ENV=production`
- `PORT=8080`
- `DATABASE_URL=<postgres connection string>`
- `SUPABASE_URL=<supabase project url>`
- `SUPABASE_SERVICE_ROLE_KEY=<service role key>`
- `FRONTEND_URL=<comma-separated allowed origins>`

Backend observability and controls:
- `LOG_LEVEL=info`
- `RATE_LIMIT_WINDOW_MS=60000`
- `RATE_LIMIT_MAX=120`
- `REQUEST_TIMEOUT_MS=30000`
- `SENTRY_DSN=<dsn>`
- `SENTRY_RELEASE=<git sha or version>`
- `SENTRY_TRACES_SAMPLE_RATE=0.1`

Model/provider keys (only if feature is enabled):
- `GROQ_API_KEY`
- `COHERE_API_KEY`
- `LLAMAPARSE_API_KEY`
- `ELEVENLABS_API_KEY`

## 2) Pre-Deploy Commands

From repo root:
- `pnpm --filter graspd typecheck`
- `pnpm --filter graspd lint`
- `pnpm --filter frontend typecheck`
- `pnpm --filter frontend lint`

If migrations are pending:
- `pnpm --filter graspd db:generate`
- `pnpm --filter graspd db:migrate`

## 3) Deploy Verification

Health and headers:
- `GET /api/health` returns 200.
- API responses include `X-Request-Id`.

Error pipeline:
- Trigger a known 400 validation case and confirm response shape includes:
  - `error`
  - `code`
  - `requestId`

Observability:
- Confirm logs are visible in your log sink.
- Confirm a test exception appears in Sentry.

## 4) Alerts (Minimum)

Configure alerts for:
- Uptime check failure (`/api/health`)
- 5xx error spike
- P95 latency spike
- Sentry new issue on production

## 5) Incident First Response

If 5xx spikes:
1. Check Sentry for top error by count.
2. Correlate with `requestId` in logs.
3. Roll back latest release if blast radius is growing.

If latency spikes:
1. Check upstream provider/API failures in logs.
2. Check DB pool/connectivity errors.
3. Temporarily reduce traffic via rate limits if needed.

## 6) Definition of Done

Deploy is production-ready only when:
- Checks in sections 1-4 are complete.
- No unresolved critical Sentry issues after smoke tests.
- On-call owner acknowledges alert routing is active.
