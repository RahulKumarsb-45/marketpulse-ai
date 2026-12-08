# MarketPulse AI — Production Hardening & Scalability Report

**Date:** 2026-12-08  
**Scope:** Startup validation, graceful shutdown, error handling, multi-instance scalability, and operational readiness (`backend/src/`).

---

## 1. Hardening Fixes Implemented

### `OPS-01`: Startup `DATABASE_URL` & `SESSION_SECRET` Validation
- **Original issue:** `backend/src/config/env.ts:17` defaulted `databaseUrl` to `''` without failing fast at startup.
- **Current status:** **RESOLVED**
- **Files changed:** `backend/src/config/env.ts`
- **Fix implemented:** Added explicit startup check throwing `DATABASE_URL must be set to a valid PostgreSQL connection string.` when empty, alongside the existing `SESSION_SECRET` (>= 32 chars) check.
- **Tests executed:** `OPS-01` in `backend/tests/performance-hardening.test.ts` — **PASS**.

### `OPS-02`: Graceful Server Shutdown With Force-Exit Timeout
- **Original issue:** `backend/src/server.ts` called `server.close(...)` without a timeout or `unhandledRejection` handler, risking hung container shutdowns under keep-alive connections.
- **Current status:** **RESOLVED**
- **Files changed:** `backend/src/server.ts`
- **Fix implemented:** Added idempotent `shuttingDown` guard, a `10s` `unref()` force-exit timer, safe `prisma.$disconnect()` error handling, and `unhandledRejection` logging.
- **Remaining limitations:** Uses standard `console.log`/`console.error` rather than a structured JSON logger (e.g., Pino).

---

## 2. Multi-Instance Scalability Review

| Subsystem | Current Mechanism | Multi-Instance Safe? | Recommended Strategy for Horizontal Scaling |
| --- | --- | --- | --- |
| **AI Daily Quota (`SEC-04`)** | PostgreSQL `pg_advisory_xact_lock` + `AIUsageRecord` (`PENDING`/`SUCCESS`/`FAILED`) | **YES** | Already DB-backed and concurrency-safe across multiple API instances. |
| **Password-Change Session Revocation (`SEC-06`)** | PostgreSQL `User.tokenVersion` | **YES** | Already DB-backed across all instances. |
| **Logout `jti` Revocation (`SEC-06`)** | In-memory `Map<string, number>` | **NO (single-instance)** | Replace with a shared Redis `SET EX` key when running >1 API replica. |
| **Auth & Simulator Rate Limiting (`SEC-01`)** | `express-rate-limit` default `MemoryStore` | **NO (single-instance)** | Configure `rate-limit-redis` when running >1 API replica behind a load balancer. |
| **Database Connection Pooling** | Default Prisma PostgreSQL pool | **PARTIAL** | Set explicit `connection_limit` in `DATABASE_URL` (or PgBouncer) sized to replica count. |
