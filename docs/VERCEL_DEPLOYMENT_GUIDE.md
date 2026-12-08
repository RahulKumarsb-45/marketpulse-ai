# Vercel Deployment Guide — Frontend (`frontend/`)

**Target Platform:** Vercel (Next.js 15 App Router)  
**Source Directory:** `frontend/`

---

## 1. Vercel Project Settings (Dashboard)

1. **Import Git Repository** in Vercel.
2. **Framework Preset:** `Next.js`
3. **Root Directory:** `frontend` (click **Edit** and select `frontend`).
4. **Build & Development Settings (from `frontend/package.json`):**
   - **Install Command:** `npm install` (or `npm ci` at root if using workspaces; when Root Directory is `frontend`, Vercel runs `npm install` inside `frontend`).
   - **Build Command:** `npm run build` (`next build`)
   - **Output Directory:** `.next` (Next.js default — leave override unchecked)
   - **Node.js Version:** `20.x` or `22.x`

---

## 2. Environment Variables (Vercel Project Settings -> Environment Variables)

| Variable | Scope | Value / Format | Secret? |
| --- | --- | --- | --- |
| `API_URL` | Production, Preview | `https://<your-render-backend>.onrender.com` (no trailing slash required; `next.config.ts` strips trailing slashes) | No (server-side rewrite target) |
| `NEXT_PUBLIC_APP_NAME` | Production, Preview | `MarketPulse AI` | No |

> **Security Note:** Never add `DATABASE_URL`, `SESSION_SECRET`, or `GEMINI_API_KEY` to Vercel. They belong exclusively in Render (`backend/`).

---

## 3. Cookie & Proxy Architecture

`frontend/next.config.ts` rewrites `/api/:path*` to `${API_URL}/api/:path*`:
- The browser sends requests to `https://<your-vercel-domain>/api/*` (same-origin).
- Vercel's Next.js server proxies `/api/*` to Render.
- `mp_session` (`httpOnly: true`, `sameSite: 'lax'`, `secure: true` in production) works cleanly across all modern browsers without third-party cookie restrictions.
