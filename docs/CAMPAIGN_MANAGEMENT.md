# Campaign Management Guide

## Campaign Lifecycle State Machine

Valid status transitions enforced on the backend (`apps/api/src/services/campaign-lifecycle.ts`):
- `DRAFT` → `SCHEDULED`, `ACTIVE`, `CANCELLED`, `ARCHIVED`
- `SCHEDULED` → `ACTIVE`, `CANCELLED`, `ARCHIVED`
- `ACTIVE` → `PAUSED`, `COMPLETED`, `CANCELLED`
- `PAUSED` → `ACTIVE`, `COMPLETED`, `CANCELLED`, `ARCHIVED`
- `COMPLETED` → `ARCHIVED`
- `CANCELLED` → `ARCHIVED`
- `ARCHIVED` → *(terminal state)*

## Permissions & Isolation

- Every campaign belongs to a `Workspace` and a `Business` inside that workspace.
- Optional `Product` association must belong to the same `Business`.
- All endpoints verify `WorkspaceMember` membership on the server.
- Campaigns with historical `CampaignPerformance` records cannot be hard-deleted (`409 Conflict`); use `POST /api/campaigns/:campaignId/archive` instead.
- Demo business campaigns remain isolated inside `DemoBusinessProfile.dashboardJson` and never mix with workspace analytics.
