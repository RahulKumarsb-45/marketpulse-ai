# Campaign API Documentation (`/api/campaigns`)

All endpoints require an authenticated session (`mp_session` cookie) and verify workspace membership.

| Method | Path | Description | Status Codes |
| --- | --- | --- | --- |
| `GET` | `/api/campaigns?workspaceId=...` | List workspace campaigns with search, filters, sorting, pagination | `200`, `400`, `401`, `403` |
| `GET` | `/api/campaigns/compare?workspaceId=...&campaignIds=...` | Compare selected campaigns with optional `startDate`/`endDate` | `200`, `400`, `401`, `403` |
| `POST` | `/api/campaigns` | Create campaign + `CAMPAIGN_CREATED` activity | `201`, `400`, `401`, `403` |
| `GET` | `/api/campaigns/:campaignId` | Campaign detail, metrics, allowed transitions, missing dates, activities | `200`, `401`, `403`, `404` |
| `PATCH` | `/api/campaigns/:campaignId` | Update campaign metadata/budget + activity log | `200`, `400`, `401`, `403`, `404` |
| `DELETE` | `/api/campaigns/:campaignId` | Delete campaign (`409` if performance records exist) | `200`, `401`, `403`, `404`, `409` |
| `POST` | `/api/campaigns/:campaignId/status` | Transition lifecycle status | `200`, `400`, `401`, `403`, `404` |
| `POST` | `/api/campaigns/:campaignId/archive` | Archive campaign | `200`, `400`, `401`, `403`, `404` |
| `GET` | `/api/campaigns/:campaignId/analytics` | Computed metrics, missing dates, performance series | `200`, `401`, `403`, `404` |
| `GET` | `/api/campaigns/:campaignId/performance` | List daily performance records (optional date range) | `200`, `401`, `403`, `404` |
| `POST` | `/api/campaigns/:campaignId/performance` | Add daily performance record (`409` on duplicate date+source) | `201`, `400`, `401`, `403`, `404`, `409` |
| `PATCH` | `/api/campaigns/:campaignId/performance/:recordId` | Update existing daily performance record | `200`, `400`, `401`, `403`, `404` |
| `POST` | `/api/campaigns/:campaignId/performance/import` | Preview (`confirm: false`) or commit (`confirm: true`) CSV import | `200`, `400`, `401`, `403`, `404` |
| `GET` | `/api/campaigns/:campaignId/performance/export` | Download campaign summary & daily rows as CSV | `200`, `401`, `403`, `404` |

## CSV Import Format

Required header columns:
`reportDate,impressions,reach,clicks,websiteVisits,leads,qualifiedLeads,customers,conversions,revenue,actualSpend`
