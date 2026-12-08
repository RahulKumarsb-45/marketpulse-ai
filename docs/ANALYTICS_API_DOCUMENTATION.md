# Analytics API Documentation (`/api/analytics`)

## Public Demo Endpoint
- `GET /api/analytics/demo-businesses` — Returns isolated analytics for the 5 fictional demo business profiles.

## Authenticated Workspace Endpoints
All require `mp_session` cookie, `workspaceId` query param, and `WorkspaceMember` authorization. Optional filter params: `preset`, `startDate`, `endDate`, `businessId`, `campaignId`, `channel`, `objective`, `status`, `campaignType`.

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/analytics/overview` | Aggregate 16 KPIs + period-over-period comparison |
| `GET` | `/api/analytics/channels` | All 8 channels compared with insufficient-data flags |
| `GET` | `/api/analytics/funnel` | 6-stage funnel + channel & campaign funnels |
| `GET` | `/api/analytics/revenue` | Revenue by campaign/channel/business/product + daily/weekly/monthly + growth % |
| `GET` | `/api/analytics/profitability` | COGS, Gross Profit, Contribution, ROI & campaign profitability classification |
| `GET` | `/api/analytics/customer-acquisition` | Leads, Qualified Leads, Customers, CPL, CAC & daily trends |
| `GET` | `/api/analytics/campaigns` | Separate metric rankings + budget/declining/insufficient-data flags |
| `GET` | `/api/analytics/trends` | Time-series (`granularity=daily\|weekly\|monthly`) from stored records only |
| `GET` | `/api/analytics/businesses` | Workspace business-level analytics |
| `GET` | `/api/analytics/export` | CSV download (`type=overview\|channels\|campaigns\|funnel\|revenue\|profitability\|businesses`) |
