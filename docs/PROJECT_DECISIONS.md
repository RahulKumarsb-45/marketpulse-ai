# Project Decisions — MarketPulse AI

## ADR-001: Monorepo Structure (`apps/web` + `apps/api`)
- **Decision:** Organize the repository using npm workspaces with `apps/web` (Next.js App Router frontend) and `apps/api` (Node.js + Express + TypeScript + Prisma backend).
- **Context:** Phase 1 requires Next.js App Router for the frontend and a dedicated Node.js + Express.js + TypeScript REST API for the backend, with clear separation of concerns.
- **Alternatives Considered:**
  1. Single Next.js app using Route Handlers only (rejected: prompt specifies Node.js + Express.js REST API).
  2. Two completely separate repositories (rejected: harder to coordinate types, tests, and single-workspace DX).
- **Reason for Selection:** Clean module boundaries, independent builds (`apps/api` and `apps/web`), shared developer ergonomics via root scripts.
- **Consequences:** Requires CORS configuration with credentials (`credentials: 'include'`) and two dev/prod processes (or Next.js API proxy rewrites so cookies are same-origin).

## ADR-002: Same-Origin Cookie Proxy via Next.js Rewrites
- **Decision:** Configure Next.js `rewrites` for `/api/:path*` to proxy to the Express API (`http://localhost:4000/api/:path*`) in addition to standard CORS on Express.
- **Context:** HttpOnly authentication cookies work most reliably across browsers and Playwright tests when frontend and `/api/*` share the same origin (`localhost:3000`), avoiding third-party cookie restrictions.
- **Alternatives Considered:** Cross-origin cookies (`localhost:3000` -> `localhost:4000`) with `SameSite=None`.
- **Reason for Selection:** Same-origin `SameSite=Lax` + `HttpOnly` cookies are more secure (CSRF-resistant) and work seamlessly in local development and production reverse proxies.
- **Consequences:** `apps/web` proxies `/api/*` to `API_URL` (default `http://localhost:4000`).

## ADR-003: PostgreSQL + Prisma ORM (No BaaS)
- **Decision:** Use PostgreSQL with Prisma ORM exclusively. No Supabase or Firebase.
- **Context:** Explicitly mandated by Phase 1 requirements.
- **Alternatives Considered:** None (strict requirement).
- **Reason for Selection:** Full control over relational schema, decimal precision (`Decimal(14, 2)`), migrations, and multi-tenant authorization.
- **Consequences:** Requires a running PostgreSQL instance and `DATABASE_URL`.

## ADR-004: Password Hashing & Session Management
- **Decision:** Use Node's built-in `crypto.scrypt` with per-user random salt (or `bcryptjs`) for password hashing, and HMAC-SHA256 signed `HttpOnly` session cookies (or `jsonwebtoken` in an `HttpOnly` cookie) verified on every protected request against the database `User` record.
- **Context:** Need secure, zero-secret-leakage authentication without `localStorage`.
- **Alternatives Considered:** Storing JWT in `localStorage` (rejected: vulnerable to XSS and explicitly forbidden).
- **Reason for Selection:** `HttpOnly`, `SameSite=Lax`, `Secure` (in production) cookies cannot be read by client JS, and verifying user existence on the server ensures deleted/disabled users are rejected.
- **Consequences:** Requires `SESSION_SECRET` environment variable.

## ADR-005: Monetary Precision
- **Decision:** Store all monetary amounts (`sellingPrice`, `basicCost`) as `Decimal(14, 2)` in PostgreSQL/Prisma and serialize/validate them cleanly as numeric strings or numbers with at most 2 decimal places via Zod.
- **Context:** Floating-point arithmetic causes rounding errors in financial SaaS applications.
- **Alternatives Considered:** Storing integers in minor units (cents/paise).
- **Reason for Selection:** `Decimal(14, 2)` is explicitly requested ("Monetary decimal fields") and works naturally across currencies with varying minor units when paired with `currency` ISO codes.
- **Consequences:** Backend converts/formats `Prisma.Decimal` cleanly in JSON responses.
