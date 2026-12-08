# Testing Guide — MarketPulse AI

## Backend Integration & Security Tests (Jest + Supertest)

Location: `apps/api/tests/api.integration.test.ts`

Covers all 15 Phase 1 test scenarios:
1. User registration & duplicate rejection
2. User login
3. Invalid credentials rejection (`401`)
4. Logout and session invalidation
5. Workspace creation + audit log verification
6. Workspace access control
7. Business creation
8. Business update
9. Safe business deletion (`409` when products exist, `200` after products removed)
10. Product creation with `Decimal(14, 2)` precision
11. Product update
12. Product deletion
13. Invalid business association (`404` / `403`)
14. Cross-workspace access denial (`403`)
15. Unauthorized API access (`401`)

### Run API Tests
Requires a running PostgreSQL database configured in `apps/api/.env` with migrations applied:
```bash
npm run test:api
```

## End-to-End & Responsive Tests (Playwright)

Location: `apps/web/tests/e2e.spec.ts`, `apps/web/tests/phase2.e2e.spec.ts`  
Config: `apps/web/playwright.config.ts` (Desktop `1280x800` and Mobile `Pixel 5`)

## Phase 2 Unit & Integration Tests

- `apps/api/tests/simulation-engine.test.ts` — Financial formula accuracy (clicks, leads, customers, revenue, gross profit, contribution, CAC, ROAS, ROI), `FIXED_TRAFFIC` SEO model, zero-budget/zero-customer safety, negative/over-budget validation, scenarios, and optimization.
- `apps/api/tests/phase2.integration.test.ts` — Public simulator APIs, validation errors, shareToken retrieval, workspace authorization & public-share isolation, and 5 demo profile consistency checks.

## Phase 3 Unit, Integration & E2E Tests

- `apps/api/tests/campaign-metrics.test.ts` — Budget utilization, CTR, CPC, CPM, CPL, CAC, conversion rate, ROAS, gross profit, ROI, missing product cost handling, zero division, and lifecycle status transitions.
- `apps/api/tests/phase3.integration.test.ts` — Campaign CRUD, lifecycle enforcement, daily performance tracking, duplicate prevention, CSV import/export, comparison, and cross-workspace isolation.
- `apps/web/tests/phase3.e2e.spec.ts` — End-to-end campaign creation, activation, performance logging, and comparison across desktop and mobile viewports.

## Phase 4 Unit, Integration & E2E Tests

- `apps/api/tests/analytics-core.test.ts` — Aggregate ratio calculations, missing cost profitability gating, funnel conversion/drop-offs, growth %, and date preset/custom range validation.
- `apps/api/tests/phase4.integration.test.ts` — Analytics authorization, cross-workspace isolation, date/channel/business filtering, profitability, funnel, trends, CSV exports, and demo analytics isolation.
- `apps/web/tests/phase4.e2e.spec.ts` — End-to-end verification of all 7 `/analytics/*` pages and mobile/desktop responsiveness.

## Phase 5 Unit, Integration & E2E Tests

- `apps/api/tests/experiment-statistics.test.ts` — Two-proportion z-test, confidence intervals, p-value, `INSUFFICIENT_DATA`, `TEST_NOT_APPLICABLE`, sample-size calculator, and lifecycle transitions.
- `apps/api/tests/phase5.integration.test.ts` — Experiment CRUD, variant management, amendment logging, duplicate observation prevention, statistical/sample-size endpoints, decisions, comparison, workspace isolation, and demo experiment isolation.
- `apps/web/tests/phase5.e2e.spec.ts` — Experiment creation, sample-size calculation, observation logging, results dashboard, decision recording, and comparison across desktop and mobile viewports.

## Phase 6 Unit, Integration & E2E Tests

- `apps/api/tests/ai-unit.test.ts` — Prompt-injection sanitization, missing API key handling, and mocked `fetch` tests for rate limits (`429`), malformed JSON (`502`), and timeouts (`504`).
- `apps/api/tests/phase6.integration.test.ts` — AI-disabled mode, mocked provider chat/diagnosis/recommendations/review/reports/usage, cross-workspace isolation, oversized prompt rejection, and malformed output safety.
- `apps/web/tests/phase6.e2e.spec.ts` — Verification of all 5 `/ai-analyst/*` pages and honest AI-disabled banner across desktop and mobile viewports.

### Run E2E Tests
Requires both `apps/api` (`:4000`) and `apps/web` (`:3000`) built (`npm run build`):
```bash
npm run test:e2e
```
