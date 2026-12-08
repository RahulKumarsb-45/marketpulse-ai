# MarketPulse AI — Performance Remediation Report

**Date:** 2026-12-08  
**Scope:** Database queries, AI context assembly, Experiment comparisons, and unbounded list queries (`backend/src/services/`).

---

## 1. Summary of Optimizations

### `PERF-01a`: Eliminate Redundant `campaign.findMany` & Membership Calls in `buildSanitizedAnalyticsContext`
- **Original issue:** `buildSanitizedAnalyticsContext` called `getAnalyticsOverview`, `getChannelAnalytics`, `getFunnelAnalytics`, `getProfitabilityAnalytics` (unused), and `getCampaignIntelligenceAnalytics` in parallel, executing **10 `campaign.findMany` queries**, **5 `assertWorkspaceMembership` queries**, and up to **5 separate `getExperimentDetailAndResults` queries**.
- **Current status:** **RESOLVED**
- **Root cause:** Each analytics service independently invoked `fetchFilteredWorkspaceCampaigns`, and experiments were fetched one-by-one.
- **Files changed:**
  - `backend/src/services/analytics-overview.service.ts` (`computeAnalyticsOverview`)
  - `backend/src/services/analytics-channel.service.ts` (`computeChannelAnalytics`)
  - `backend/src/services/analytics-funnel.service.ts` (`computeFunnelAnalytics`)
  - `backend/src/services/analytics-campaign.service.ts` (`computeCampaignIntelligenceAnalytics`)
  - `backend/src/services/ai-context.service.ts`
- **Fix implemented:** Extracted pure `compute*` functions from the 4 used analytics services, called `fetchFilteredWorkspaceCampaigns` **once**, removed the unused `getProfitabilityAnalytics` call, and replaced the 5 `getExperimentDetailAndResults` calls with 1 batched `getBatchedExperimentSummaries` call.
- **Before / After Measurements:**
  - `prisma.campaign.findMany` calls per `buildSanitizedAnalyticsContext`: **10 -> 2** (-80%).
  - `prisma.experiment.findMany` / `findUnique` calls per context build: **up to 6 -> 1** (`0` `findUnique` calls).
  - End-to-end context build latency measured in `performance-hardening.test.ts`: **83 ms** (well under `2,000 ms` threshold).

### `PERF-01b`: Batch Experiment Comparison Queries in `compareWorkspaceExperiments`
- **Original issue:** `compareWorkspaceExperiments` queried `experiment.findMany` for IDs and then ran `getExperimentDetailAndResults` in a `Promise.all` loop (N `assertWorkspaceMembership` + N `findUnique` + N activities/amendments/decisions).
- **Current status:** **RESOLVED**
- **Files changed:** `backend/src/services/experiment.service.ts` (`getBatchedExperimentSummaries`, `compareWorkspaceExperiments`).
- **Fix implemented:** Replaced the N-query loop with 1 batched `prisma.experiment.findMany` query including `variants` and `observations`.
- **Before / After Measurements:**
  - `prisma.experiment.findUnique` calls for 2-experiment comparison: **2 -> 0** (1 batched `findMany` in **10 ms**).

### `PERF-02`: Add Bounded `take` Limits to Unbounded List Queries
- **Original issue:** `listBusinesses`, `listProducts`, `listExperiments`, `listRecommendations`, `listReports`, and `listConversations` performed unbounded `findMany` queries.
- **Current status:** **RESOLVED**
- **Files changed:** `business.service.ts` (`take: 200`), `product.service.ts` (`take: 200`), `experiment.service.ts` (`take: 200`), `ai-analyst.service.ts` (`take: 200` on recommendations, `take: 100` on reports and conversations).
- **Tests executed:** `PERF-02` in `backend/tests/performance-hardening.test.ts` — **PASS** (`68 ms`).
- **Remaining limitations:** List endpoints return up to 100–200 most recent items without cursor-based pagination parameters; cursor pagination can be added when workspace volume exceeds 200 items per entity.
