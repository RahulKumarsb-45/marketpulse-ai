# Campaign Metrics & Formulas

**Implementation:** `apps/api/src/services/campaign-metrics.ts`  
**Precision:** `Prisma.Decimal` (`Decimal(14, 2)` stored in PostgreSQL); zero-division returns `null` (rendered as `N/A` or `Unavailable`).

## Budget Formulas
- `Remaining Budget = Total Budget - Actual Spend`
- `Budget Utilization (%) = (Actual Spend / Total Budget) × 100`
- `Budget Exceeded = Actual Spend > Total Budget`

## Performance & Efficiency Formulas
- `CTR (%) = (Clicks / Impressions) × 100`
- `CPC = Actual Spend / Clicks`
- `CPM = (Actual Spend / Impressions) × 1000`
- `CPL = Actual Spend / Leads`
- `CAC = Actual Spend / Customers`
- `Conversion Rate (%) = (Conversions / Clicks) × 100`
- `ROAS = Revenue / Actual Spend`

## Profitability Formulas (When Product Unit Cost Is Linked)
- `Cost of Goods Sold (COGS) = Customers × Product Basic Cost`
- `Gross Profit = Revenue - COGS`
- `Marketing Contribution = Gross Profit - Actual Spend`
- `Marketing ROI (%) = (Marketing Contribution / Actual Spend) × 100`

If no product is linked to the campaign, `grossProfit`, `marketingContribution`, and `marketingRoiPct` are returned as `null` (`profitabilityAvailable: false`).
