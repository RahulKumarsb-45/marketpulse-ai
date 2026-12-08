# Phase 0: Project Audit — MarketPulse AI

**Audit Date:** 2026-12-08  
**Workspace:** `c:\Users\kumar\Desktop\Market Pulse AI`  
**Auditor Role:** Principal Software Architect / Full-Stack & Security Engineer  

---

## 1. Project Overview

MarketPulse AI is a planned B2B SaaS Marketing Intelligence, Investment Simulation, Experimentation, and Decision-Making Platform (`PLAN → SIMULATE → EXECUTE → MEASURE → EXPERIMENT → IMPROVE`).  
Phase 0 inspects the existing repository state before any implementation begins.

## 2. Existing Architecture

- **Repository State:** Empty greenfield workspace. No existing source code, configuration files, git history, or database schemas were found in `c:\Users\kumar\Desktop\Market Pulse AI`.
- **No Existing Legacy Stack:** There is no existing Next.js, Express, or Supabase code to migrate or preserve.

## 3. Existing Technology Stack (Environment Audit)

Verified on the host machine:
- **OS:** Windows
- **Node.js:** `v22.17.0`
- **npm:** `11.12.0` (Note: `npm.ps1` is blocked by Windows PowerShell execution policy; `npm.cmd` and `npx.cmd` execute cleanly)
- **Git:** `2.50.0.windows.2`
- **Docker:** `29.6.1` installed, daemon not running
- **PostgreSQL:** Active service listening on `localhost:5432` (`psql` CLI not in `PATH`, but TCP port 5432 is reachable)

## 4. Folder Structure

```text
c:\Users\kumar\Desktop\Market Pulse AI\
└── (empty directory at Phase 0 start)
```

## 5. Existing Functionality

None. No application code exists yet.

## 6. Working Modules

None.

## 7. Broken Modules

None (no code exists).

## 8. Database Status

- **PostgreSQL:** Listening on `localhost:5432`.
- **Prisma:** Not yet initialized.
- **Supabase / Firebase:** Not present. Zero BaaS dependencies exist.
- **Note:** Database credentials for local PostgreSQL are not yet configured in `.env`. During Phase 1 setup, we will configure `.env` (gitignored) and `.env.example` and verify Prisma connectivity and migrations. If PostgreSQL credentials are required and cannot be inferred from standard local defaults, we will prompt or document clearly.

## 9. Authentication Status

None implemented. Will be built from scratch in Phase 1 using secure password hashing (`bcryptjs` or `argon2`/`scrypt`) and `httpOnly`, `SameSite=Lax` signed/encrypted session cookies or server-backed session tokens verified on every request.

## 10. API Status

None implemented. Will be built as a dedicated Node.js + Express.js + TypeScript REST API service.

## 11. Security Audit

- **Baseline:** No secrets, `.env` files, or vulnerable dependencies exist yet.
- **Key Risks to Prevent in Phase 1:**
  - Cross-workspace IDOR (Insecure Direct Object Reference) — must enforce workspace membership on every API route.
  - Client-trusted `userId` or `workspaceId` — must derive actor identity strictly from verified server-side session.
  - Plaintext passwords or weak hashing — must use strong cryptographic hashing (`scrypt` via Node `crypto` or `bcryptjs`).
  - Floating-point currency errors — must use Prisma `Decimal` (`DECIMAL(14, 2)`) for all monetary fields.
  - Stack trace / internal error leakage — must use centralized error handling returning safe JSON error messages.

## 12. UI/UX Audit

None implemented. Will build a clean, restrained, accessible B2B SaaS interface in Next.js App Router + Tailwind CSS + reusable UI primitives (shadcn/ui-compatible design system).

## 13. Responsive Audit

None implemented. Phase 1 will target Desktop, Laptop, Tablet, and Mobile viewports with responsive navigation, adaptive forms, and overflow-safe tables.

## 14. Testing Status

- **Baseline:** No test runner or tests exist yet.
- **Phase 1 Plan:** Configure Jest (backend integration/unit tests) and Playwright (end-to-end & responsive verification).

## 15. Build Status

- **Baseline:** No `package.json` or build pipeline exists yet.

## 16. Technical Debt

None (greenfield). Avoiding premature Phase 2+ features, BaaS lock-in, and monolithic components will keep technical debt minimal.

## 17. Critical Risks

| Risk | Severity | Impact | Mitigation |
| --- | --- | --- | --- |
| Local PostgreSQL credentials unknown | High | Cannot run Prisma migrations without valid `DATABASE_URL` | Test connection early in Phase 1; use `docker` or ask user for local Postgres credentials if needed |
| PowerShell `npm.ps1` execution policy | Medium | `npm` fails in PowerShell | Use `npm.cmd` and `npx.cmd` in automated commands |
| Multi-tenant data leakage | Critical | User A accessing User B's workspace/business/product | Enforce server-side session + `WorkspaceMember` checks on every query and mutation |
| Scope creep into Phase 2+ | Medium | Violates Phase 1 boundaries | Strictly limit models to `User`, `Workspace`, `WorkspaceMember`, `Business`, `Product`, `AuditLog` |

## 18. Recommended Improvements

1. Initialize a clean monorepo / dual-package structure (`apps/web` for Next.js frontend and `apps/api` for Express backend, or root workspaces) with shared TypeScript strictness.
2. Set up PostgreSQL + Prisma with migrations and a non-destructive development seed script.
3. Implement centralized Zod validation, auth middleware, workspace authorization middleware, and audit logging.
4. Build reusable UI components and all 13 required Phase 1 screens.
5. Add comprehensive Jest API/security tests and Playwright E2E/responsive tests.

## 19. Phase 1 Implementation Plan

1. **Repository & Tooling Setup:** Initialize Git, root `package.json` (npm workspaces), `.gitignore`, `.env.example`, `docker-compose.yml` (optional Postgres helper), and TypeScript configs.
2. **Database Foundation (`apps/api/prisma`):** Define Prisma schema (`User`, `Workspace`, `WorkspaceMember`, `Business`, `Product`, `AuditLog`), run initial migration, create seed script.
3. **Backend Core (`apps/api`):** Express + TypeScript server, centralized error handler, Zod validation middleware, health endpoint, `scrypt`/`bcryptjs` password hashing, HTTP-only cookie session auth (`JWT` or DB-backed session), and audit log service.
4. **Backend Domain Modules:**
   - Auth (`/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`)
   - Workspaces (`/api/workspaces`, `/api/workspaces/:id`, active workspace switching)
   - Businesses (`/api/workspaces/:workspaceId/businesses`, `/api/businesses/:id`)
   - Products (`/api/businesses/:businessId/products`, `/api/products/:id`)
   - Account (`/api/account`)
5. **Frontend Foundation (`apps/web`):** Next.js App Router, Tailwind CSS, reusable UI component library (Button, Input, Select, Textarea, Card, Dialog, Table, Dropdown, Toast, Alert, Badge, Spinner, EmptyState, ErrorState, ConfirmDialog), API client with credentials, and auth/workspace context.
6. **Frontend Screens:** All 13 required screens with loading, empty, error, and validation states, responsive across desktop/tablet/mobile.
7. **Automated Testing:** Jest tests covering all 15 required test scenarios + security isolation; Playwright tests for E2E flows and responsive viewports.
8. **Verification & Documentation:** Run all tests, run production builds (`apps/api` and `apps/web`), and complete all required docs.
