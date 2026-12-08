# Analytics Metrics & Formulas

All aggregate ratios are computed from **aggregate numerators and denominators** using `Prisma.Decimal` — never by averaging individual campaign ratios. Zero denominators return `null` (`N/A`).

- `Overall CTR (%) = (Total Clicks / Total Impressions) × 100`
- `Overall CPC = Total Spend / Total Clicks`
- `Overall CPM = (Total Spend / Total Impressions) × 1000`
- `Average CPL = Total Spend / Total Leads`
- `Average CAC = Total Spend / Total Customers`
- `Overall Conversion Rate (%) = (Total Conversions / Total Clicks) × 100`
- `Overall ROAS = Total Revenue / Total Spend`
- `COGS = Sum(Campaign Customers × Linked Product Basic Cost)`
- `Gross Profit = Total Revenue - COGS` *(marked `N/A` if any active campaign in the scope lacks linked product unit cost)*
- `Marketing Contribution = Gross Profit - Total Spend` *(NOT company-wide Net Profit)*
- `Marketing ROI (%) = (Marketing Contribution / Total Spend) × 100`
- `Revenue Growth (%) = ((Current Revenue - Previous Period Revenue) / Previous Period Revenue) × 100`
- `Funnel Stage Conversion (%) = (Stage Count / Previous Stage Count) × 100`
- `Funnel Drop-off Count = Previous Stage Count - Stage Count`
