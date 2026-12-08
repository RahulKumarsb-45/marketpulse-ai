# Production Environment Variables Checklist

Never commit `.env` files or paste secrets into documentation.

---

## 1. Backend Variables (Render -> Environment)

| Variable | Required | Example / Format | Notes |
| --- | --- | --- | --- |
| `NODE_ENV` | **Yes** | `production` | Enables `secure: true` on `mp_session` cookies |
| `PORT` | Managed by Render | `10000` (Render auto-injects) | `backend/src/config/env.ts` reads `process.env.PORT` |
| `DATABASE_URL` | **Yes** | `postgresql://user:pass@host:5432/db?sslmode=require&connection_limit=10` | Validated non-empty at startup (`env.ts`) |
| `SESSION_SECRET` | **Yes** | 64-char random hex/base64 string | Must be `>= 32` characters (`env.ts`) |
| `CORS_ORIGIN` | **Yes** | `https://<your-app>.vercel.app` | Supports comma-separated origins; no trailing slash required |
| `AI_ENABLED` | Optional | `true` (or `false`) | App remains 100% functional if `false` |
| `AI_PROVIDER` | Optional | `gemini` | Server-side AI provider identifier |
| `AI_MODEL` | Optional | `gemini-3-flash-preview` | Verified live model on `v1beta/generateContent` |
| `GEMINI_API_KEY` | Optional | `<server-side-api-key>` | Sent via `x-goog-api-key` header; never exposed to frontend |
| `AI_DAILY_REQUEST_LIMIT` | Optional | `50` | Enforced atomically per workspace/day via PostgreSQL |
| `AI_TIMEOUT_MS` | Optional | `30000` | Request timeout in milliseconds |

---

## 2. Frontend Variables (Vercel -> Environment Variables)

| Variable | Required | Example / Format | Notes |
| --- | --- | --- | --- |
| `API_URL` | **Yes** | `https://<your-api>.onrender.com` | Server-side Next.js rewrite destination |
| `NEXT_PUBLIC_APP_NAME` | Optional | `MarketPulse AI` | Public UI brand name |
