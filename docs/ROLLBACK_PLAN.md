# MarketPulse AI — Production Rollback Plan

## 1. Frontend Rollback (Vercel)
1. Open **Vercel Dashboard -> Project -> Deployments**.
2. Locate the last known healthy deployment.
3. Click **`...` -> Instant Rollback** (or **Promote to Production**).
4. Verify `https://<vercel-app>/login` and `/simulator` respond cleanly.

## 2. Backend Rollback (Render)
1. Open **Render Dashboard -> `marketpulse-api` -> Events / Deploys**.
2. Select the last known healthy commit/deploy and click **Rollback to this deploy** (or redeploy the previous Git tag/commit).
3. Verify `GET https://<render-api>/api/health` returns `200 {"status":"ok","database":"connected"}`.

## 3. Database Rollback (PostgreSQL)
- **Important:** Prisma migrations in `backend/prisma/migrations/` are additive. Do **not** run `prisma migrate reset` in production.
- **Additive schema changes (safe):** If only application code rolled back while additive columns/tables remain, the previous backend version typically continues working safely.
- **Destructive or incompatible schema failure:**
  1. Put the backend in maintenance mode (or scale to 0).
  2. Restore the pre-release `pg_dump` backup (`DATABASE_DEPLOYMENT_GUIDE.md` Section 3).
  3. Roll back Render and Vercel to the matching previous release commit.
  4. Re-run `PRODUCTION_SMOKE_TEST.md`.
