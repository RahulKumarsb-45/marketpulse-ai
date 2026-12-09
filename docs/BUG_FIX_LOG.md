# MarketPulse AI — QA Bug Fix Log

## Overview
Issues discovered during the complete product, mathematical, public-access, and dashboard QA cycles, along with root causes, fixes, and regression tests.

---

### BUG-01 (P1): Budget Allocation Assistant Recommended Worse Contribution & Reduced Higher-ROAS Channel
- **Module**: `backend/src/services/simulation-engine.ts` (`buildOptimizationSuggestion`)
- **Symptom**: For Selling Price ₹2,499, Cost ₹1,450, Budget ₹60,000, Instagram Ads (₹30,000, ROAS 2.08x) and Facebook Ads (₹15,000, ROAS 2.02x), the assistant suggested shifting ₹7,244.47 *away* from Instagram to Facebook, worsening Marketing Contribution from `-₹6,029.65` to `-₹6,206.97`.
- **Root Cause**: Budget was distributed proportionally to ROAS (`roas_i / sum(roas)`), forcing a ~50/50 split even when the user had already allocated 66.67% to the higher-ROAS channel.
- **Fix Implemented**:
  - Replaced proportional weighting with constrained marginal-ROAS optimization (`marginalRoas = leadConv * custConv * sellingPrice / cpc` for `CPC` channels; `0` for `FIXED_TRAFFIC` channels).
  - Preserves the 10% diversification floor per active channel and allocates remaining distributable budget to the highest-marginal-ROAS channel.
  - Added a strict non-worsening guardrail (`canOptimize: false` if `projectedContribution <= currentContribution` or `projectedRevenue < currentRevenue`, or if all active channels have equal ROAS).
  - Added an explicit net-loss warning when `projectedContribution < 0`.
- **Regression Tests**: `backend/tests/simulation-engine.test.ts` (exact prompt reproduction, equal ROAS, already-optimal, zero CPC, missing CPC, 100% conversion clamping) and `backend/tests/phase2.integration.test.ts`.

---

### BUG-02 (P2): Unwanted Back Button on `/login` and `/register` + Mobile Public Nav Consistency
- **Module**: `frontend/src/features/auth/auth-layout-card.tsx`, `frontend/src/components/layout/public-shell.tsx`
- **Symptom**: `/login` and `/register` rendered `<GlobalBackButton fallbackHref="/" />`, and mobile public nav lacked a unified hamburger menu with explicit `Login` and `Create Account` actions.
- **Fix Implemented**:
  - Removed `<GlobalBackButton />` from `AuthLayoutCard` while retaining `BrandHomeLink` → `/`.
  - Updated `PublicShell` with `Login`, `Create Account`, `Open Dashboard`, and a collapsible mobile navigation menu (`Open navigation menu` / `Close navigation menu`).
- **Regression Tests**: `frontend/tests/public-access.e2e.spec.ts` and `frontend/tests/global-navigation.e2e.spec.ts`.

---

### BUG-03 (P2): Fractional Estimates & Optimizer Comparison Visibility in Simulator UI
- **Module**: `frontend/src/features/simulator/simulator-results-view.tsx`
- **Symptom**: Table headers read `Leads` and `Customers` without clarifying fractional expected estimates, and the Budget Allocation Assistant card hid completely when `canOptimize === false`.
- **Fix Implemented**:
  - Updated headers to `Expected Leads` and `Expected Customers` with an explicit note on fractional expected estimates.
  - Rendered the Budget Allocation Assistant card even when `canOptimize === false` so users see why no better allocation exists.
  - Added side-by-side `Current → Suggested` comparisons for Revenue, Contribution, and ROI.

---

### BUG-04 (P1): Investment Simulator Displayed Stale Results After Editing Budget or Assumptions
- **Module**: `frontend/src/app/simulator/page.tsx`, `frontend/src/features/simulator/simulator-results-view.tsx`
- **Symptom**: After running a simulation (e.g., Total ₹60,000, Instagram ₹30,000, Google Search ₹30,000), editing Instagram Ads to ₹20,000 updated the top input summary (`Remaining Unallocated: ₹10,000`) while the Results section below continued displaying the old `results` (`Remaining Unallocated: ₹0`, `Estimated Spend: ₹60,000`, `Instagram: ₹30,000`) as if they matched the current inputs.
- **Root Cause**: `results` was only updated when `runPreview` was clicked and was never invalidated or marked stale when `sellingPrice`, `productCost`, `currency`, `totalBudget`, `channels`, or `scenarios` changed.
- **Fix Implemented**:
  - Added deterministic `buildInputSignature` / `lastSimulatedSignature` tracking in `SimulatorPage` (`isResultsStale = currentInputSignature !== lastSimulatedSignature`).
  - Added 2-decimal rounding for `totalAllocated`, `numericTotalBudget`, and `remainingBudget` in the input summary.
  - When `isResultsStale` is `true`, `SimulatorResultsView` displays a prominent `"Simulation inputs changed — results below are outdated"` alert with an **Update Simulation** button, dims the outdated preview, disables `Download CSV`, `Print Summary`, and `Save & Share`, and hides/invalidates the **Budget Allocation Assistant** until recalculated.
- **Regression Tests**:
  - `backend/tests/simulation-engine.test.ts` (Tests A, B, F)
  - `frontend/tests/simulator-consistency.e2e.spec.ts` (Tests A–F across `desktop-chromium` and `mobile-chromium`)

---

### BUG-05 (P2): Experiment Lab Missing Variant Editor, Duplicate Name Check, Observation Bounds, and Context-Aware Calculator
- **Modules**: `backend/src/services/experiment.service.ts`, `frontend/src/lib/api-client.ts`, `frontend/src/app/experiments/[experimentId]/page.tsx`, `frontend/src/app/experiments/[experimentId]/results/page.tsx`
- **Root Cause**: `addVariant` and `updateVariant` lacked duplicate-name and running-state role/channel guards; `addObservation` / `updateObservation` lacked `clicks <= impressions` and `conversions <= eligiblePopulation` bounds; the Sample Size Calculator hardcoded `Daily Visitors` regardless of `primaryMetric`; and the UI lacked a variant edit modal, confirmation dialogs, and live observation metric previews.
- **Fix Implemented**: Added duplicate-name checks (`409`), role/channel locks when `RUNNING`/`PAUSED`, observation consistency validation, `api.experiments.updateVariant`, inline Edit Variant & confirmation `Dialog`s, context-aware Sample Size Calculator (`CTR` vs `Conversion Rate`), live observation CTR/Conversion Rate preview, and Practical Business Impact on `/results`.
- **Regression Tests**: `backend/tests/phase5.integration.test.ts` (15/15 backend suites, 83/83 tests) and `frontend/tests/phase5.e2e.spec.ts` (2/2 desktop + mobile E2E).
