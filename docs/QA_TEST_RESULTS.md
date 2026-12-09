# MarketPulse AI — QA Test Execution Results

## 1. Live Google Gemini API Verification
- **Result**: **LIVE GEMINI TEST: PASS**
- **Configured Model**: `gemini-3-flash-preview` (`AI_PROVIDER=gemini`, `AI_ENABLED=true`)
- **Response Time**: `6,691 ms` (`promptTokens: 203`, `completionTokens: 457`, `totalTokens: 1,652`)
- **Grounding Check**: Verified with `TEST DATA - Fashion Store` (`Selling Price: 2499`, `Product Cost: 1450`, `Spend: 45000`, `Revenue: 92837.85`, `Gross Profit: 38970.35`, `Marketing Contribution: -6029.65`, `ROAS: 2.0631`, `ROI: -13.4%`). Gemini accurately explained that Gross Profit (`38,970.35`) < Marketing Spend (`45,000`) due to ~58% product cost ratio, and separated verified facts from assumptions without altering supplied numbers.
- **Failure Scenarios Verified**:
  - Invalid API key → `503 AI_UNAVAILABLE` (`leaksKey: false`)
  - Timeout (`1ms`) → `504 AI_TIMEOUT`
  - Missing API key → `503 AI_UNAVAILABLE`
- **Groq Needed**: **No**

---

## 2. Automated Verification Commands & Results

| Check | Command | Result | Scope |
|---|---|---|---|
| **TypeScript Check** | `npm.cmd run typecheck` | **PASS** (0 errors) | `backend` + `frontend` |
| **ESLint Check** | `npm.cmd run lint` | **PASS** (0 warnings/errors) | `frontend` |
| **Frontend Production Build** | `npm.cmd run build:web` | **PASS** | 34/34 App Router routes built cleanly |
| **Backend Unit & Integration Suite** | `npm.cmd run test:api` | **PASS** (15/15 suites, 81/81 tests) | Auth, CRUD, Simulator math, Campaign BI, Analytics, Experiments, AI, Security `SEC-01..07`, Math `MATH-01..06`, Perf `PERF-01..02`, QA Dummy Data |
| **Playwright E2E Suite** | `npm.cmd run test:e2e` | **PASS** (30/30 tests, 35.2s) | `desktop-chromium` + `mobile-chromium` across all phases, `/dashboard`, public access, global navigation, themes, and 8-viewport (`360px`–`1920px`) authenticated & public responsive matrix |

## 3. Final QA Verdict
**QA READY WITH LIMITATIONS** — Ready for staging/production review on a single-instance backend; multi-instance scaling requires shared Redis/DB backing for rate-limiting and JWT revocation.

---

## 4. Investment Simulator Calculation & State Consistency Audit (Tests A–F)
- **Root Cause**: Stale `results` state in `frontend/src/app/simulator/page.tsx` persisted without invalidation after editing budget, pricing, or channel assumptions.
- **Fix Verified**: Input signature tracking (`isResultsStale`), `Update Simulation` prompt/action, disabled stale exports/assistant, and 2-decimal budget summary rounding.
- **Backend Tests (`npm.cmd run test:api`)**: **PASS** (15/15 suites, 82/82 tests, including Tests A, B, F).
- **Playwright E2E (`tests/simulator-consistency.e2e.spec.ts` + full suite)**: **PASS** (2/2 in `simulator-consistency.e2e.spec.ts` across `desktop-chromium` and `mobile-chromium`, and 30/30 other E2E tests).
- **TypeScript (`npm.cmd run typecheck`)**: **PASS** (0 errors).
- **ESLint (`npm.cmd run lint`)**: **PASS** (0 warnings/errors).
- **Frontend Production Build (`npm.cmd run build:web`)**: **PASS** (34/34 routes compiled).

---

## 5. Experiment Lab Improvement & Validation Verification
- **Backend Tests (`npm.cmd run test:api`)**: **PASS** (15/15 suites, 83/83 tests, including duplicate variant name `409`, running-state role/channel lock `400`, and `clicks > impressions` / `conversions > eligiblePopulation` `400` in `phase5.integration.test.ts`).
- **Playwright E2E (`tests/phase5.e2e.spec.ts`)**: **PASS** (2/2 tests across `desktop-chromium` and `mobile-chromium`, verifying variant creative editing, context-aware Sample Size Calculator, live observation preview, and Practical Business Impact on `/results`).
- **TypeScript (`npm.cmd run typecheck`)**: **PASS** (0 errors).
- **ESLint (`npm.cmd run lint`)**: **PASS** (0 warnings/errors).
- **Frontend Production Build (`npm.cmd run build:web`)**: **PASS** (34/34 routes compiled).

---

## 6. Final Statistical Validation Audit (`backend/src/services/experiment-statistics.ts`)

