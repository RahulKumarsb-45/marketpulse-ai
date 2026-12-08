# MarketPulse AI — Business Logic & Mathematical Formula Audit

**Audit Date:** 2026-12-08  
**Scope:** `simulation-engine.ts`, `campaign-metrics.ts`, `analytics-core.service.ts`, `analytics-filters.ts`, `experiment-statistics.ts`, `experiment.service.ts`.

---

## 1. Calculation Bugs & Edge-Case Gaps

| ID | Severity | Formula / Module | Location |
| --- | --- | --- | --- |
| MATH-01 | **HIGH** | Two-proportion CI / SE returns `"NaN"` when `successes > trials` | `apps/api/src/services/experiment-statistics.ts:313-352` |
| MATH-02 | **MEDIUM** | `calculateRequiredSampleSize` yields `Infinity` (`null` in JSON) or silent MDE clamping when `p1 * (1 + mdeRel) >= 1` | `apps/api/src/services/experiment-statistics.ts:417-430` |
| MATH-03 | **MEDIUM** | Non-proportion experiment `absoluteDifference` & `relativeLiftPct` computed from pre-rounded `.toFixed(2)` strings | `apps/api/src/services/experiment-statistics.ts:242-256` |
| MATH-04 | **MEDIUM** | `computeExperimentSampleSize` sums `visitors` even when `primaryMetric` uses `impressions`, `clicks`, or `leads` | `apps/api/src/services/experiment.service.ts:844-847` |
| MATH-05 | **LOW** | `FIXED_TRAFFIC` simulator channel outputs `0` clicks when `allocatedBudget = 0`; `buildOptimizationSuggestion` ranks by ROAS without checking positive unit margin | `apps/api/src/services/simulation-engine.ts:225-227,331-335` |
| MATH-06 | **LOW** | Multi-currency campaigns summed without currency grouping/conversion; `computeFunnelMetrics` allows negative `dropOffCount`/`dropOffPct` if `nextStage > prevStage` | `apps/api/src/services/analytics-core.service.ts:94-102,188-240` |

### Detailed Breakdown of Key Issues
- **MATH-01 (`NaN` in CI/SE):** `seDiff = Math.sqrt((p1 * (1 - p1)) / c.trials + (p2 * (1 - p2)) / t.trials)` is evaluated before checking `if (!assumptionsMet)`. Because `experiment.validator.ts:136-143` does not enforce `conversions <= visitors`, `visitors=50, conversions=60` gives `p1=1.2`, `p1*(1-p1)=-0.24`, and `seDiff = NaN` (`"NaN"` in JSON). **Fix:** Guard `c.successes > c.trials || t.successes > t.trials` before `seDiff` and return `TEST_NOT_APPLICABLE`.
- **MATH-02 (`Infinity` in Sample Size):** `baselineRatePct=99.99, minimumDetectableEffectPct=10` clamps both `p1` and `p2` to `0.9999`, giving `(p2 - p1)^2 = 0` and `requiredPerVariant = Infinity` (JSON `null`). **Fix:** Reject `p1 * (1 + mdeRel) >= 1` with `400 Bad Request`.
- **MATH-03 (Pre-rounded Lift):** `CPL`, `CAC`, and `REVENUE_PER_VISITOR` are formatted with `.toFixed(2)` before computing `tVal - cVal` and `(tVal - cVal) / cVal * 100`. E.g. `100/3 = 33.33` vs `100.04/3 = 33.35` produces `0.0200` (`0.06%`) instead of `0.0133` (`0.04%`). **Fix:** Compute from unrounded `Prisma.Decimal` values.
- **MATH-04 (Sample Size Denominator Mismatch):** For `CTR` (`impressions`), `CLICK_TO_LEAD_RATE` (`clicks`), and `LEAD_TO_CUSTOMER_RATE` (`leads`), `computeExperimentSampleSize` sums `v.visitors` instead of the metric's trial denominator.

---

## 2. Verified Sound Formulas
- **Aggregate Ratios:** `aggregateCampaigns`, `calculateSingleRun`, and `computeCampaignMetrics` all compute CTR, CPC, CPM, CPL, CAC, Conversion Rate, ROAS, and Marketing ROI from aggregate numerators/denominators (no mean-of-ratios error).
- **Decimal Arithmetic:** Core monetary and ratio math uses `Prisma.Decimal`, rounding only on serialization.
- **Zero Denominators & Missing Cost:** All division operations guard `0` denominators (`null`), and missing `product.basicCost` returns `null` for `cogs`, `grossProfit`, `marketingContribution`, and `marketingRoiPct` instead of defaulting cost to `0`.
- **Statistical Core:** `normalCdf` (Abramowitz & Stegun 7.1.26), pooled two-proportion z-test, unpooled Wald CI, and `n >= 30` / `n*pPool >= 5` / `n*(1-pPool) >= 5` checks are accurate, and ratio metrics (`CPL`, `CAC`, `REVENUE_PER_VISITOR`, `ROAS`) correctly return `TEST_NOT_APPLICABLE`.
- **UTC Date Windows:** All presets (`today`, `yesterday`, `last_7_days`, `last_30_days`, `last_90_days`, `this_month`, `previous_month`, `this_quarter`, `this_year`, `custom`) use `Date.UTC` boundaries consistently.
