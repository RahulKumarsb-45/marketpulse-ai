# Database Schema — MarketPulse AI (Phase 1)

**Engine:** PostgreSQL  
**ORM:** Prisma (`apps/api/prisma/schema.prisma`)  

## Models

### 1. `User`
Stores registered user accounts.
- `id` (`UUID`, PK)
- `email` (`String`, Unique, Indexed)
- `name` (`String`)
- `passwordHash` (`String` — `bcryptjs` hash, never returned in API responses)
- `createdAt`, `updatedAt` (`DateTime`)

### 2. `Workspace`
Tenant boundary for individual businesses or agencies.
- `id` (`UUID`, PK)
- `name` (`String`)
- `type` (`WorkspaceType`: `INDIVIDUAL` | `AGENCY`)
- `description` (`String?`)
- `ownerId` (`UUID`, FK -> `User.id`, `onDelete: Restrict`, Indexed)
- `createdAt`, `updatedAt` (`DateTime`)

### 3. `WorkspaceMember`
Join table enforcing user access and roles within a workspace.
- `id` (`UUID`, PK)
- `workspaceId` (`UUID`, FK -> `Workspace.id`, `onDelete: Cascade`)
- `userId` (`UUID`, FK -> `User.id`, `onDelete: Cascade`)
- `role` (`WorkspaceRole`: `OWNER` | `ADMIN` | `MEMBER`)
- Unique constraint on `(workspaceId, userId)`
- Indexed on `workspaceId` and `userId`

### 4. `Business`
Represents a business profile owned by a workspace.
- `id` (`UUID`, PK)
- `workspaceId` (`UUID`, FK -> `Workspace.id`, `onDelete: Restrict`, Indexed)
- `name` (`String`)
- `industry` (`String`)
- `description` (`String?`)
- `country` (`String`)
- `currency` (`VarChar(3)`)
- `timezone` (`String`)
- `createdAt`, `updatedAt` (`DateTime`)

### 5. `Product`
Represents a product or service belonging to a business.
- `id` (`UUID`, PK)
- `businessId` (`UUID`, FK -> `Business.id`, `onDelete: Restrict`, Indexed)
- `name` (`String`)
- `type` (`ProductType`: `PRODUCT` | `SERVICE`)
- `description` (`String?`)
- `sellingPrice` (`Decimal(14, 2)`)
- `currency` (`VarChar(3)`)
- `basicCost` (`Decimal(14, 2)`)
- `createdAt`, `updatedAt` (`DateTime`)

### 6. `AuditLog`
Records security-relevant and lifecycle mutations without storing secrets.
- `id` (`UUID`, PK)
- `actorId` (`UUID?`, FK -> `User.id`, `onDelete: SetNull`, Indexed)
- `workspaceId` (`UUID?`, FK -> `Workspace.id`, `onDelete: SetNull`)
- `action` (`String`)
- `targetType` (`String`)
- `targetId` (`String`)
- `metadata` (`Json?`)
- `createdAt` (`DateTime`)
- Indexed on `(workspaceId, createdAt)` and `(targetType, targetId)`

## Deletion Safety

- `Business` -> `Product` uses `onDelete: Restrict` and service-layer checks (`409 Conflict`) so associated products/services are never silently deleted.
- `AuditLog` uses `onDelete: SetNull` so audit trails are preserved if a workspace or user is later removed.

---

## Phase 2 Models

### 7. `MarketingSimulation`
Stores persisted simulation inputs and computed output snapshots (`resultsJson`).
- `id` (`UUID`, PK)
- `shareToken` (`UUID`, Unique, Indexed)
- `workspaceId` (`UUID?`, FK -> `Workspace.id`, `onDelete: SetNull`, Indexed) — `null` for public simulations
- `sellingPrice`, `productCost`, `totalBudget` (`Decimal(14, 2)`)
- `currency` (`VarChar(3)`)

### 8. `SimulationChannelAllocation`
Stores per-channel budget and assumption inputs for a `MarketingSimulation` (`onDelete: Cascade`).

### 9. `SimulationScenario`
Stores configurable scenario multipliers (`CONSERVATIVE`, `EXPECTED`, `OPTIMISTIC`) and `summaryJson` (`onDelete: Cascade`).

### 10. `DemoBusinessProfile`
Stores the five fictional demo business profiles (`slug` unique, `disclaimer`, `Decimal(14, 2)` monetary fields, `dashboardJson`).

---

## Phase 3 Models

### 11. `Campaign`
Workspace- and business-scoped marketing campaign (`CampaignStatus` enum: `DRAFT`, `SCHEDULED`, `ACTIVE`, `PAUSED`, `COMPLETED`, `CANCELLED`, `ARCHIVED`), optional `Product` link, `Decimal(14, 2)` `totalBudget` and `dailyBudget`.

### 12. `CampaignPerformance`
Daily performance metrics (`impressions`, `reach`, `clicks`, `websiteVisits`, `leads`, `qualifiedLeads`, `customers`, `conversions`, `revenue`, `actualSpend`) with `@@unique([campaignId, reportDate, source])`.

### 13. `CampaignActivity`
Audit timeline for campaign lifecycle, budget, and performance events.

### 14. `CampaignImport`
Audit summary for CSV performance imports (`fileName`, `totalRows`, `importedRows`, `skippedRows`).

---

## Phase 4 Note

Phase 4 computes all analytics directly from existing `Campaign`, `CampaignPerformance`, `Business`, `Product`, and `DemoBusinessProfile` tables without creating redundant derived-metrics tables.

---

## Phase 5 Models

- `Experiment` (`ExperimentStatus` enum)
- `ExperimentVariant`
- `ExperimentObservation` (`@@unique([variantId, reportDate, source])`)
- `ExperimentDecision` (`ExperimentDecisionType` enum)
- `ExperimentActivity`
- `ExperimentAmendment`
- `DemoExperiment` (isolated fictional demo experiments)

---

## Phase 6 Models

- `AIConversation` & `AIMessage` (workspace- and user-scoped chat persistence)
- `AIUsageRecord` (request status & token usage tracking)
- `AIRecommendation` & `AIRecommendationReview` (`AIRecommendationStatus` enum)
- `AIReport` (stored structured AI reports)
