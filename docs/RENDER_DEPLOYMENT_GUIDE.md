# Render Deployment Guide — Backend (`backend/`)

**Target Platform:** Render Web Service (Node.js + Express + Prisma)  
**Source Directory:** `backend/`

---

## 1. Render Web Service Settings (Dashboard)

1. **New -> Web Service** -> connect your Git repository.
2. **Name:** `marketpulse-api`
3. **Root Directory:** `backend`
4. **Runtime:** `Node`
5. **Build Command:** `npm install && npm run build`  
   *(Runs `prisma generate && tsc`, generating `@prisma/client` and compiling `src/` to `dist/`.)*
6. **Start Command:** `npm run start`  
   *(Runs `node dist/server.js`, binding to `process.env.PORT`.)*
7. **Health Check Path:** `/api/health`  
   *(Returns `200 {"status":"ok","database":"connected"}` when PostgreSQL is reachable, or `503` if degraded.)*

---

## 2. Proxy, CORS & Graceful Shutdown Configuration
- **`trust proxy`:** `backend/src/app.ts` sets `app.set('trust proxy', 1)` so `express-rate-limit` reads client IPs accurately behind Render's TLS reverse proxy.
- **CORS Allowlist:** Set `CORS_ORIGIN` to your exact Vercel production URL (and optional comma-separated preview URLs, e.g. `https://marketpulse.vercel.app`).
- **Graceful Shutdown:** `backend/src/server.ts` handles `SIGINT` and `SIGTERM`, closes HTTP connections with a 10-second force-exit fallback, and runs `prisma.$disconnect()`.

---

## 3. Multi-Instance Scaling Limitations
- `express-rate-limit` (`SEC-01`) and logout `jti` revocation (`SEC-06`) currently use single-instance in-memory stores.
- Run **1 instance** on Render until a shared Redis store is configured for rate limiting and `jti` revocation. (AI daily quota `SEC-04` and password-change `tokenVersion` revocation `SEC-06` are already PostgreSQL-backed.)
