# Experiment Metrics & Statistical Methods

## Supported Metrics (`apps/api/src/services/experiment-statistics.ts`)
- **Proportion Metrics (Eligible for Two-Proportion Z-Test):**
  - `CTR = Clicks / Impressions`
  - `CLICK_TO_LEAD_RATE = Leads / Clicks`
  - `LEAD_TO_CUSTOMER_RATE = Customers / Leads`
  - `CUSTOMER_CONVERSION_RATE = Customers / Visitors`
  - `CONVERSION_RATE = Conversions / Visitors`
- **Continuous / Ratio Metrics (Descriptive Only — `TEST_NOT_APPLICABLE`):**
  - `CPL = Spend / Leads`
  - `CAC = Spend / Customers`
  - `REVENUE_PER_VISITOR = Revenue / Visitors`
  - `ROAS = Revenue / Spend`

## Statistical Formulas
- `Absolute Difference = p2 - p1`
- `Relative Lift (%) = ((p2 - p1) / p1) × 100`
- `Unpooled Standard Error (for CI) = sqrt(p1(1 - p1)/n1 + p2(1 - p2)/n2)`
- `Confidence Interval = (p2 - p1) ± z_critical × SE_unpooled` (`z = 1.6449` for 90%, `1.9600` for 95%, `2.5758` for 99%)
- `Pooled Standard Error (for Z-test) = sqrt(p_pool(1 - p_pool)(1/n1 + 1/n2))`
- `Z-Statistic = (p2 - p1) / SE_pooled`, `p-value = 2 × (1 - Φ(|Z|))`
- **Sample Adequacy:** Requires `n1 >= 30`, `n2 >= 30`, and all expected cell counts `>= 5`; otherwise returns `INSUFFICIENT_DATA`.

## Sample Size Formula
- Two-proportion power formula with default `80%` power (`z_β = 0.8416`) and configurable `confidenceLevel` (`90%`, `95%`, `99%`).
