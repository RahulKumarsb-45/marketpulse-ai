# MarketPulse AI — Security Audit (Phases 0–6)

**Audit Date:** 2026-12-08  
**Scope:** Authentication, Session Management, Authorization, Input/CSV Handling, AI Security, Dependency Vulnerabilities (`apps/api`, `apps/web`).

---

## 1. Security Findings

| ID | Severity | Finding | Location |
| --- | --- | --- | --- |
| SEC-01 | **HIGH** | Missing rate limiting on authentication and public simulator endpoints | `apps/api/src/app.ts:42,48-53`, `apps/api/src/routes/auth.routes.ts:23-43`, `apps/api/src/routes/simulator.routes.ts:37-85` |
| SEC-02 | **HIGH** | CSV formula injection in campaign and analytics exports | `apps/api/src/services/campaign-csv.service.ts:71-77`, `apps/api/src/services/analytics-export.service.ts:19-25` |
| SEC-03 | **MEDIUM** | Broken Object-Level Authorization (IDOR) on per-user AI conversations within a shared workspace | `apps/api/src/services/ai-analyst.service.ts:416-422,445-478,500-511` |
| SEC-04 | **MEDIUM** | TOCTOU race condition in workspace daily AI request limit | `apps/api/src/services/ai-analyst.service.ts:47-55,152-176,208-256,343-385,491-589` |
| SEC-05 | **MEDIUM** | Unvalidated query params / `PrismaClientValidationError` & generic `Error` leaking `500` | `apps/api/src/middleware/errorHandler.ts:37-65`, `apps/api/src/routes/campaign.routes.ts:39-57`, `apps/api/src/routes/analytics.routes.ts:28-46`, `apps/api/src/services/ai-context.service.ts:128-130` |
| SEC-06 | **LOW** | Stateless 7-day JWTs lack revocation on logout/password change and explicit `algorithms` pin | `apps/api/src/middleware/auth.ts:13-15,49`, `apps/api/src/routes/auth.routes.ts:45-48`, `apps/api/src/services/auth.service.ts:110-128` |
| SEC-07 | **LOW** | `GEMINI_API_KEY` transmitted in URL query string (`?key=`) rather than `x-goog-api-key` header | `apps/api/src/services/ai-provider.ts:91-93` |
| SEC-08 | **LOW** | `npm audit` reports 26 dependency vulnerabilities (0 critical, 6 high, 20 moderate) | `package-lock.json` |

---

## 2. Finding Details

### SEC-01 (HIGH): Missing Rate Limiting on Auth & Public Endpoints
- **Evidence:** `apps/api/package.json` includes no rate-limiting package, and `POST /api/auth/login`, `POST /api/auth/register`, `POST /api/simulations`, and `POST /api/simulations/preview` have no throttling.
- **Impact:** Enables brute-force credential stuffing against login and unauthenticated DB/compute exhaustion on public simulation creation.
- **Recommended Fix:** Mount `express-rate-limit` on `/api/auth/*` (strict window, e.g., 10–20 req/15m) and `/api/simulations/*` (moderate window).

### SEC-02 (HIGH): CSV Formula Injection in Exports
- **Evidence:** Both `escapeCsvCell` helpers (`campaign-csv.service.ts:71-77`, `analytics-export.service.ts:19-25`) quote `,`, `"`, and `\n` but do not neutralize leading `=`, `+`, `-`, `@`, `\t`, or `\r` characters on user-controlled `campaign.name` or `business.name` fields.
- **Impact:** Spreadsheet software may execute formulas when an exported CSV is opened.
- **Recommended Fix:** Prefix any cell matching `/^[=+\-@\t\r]/` with a single quote (`'`) before quoting.

### SEC-03 (MEDIUM): Per-User AI Conversation IDOR Within Shared Workspace
- **Evidence:** `listConversations` (`ai-analyst.service.ts:416-422`) filters by `{ workspaceId, userId }`, but `getConversation`, `renameConversation`, `deleteConversation`, and `sendChatMessage` only call `assertWorkspaceMembership(userId, conv.workspaceId)` without verifying `conv.userId === userId`.
- **Impact:** Another member of the same workspace who obtains a `conversationId` can read, rename, delete, or append to that user's private conversation.
- **Recommended Fix:** Enforce `if (existing.userId !== userId) throw new ForbiddenError(...)` (or document conversations as workspace-shared and list them for all members).

### SEC-04 (MEDIUM): TOCTOU Race in AI Daily Request Limit
- **Evidence:** `enforceWorkspaceRateLimit` counts `SUCCESS` records before `provider.generateStructured(...)` executes, and `logUsage` inserts the `SUCCESS` record after completion.
- **Impact:** Parallel bursts can exceed `AI_DAILY_REQUEST_LIMIT`.
- **Recommended Fix:** Reserve a `PENDING` usage row inside a transaction before calling Gemini, then update it to `SUCCESS` or `FAILED`.

### SEC-05 (MEDIUM): Unhandled `PrismaClientValidationError` / Generic `Error`
- **Evidence:** `errorHandler.ts` handles `AppError`, `ZodError`, and `PrismaClientKnownRequestError`, but not `PrismaClientValidationError`. Raw query parameters in `campaign.routes.ts` and `analytics.routes.ts` are passed to Prisma without Zod validation, and `ai-context.service.ts:129` throws `new Error(...)` instead of `BadRequestError`.
- **Recommended Fix:** Validate all query parameters with Zod and map `PrismaClientValidationError` to `400 Bad Request`.

---

## 3. Confirmed-Good Security Controls
- **Session Cookies:** `httpOnly: true`, `sameSite: 'lax'`, `secure: env.isProd`, `path: '/'`, 7-day `maxAge` (`apps/api/src/middleware/auth.ts:17-25`).
- **Password & Secret Hygiene:** `bcryptjs` with `BCRYPT_ROUNDS = 12` (`auth.service.ts:5`); `SESSION_SECRET` enforces >=32 characters (`config/env.ts:10-12`); `GEMINI_API_KEY` stays strictly server-side with zero `NEXT_PUBLIC_` secret exposure and zero `dangerouslySetInnerHTML` in `apps/web/src`.
- **SQL Injection:** Zero `$queryRawUnsafe` / `$executeRawUnsafe` calls; only `prisma.$queryRaw\`SELECT 1\`` in `/api/health`.
- **HTTP Hardening:** `helmet()`, credentialed `cors({ origin: env.corsOrigin, credentials: true })`, `express.json({ limit: '1mb' })`, and sanitized production error responses (`errorHandler.ts:67-77`).
- **Prompt-Injection Defense & Isolation:** `sanitizeUntrustedText` strips injection patterns and control characters; live test confirmed Gemini ignored an injection embedded in a campaign name and never leaked secrets; cross-workspace AI requests returned `403`.
