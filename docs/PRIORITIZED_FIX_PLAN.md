# MarketPulse AI — Prioritized Fix Plan

**Audit Date:** 2026-12-08  
**Summary:** 0 Critical | 3 High | 7 Medium | 11 Low findings.

---

## 1. High-Priority Issues (Block Production Deployment)

1. **`SEC-01` — Add Rate Limiting to Auth & Public Endpoints**
   - **Location:** `apps/api/src/app.ts:42,48-53`, `apps/api/src/routes/auth.routes.ts`, `apps/api/src/routes/simulator.routes.ts`
   - **Fix:** Install `express-rate-limit` and apply strict limits to `/api/auth/login` and `/api/auth/register`, plus moderate limits to `/api/simulations` and `/api/simulations/preview`.

2. **`SEC-02` — Neutralize CSV Formula Injection in Exports**
   - **Location:** `apps/api/src/services/campaign-csv.service.ts:71-77`, `apps/api/src/services/analytics-export.service.ts:19-25`
   - **Fix:** Update `escapeCsvCell` to prefix values matching `/^[=+\-@\t\r]/` with `'` before CSV quoting.

3. **`MATH-01` — Guard `successes > trials` Before Computing Two-Proportion SE/CI**
   - **Location:** `apps/api/src/services/experiment-statistics.ts:313-352`
   - **Fix:** Check `c.successes > c.trials || t.successes > t.trials` before computing `p1`, `p2`, and `seDiff`, returning `TEST_NOT_APPLICABLE` instead of `"NaN"`.

---

## 2. Medium-Priority Issues (Fix Before General Availability)

4. **`SEC-03` — Enforce Per-User Ownership on AI Conversations** (`ai-analyst.service.ts:445-478,500-511`)
5. **`SEC-04` — Reserve AI Quota Atomically to Eliminate TOCTOU Race** (`ai-analyst.service.ts:47-55`)
6. **`SEC-05` — Validate All Query Params with Zod & Handle `PrismaClientValidationError` as 400** (`errorHandler.ts:37-65`, `campaign.routes.ts:39-57`, `analytics.routes.ts:28-46`, `ai-context.service.ts:128-130`)
7. **`PERF-01` — Deduplicate Analytics Queries in `buildSanitizedAnalyticsContext` & `compareWorkspaceExperiments`** (`ai-context.service.ts:142-157`, `experiment.service.ts:920-927`)
8. **`PERF-02` — Add Pagination / `take` Caps to Unbounded `findMany` Queries** (`experiment.service.ts`, `business.service.ts`, `product.service.ts`, `campaign.service.ts`, `analytics-filters.ts`, `ai-analyst.service.ts`)
9. **`MATH-02` — Reject Invalid Sample Size Inputs (`p1 * (1 + MDE) >= 1`) Instead of Returning `Infinity`/`null`** (`experiment-statistics.ts:417-430`)
10. **`MATH-03` & `MATH-04` — Use Unrounded Decimals for Ratio Lift & Align `computeExperimentSampleSize` Denominator with `primaryMetric`** (`experiment-statistics.ts:242-256`, `experiment.service.ts:844-847`)

---

## 3. Low-Priority Issues (Post-Launch / Polish)

- **`UX-01`:** Fix skipped heading level (`h1 -> h3`) in `CardTitle` / section headings across all 12 routes.
- **`UX-02` & `UX-03`:** Add accessible labels to `/campaigns` search input and `/ai-analyst/reports` icon-only button.
- **`SEC-06`:** Add token revocation / `passwordChangedAt` check + explicit `algorithms: ['HS256']` in `jwt.verify`.
- **`SEC-07`:** Pass `GEMINI_API_KEY` via `x-goog-api-key` header instead of `?key=` URL query param.
- **`SEC-08`:** Triage and update packages flagged by `npm audit` (6 high, 20 moderate).
- **`AI-01`:** Include per-variant metrics and all comparisons in `ai-context.service.ts`.
- **`MATH-05` & `MATH-06`:** Allow `0`-budget `FIXED_TRAFFIC` SEO traffic, check unit margin in optimizer, guard multi-currency aggregation and negative funnel drop-offs.
- **`OPS-01` & `OPS-02`:** Validate `DATABASE_URL` at startup (`env.ts:17`), add graceful shutdown timeout (`server.ts:11-16`), and move audit/usage logs inside mutations where atomic consistency is required.
