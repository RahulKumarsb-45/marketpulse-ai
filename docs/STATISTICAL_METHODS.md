# Statistical Methods — Experiment Lab

## Two-Proportion Z-Test
Used for binary proportion metrics (`CTR`, `CLICK_TO_LEAD_RATE`, `LEAD_TO_CUSTOMER_RATE`, `CUSTOMER_CONVERSION_RATE`, `CONVERSION_RATE`) when normal approximation assumptions hold (`n1 >= 30`, `n2 >= 30`, and expected successes/failures `>= 5` in each variant).

## Normal CDF Approximation
`normalCdf(z)` uses Abramowitz & Stegun formula 7.1.26 (`|error| < 1.5e-7`) to compute two-sided p-values.

## Confidence Intervals
Computed using the unpooled standard error of the difference in proportions (`SE = sqrt(p1(1-p1)/n1 + p2(1-p2)/n2)`).

## Limitations
- Continuous/ratio metrics (`CPL`, `CAC`, `REVENUE_PER_VISITOR`, `ROAS`) return `TEST_NOT_APPLICABLE` because user-level variance is not captured in aggregate daily counts.
- Multi-channel experiments are flagged as observational comparisons.
