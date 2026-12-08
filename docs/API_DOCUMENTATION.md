# API Documentation — MarketPulse AI (Phase 1)

**Base URL:** `http://localhost:4000` (proxied via `/api/*` in Next.js)  
**Authentication:** `HttpOnly`, `SameSite=Lax` cookie (`mp_session`) containing a signed JWT.

---

## Health

### `GET /api/health`
Returns service and database connectivity status (`200` or `503`).

---

## Authentication (`/api/auth`)

| Method | Path | Auth | Description | Status Codes |
| --- | --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new user and set session cookie | `201`, `400`, `409` |
| `POST` | `/api/auth/login` | Public | Authenticate user and set session cookie | `200`, `400`, `401` |
| `POST` | `/api/auth/logout` | Public | Clear session cookie | `200` |
| `GET` | `/api/auth/me` | Required | Get current authenticated user profile | `200`, `401` |
| `PATCH` | `/api/auth/me` | Required | Update display name or password | `200`, `400`, `401` |

---

## Workspaces (`/api/workspaces`)

All workspace routes require authentication and enforce `WorkspaceMember` authorization.

| Method | Path | Description | Status Codes |
| --- | --- | --- | --- |
| `GET` | `/api/workspaces` | List workspaces where user is a member | `200`, `401` |
| `POST` | `/api/workspaces` | Create workspace (creator becomes `OWNER`) + audit log | `201`, `400`, `401` |
| `GET` | `/api/workspaces/:id` | Get workspace details (member only) | `200`, `401`, `403`, `404` |
| `PATCH` | `/api/workspaces/:id` | Update workspace (`OWNER` or `ADMIN` only) + audit log | `200`, `400`, `401`, `403` |

---

## Businesses

| Method | Path | Description | Status Codes |
| --- | --- | --- | --- |
| `GET` | `/api/workspaces/:workspaceId/businesses` | List businesses in authorized workspace | `200`, `401`, `403` |
| `POST` | `/api/workspaces/:workspaceId/businesses` | Create business in authorized workspace + audit log | `201`, `400`, `401`, `403` |
| `GET` | `/api/businesses/:id` | Get business details (workspace member only) | `200`, `401`, `403`, `404` |
| `PATCH` | `/api/businesses/:id` | Update business (workspace member only) + audit log | `200`, `400`, `401`, `403`, `404` |
| `DELETE` | `/api/businesses/:id` | Delete business (`OWNER`/`ADMIN`, fails `409` if products exist) + audit log | `200`, `401`, `403`, `404`, `409` |

---

## Products & Services

| Method | Path | Description | Status Codes |
| --- | --- | --- | --- |
| `GET` | `/api/businesses/:businessId/products` | List products/services for authorized business | `200`, `401`, `403`, `404` |
| `POST` | `/api/businesses/:businessId/products` | Create product/service with decimal validation + audit log | `201`, `400`, `401`, `403`, `404` |
| `GET` | `/api/products/:id` | Get product/service details (workspace member only) | `200`, `401`, `403`, `404` |
| `PATCH` | `/api/products/:id` | Update product/service (workspace member only) + audit log | `200`, `400`, `401`, `403`, `404` |
| `DELETE` | `/api/products/:id` | Delete product/service (workspace member only) + audit log | `200`, `401`, `403`, `404` |

---

## Error Response Format

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": [{ "path": "email", "message": "Valid email address is required" }]
  }
}
```

---

## Marketing Investment Simulator (`/api/simulations`)

| Method | Path | Auth | Description | Status Codes |
| --- | --- | --- | --- | --- |
| `POST` | `/api/simulations/preview` | Public | Run stateless simulation preview (KPIs, channels, 3 scenarios, optimization) | `200`, `400` |
| `POST` | `/api/simulations` | Public (Auth required if `workspaceId` is set) | Run, validate, and persist simulation | `201`, `400`, `401`, `403` |
| `GET` | `/api/simulations/share/:shareToken` | Public (non-workspace only) | Retrieve shared public simulation (`403` if attached to a workspace) | `200`, `403`, `404` |
| `GET` | `/api/simulations/:id` | Public or Workspace Member | Retrieve simulation by ID (`401`/`403` for workspace simulations) | `200`, `401`, `403`, `404` |

---

## Demo Business Profiles (`/api/demo-businesses`)

| Method | Path | Auth | Description | Status Codes |
| --- | --- | --- | --- | --- |
| `GET` | `/api/demo-businesses` | Public | List all five fictional demo business profiles | `200` |
| `GET` | `/api/demo-businesses/:slug` | Public | Retrieve full demo dashboard data by slug | `200`, `404` |
