# Marketing Analytics Guide

## Global Filters & Date Boundaries
- **Presets:** Today, Yesterday, Last 7 Days, Last 30 Days, Last 90 Days, This Month, Previous Month, This Quarter, This Year, Custom Date Range.
- **Dimensions:** Business, Campaign, Marketing Channel, Campaign Objective, Campaign Status, Campaign Type.
- **Timezone:** Server-side UTC day boundaries (`YYYY-MM-DDT00:00:00.000Z` to `YYYY-MM-DDT23:59:59.999Z`).

## Data Sources & Attribution Limitations
- Workspace analytics are computed exclusively from stored `CampaignPerformance` records (manual entry or CSV import) — never from simulated projections or demo profiles.
- Reported campaign revenue reflects user-entered attribution and does not imply sole marketing causality.
- Customer Lifetime Value (CLV) and cohort retention are not calculated because customer-level longitudinal history is not stored in Phase 4.

## Demo Data Isolation
- The 5 fictional demo business profiles are served via `GET /api/analytics/demo-businesses` and rendered separately on `/analytics/businesses` under the `DEMO DATA — FICTIONAL BUSINESS — NOT REAL CUSTOMER DATA` notice.
