# Production Smoke Test Checklist

Run these non-destructive checks immediately after deploying Backend (Render) and Frontend (Vercel):

1. **Backend Health Check:**
   - `GET https://<render-api>/api/health` -> expects `200 {"status":"ok","database":"connected"}`.
2. **Frontend & Proxy Rewrite:**
   - Open `https://<vercel-app>/login` -> page loads with `200`, zero console/hydration errors.
   - Open `https://<vercel-app>/simulator` -> public simulator calculates scenarios without login.
   - Open `https://<vercel-app>/demo-businesses` -> loads all 5 fictional demo business profiles via `/api/demo-businesses`.
3. **Authentication & Cookie Persistence:**
   - Register a test account -> verify `mp_session` cookie is set with `HttpOnly`, `Secure`, `SameSite=Lax`.
   - Refresh page -> verify session persists (`GET /api/auth/me` returns `200`).
   - Logout -> verify session cookie is cleared and replaying old cookie fails with `401`.
4. **Core CRUD & Analytics:**
   - Create workspace, business, product, campaign, and log 1 performance entry.
   - Verify `/analytics/overview` renders metrics and `/api/analytics/export` downloads sanitized CSV.
5. **Experiment Lab:**
   - Create an A/B experiment, check `/experiments/[id]/results` and sample-size calculator.
6. **Optional Gemini AI Analyst:**
   - Open `/ai-analyst/overview` -> verify status badge (`AI Ready (gemini: gemini-3-flash-preview)` or honest `AI Disabled / Unconfigured` if `GEMINI_API_KEY` is omitted).
   - If enabled, send 1 chat prompt and verify grounded response + `GET /api/ai/usage` increments by 1.
   - Confirm no `GEMINI_API_KEY` or `DATABASE_URL` appears in browser DevTools network/bundle responses.
