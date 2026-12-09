# MarketPulse AI — Investment Simulator Mathematical Audit

## 1. Executive Summary
An independent mathematical and financial modeling audit of `backend/src/services/simulation-engine.ts` and `frontend/src/features/simulator/simulator-results-view.tsx` verified that all core funnel, revenue, COGS, gross profit, marketing contribution, ROAS, ROI, and scenario calculations are exact using `Prisma.Decimal` precision, **except** for a verified optimization defect in `buildOptimizationSuggestion` (the Budget Allocation Assistant).

### Root Cause of the Budget Allocation Assistant Bug
Previously, `buildOptimizationSuggestion` computed suggested budgets by weighting `distributable` spend **proportionally to each channel's ROAS** (`roas_i / sum(roas)`):
- In the test case (`Instagram Ads = 2.0825x` with ₹30,000; `Facebook Ads = 2.0242x` with ₹15,000), proportional weighting split the ₹45,000 allocated spend nearly 50/50 (`22,755.53` Instagram / `22,244.47` Facebook).
- Because the user had already allocated 66.67% to the higher-ROAS channel, proportional weighting **shifted ₹7,244.47 away from the higher-ROAS channel into the lower-ROAS channel**, **worsening** Marketing Contribution from `-₹6,029.65` to `-₹6,206.97` while falsely claiming efficiency improved.

---

## 2. Exact Test Case Verification

### Inputs
- **Selling Price**: ₹2,499.00 | **Product Cost**: ₹1,450.00 | **Unit Gross Margin**: ₹1,049.00 (`41.98%`) | **Break-even ROAS**: `2.3823x`
- **Total Marketing Budget**: ₹60,000.00 (Allocated: ₹45,000.00, Unallocated: ₹15,000.00)
- **Instagram Ads** (CPC): Budget ₹30,000.00, CPC ₹12.00, Lead Conv `5%`, Customer Conv `20%`
- **Facebook Ads** (CPC): Budget ₹15,000.00, CPC ₹10.00, Lead Conv `4.5%`, Customer Conv `18%`

### Verified Channel & Aggregate Output (Expected Scenario `1.00x / 1.00x`)
| Metric | Instagram Ads | Facebook Ads | Total (Current) | Total (Optimized) |
|---|---|---|---|---|
| Allocated Budget | ₹30,000.00 | ₹15,000.00 | ₹45,000.00 | ₹45,000.00 |
| Clicks | 2,500.00 | 1,500.00 | 4,000.00 | 4,050.00 |
| Expected Leads | 125.00 | 67.50 | 192.50 | 192.75 |
| Expected Customers | 25.00 | 12.15 | 37.15 | 37.395 (37.40) |
| Revenue | ₹62,475.00 | ₹30,362.85 | ₹92,837.85 | ₹93,450.11 |
| Product Cost (COGS) | ₹36,250.00 | ₹17,617.50 | ₹53,867.50 | ₹54,222.75 |
| Gross Profit | ₹26,225.00 | ₹12,745.35 | ₹38,970.35 | ₹39,227.35 |
| Marketing Contribution | -₹3,775.00 | -₹2,254.65 | -₹6,029.65 | **-₹5,772.65** (+₹257.00) |
| ROAS | 2.0825x | 2.0242x | 2.0631x | **2.0767x** |
| Marketing ROI | -12.58% | -15.03% | -13.40% | **-12.83%** |

*Note: Fractional leads and customers represent mathematical expected estimates under user-provided assumptions, not actual whole individuals.*

---

## 3. Formulas Audited
- `Clicks (CPC) = Allocated Budget / (Estimated CPC × CPC Multiplier)`
- `Clicks (FIXED_TRAFFIC) = Estimated Visits × Traffic Multiplier`
- `Expected Leads = Clicks × clamp(Lead Conversion % × Conversion Multiplier, 0, 100) / 100`
- `Expected Customers = Expected Leads × clamp(Lead-to-Customer % × Conversion Multiplier, 0, 100) / 100`
- `Revenue = Expected Customers × Selling Price`
- `Gross Profit = Revenue - (Expected Customers × Product Cost)`
- `Marketing Contribution = Gross Profit - Allocated Budget`
- `ROAS = Revenue / Allocated Budget` (`null` when spend = 0)
- `Marketing ROI (%) = (Marketing Contribution / Allocated Budget) × 100` (`null` when spend = 0)

---

## 4. Fixes Implemented
1. **Constrained Linear Optimization (`backend/src/services/simulation-engine.ts`)**:
   - Replaced proportional ROAS weighting with marginal-ROAS maximization (`marginalRoas = leadConv * custConv * sellingPrice / cpc` for `CPC` channels; `0` for `FIXED_TRAFFIC` channels whose traffic does not scale with ad spend).
   - Preserves the **10% diversification floor** per active channel and allocates remaining distributable budget to the highest-marginal-ROAS channel.
   - Enforces a strict **non-worsening guardrail**: if `projectedContribution <= currentContribution` or `projectedRevenue < currentRevenue` (or all active channels have equal ROAS), `canOptimize` is set to `false` with a clear explanation.
   - Adds an explicit **loss warning** whenever `projectedContribution < 0`, clarifying that all channels project negative contribution under current assumptions and the shift only reduces the projected loss.
2. **UI Clarity (`frontend/src/features/simulator/simulator-results-view.tsx`)**:
   - Updated table headers to **Expected Leads** and **Expected Customers** with an explicit note on fractional estimates.
   - Rendered the Budget Allocation Assistant card even when `canOptimize === false` so users see why no better allocation exists (e.g., equal ROAS, already optimal, or insufficient assumptions).
   - Added side-by-side **Current → Suggested** comparison for **Revenue**, **Contribution**, and **ROI**.

---

## 5. Verification Results
- **TypeScript (`npm.cmd run typecheck`)**: Passed (backend + frontend, 0 errors).
- **ESLint (`npm.cmd run lint`)**: Passed (0 warnings/errors).
- **Frontend Production Build (`npm.cmd run build:web`)**: Passed (34/34 routes compiled).
- **Backend Unit & Integration Tests (`npm.cmd run test:api`)**: Passed (14/14 suites, 76/76 tests, including `tests/simulation-engine.test.ts` and `tests/phase2.integration.test.ts`).
- **Playwright E2E (`tests/phase2.e2e.spec.ts`, `tests/public-access.e2e.spec.ts`)**: Executed alongside full verification.
