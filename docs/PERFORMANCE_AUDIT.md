# MarketPulse AI — Performance Audit

**Audit Date:** 2026-12-08  
**Environment:** Local production builds (`node dist/server.js` + `next start`) against local PostgreSQL 19.

---

## 1. Measured Response & Page Load Times

### API Endpoints (Measured from Browser Context)
| Endpoint | HTTP Status | Latency (ms) |
| --- | --- | --- |
| `GET /api/health` | `200` | `15 ms` |
| `GET /api/demo-businesses` | `200` | `17 ms` |
| `GET /api/demo-experiments` | `200` | `15 ms` |
| `GET /api/workspaces` | `200` | `12 ms` |

### Next.js Production Page Load (`1366x768`, Warm Local)
| Route | Wall Load | TTFB | DOMContentLoaded | Load Event | First Load JS |
| --- | --- | --- | --- | --- | --- |
| `/simulator` | `623 ms` | `4 ms` | `26 ms` | `46 ms` | `132 kB` |
| `/demo-businesses` | `653 ms` | `4 ms` | `23 ms` | `24 ms` | `122 kB` |
| `/businesses` | `627 ms` | `7 ms` | `26 ms` | `27 ms` | `125 kB` |
| `/campaigns` | `655 ms` | `6 ms` | `19 ms` | `20 ms` | `127 kB` |
| `/analytics/overview` | `747 ms` | `4 ms` | `19 ms` | `19 ms` | `130 kB` |
| `/experiments` | `640 ms` | `4 ms` | `20 ms` | `21 ms` | `127 kB` |
| `/ai-analyst/overview` | `745 ms` | `5 ms` | `24 ms` | `25 ms` | `128 kB` |
| `/ai-analyst/chat` | `631 ms` | `3 ms` | `17 ms` | `18 ms` | `128 kB` |
| `/ai-analyst/recommendations` | `687 ms` | `5 ms` | `22 ms` | `23 ms` | `127 kB` |
| `/ai-analyst/reports` | `652 ms` | `5 ms` | `18 ms` | `19 ms` | `128 kB` |
| `/ai-analyst/history` | `635 ms` | `5 ms` | `20 ms` | `20 ms` | `126 kB` |
| `/settings` | `607 ms` | `4 ms` | `24 ms` | `24 ms` | `139 kB` |

Shared First Load JS across all routes: `103 kB` (max route First Load JS: `143 kB` on `/campaigns/new` and `/campaigns/[campaignId]/edit`).

### Live Gemini AI Latency (Measured)
- `POST /api/ai/chat` (`gemini-3-flash-preview`): `5,815 ms`
- `POST /api/ai/diagnose` (`gemini-3-flash-preview`): `14,989 ms`

---

## 2. Identified Performance Bottlenecks

| ID | Severity | Issue | Location | Impact & Fix |
| --- | --- | --- | --- | --- |
| PERF-01 | **MEDIUM** | Redundant analytics & experiment queries in `buildSanitizedAnalyticsContext` (10 `campaign.findMany` + 5 membership checks for identical workspace data) and `compareWorkspaceExperiments` | `apps/api/src/services/ai-context.service.ts:142-157`, `apps/api/src/services/analytics-filters.ts:147-205`, `apps/api/src/services/experiment.service.ts:920-927` | Increases DB round-trips per AI/comparison request. Fetch filtered campaigns once and compute overview/channel/funnel/profitability/campaign summaries from the shared dataset. |
| PERF-02 | **MEDIUM** | Unbounded `findMany` queries without pagination/`take` limits | `experiment.service.ts:212-220,735`, `business.service.ts:10-16`, `product.service.ts:29-32`, `campaign.service.ts:235,467-470`, `analytics-filters.ts:175-197`, `ai-analyst.service.ts:277-287,403-406,418-421` | Risk of high memory use and slow serialization as workspaces grow. Add default `take` caps and cursor/page pagination. |