### Formulas Verified
- **Two-proportion pooled z-test** (`CTR`, `CLICK_TO_LEAD_RATE`, `LEAD_TO_CUSTOMER_RATE`, `CUSTOMER_CONVERSION_RATE`, `CONVERSION_RATE`):
  - $p_1 = x_1 / n_1$, $p_2 = x_2 / n_2$, $\Delta = (p_2 - p_1) \times 100$ (pp), $\text{Relative Lift} = ((p_2 - p_1)/p_1)\times 100$
  - $p_{\text{pool}} = (x_1 + x_2)/(n_1 + n_2)$, $SE_{\text{pool}} = \sqrt{p_{\text{pool}}(1-p_{\text{pool}})(1/n_1 + 1/n_2)}$, $z = (p_2 - p_1)/SE_{\text{pool}}$, $p\text{-value} = 2(1 - \Phi(|z|))$
  - **Confidence Interval (unpooled Wald)**: $(p_2 - p_1) \pm z_{\alpha/2}\sqrt{p_1(1-p_1)/n_1 + p_2(1-p_2)/n_2}$ (`z = 1.6448536` for 90%, `1.959964` for 95%, `2.5758293` for 99%)
  - **Significance**: Evaluated against $\alpha = (100 - \text{confidenceLevel})/100$ only when $n_1, n_2 \ge 30$ and $n \cdot p_{\text{pool}}, n(1 - p_{\text{pool}}) \ge 5$.
- **Sample Size Per Variant**:
  - $n = \lceil (z_{\alpha/2}\sqrt{2\bar{p}(1-\bar{p})} + z_{\beta}\sqrt{p_1(1-p_1)+p_2(1-p_2)})^2 / (p_2 - p_1)^2 \rceil$, $\text{total} = n \times \text{variants}$, $\text{days} = \lceil \max(0, \text{total} - \text{current}) / \text{dailyTraffic} \rceil$.

### Independent Test Case Comparison (`backend/tests/experiment-statistics.test.ts`)

| Test Case | Inputs | Expected Output | Actual Output | Result |
|---|---|---|---|---|
| **Equal-performing variants (`CTR`)** | `500/10000` vs `500/10000` (95%) | Abs `0.00`, Rel `0.00%`, `z=0.0000`, `p=1.000000`, `NOT_SIGNIFICANT` | Abs `0.00`, Rel `0.00%`, `z=0.0000`, `p=1.000000`, `NOT_SIGNIFICANT` | **PASS** |
| **Better treatment (`CONVERSION_RATE`)** | `250/5000` (5%) vs `350/5000` (7%), 95% | Abs `2.00`, Rel `40.00%`, `z=4.2108`, `p≈0.000025`, `CI=[1.07, 2.93]`, `STATISTICALLY_SIGNIFICANT` | Abs `2.00`, Rel `40.00%`, `z=4.2108`, `p≈0.000025`, `CI=[1.07, 2.93]`, `STATISTICALLY_SIGNIFICANT` | **PASS** |
| **Worse treatment (`CONVERSION_RATE`)** | `250/5000` (5%) vs `150/5000` (3%), 95% | Abs `-2.00`, Rel `-40.00%`, `z=-5.1031`, `CI Upper < 0`, `STATISTICALLY_SIGNIFICANT` | Abs `-2.00`, Rel `-40.00%`, `z=-5.1031`, `CI Upper < 0`, `STATISTICALLY_SIGNIFICANT` | **PASS** |
| **Insufficient sample size** | `1/15` vs `3/15` | `INSUFFICIENT_DATA`, `pValue=null`, `testStatistic=null` | `INSUFFICIENT_DATA`, `pValue=null`, `testStatistic=null` | **PASS** |
| **Zero impressions (`CTR`)** | `0/0` vs `0/0` | `controlRateOrValue=null`, `INSUFFICIENT_DATA`, `pValue=null`, no `NaN` | `controlRateOrValue=null`, `INSUFFICIENT_DATA`, `pValue=null`, no `NaN` | **PASS** |
| **Zero conversions (`CONVERSION_RATE`)** | `0/1000` vs `0/1000` | `controlRateOrValue='0.00'`, `INSUFFICIENT_DATA` (`n*pPool=0 < 5`), `pValue=null` | `controlRateOrValue='0.00'`, `INSUFFICIENT_DATA`, `pValue=null` | **PASS** |
| **Missing observations** | `0` totals | `primaryMetricValue=null`, `INSUFFICIENT_DATA`, no `NaN`/`Infinity` | `primaryMetricValue=null`, `INSUFFICIENT_DATA`, no `NaN`/`Infinity` | **PASS** |
| **Sample Size Calculator** | `5%` base, `+20%` rel MDE, 95% conf, 80% power, 2 variants, `2000` current, `1000`/day | `8158`/variant, `16316` total, `14316` remaining, `15` days | `8158`/variant, `16316` total, `14316` remaining, `15` days | **PASS** |
| **Demo vs Workspace Isolation** | `GET /api/demo-experiments` vs workspace routes | Static 5 demo experiments isolated from DB | Verified in `phase5.integration.test.ts` (5 demo experiments, `403` cross-workspace) | **PASS** |

- **Backend Test Run (`npm.cmd run test:api`)**: **PASS** (15/15 suites, 84/84 tests).
