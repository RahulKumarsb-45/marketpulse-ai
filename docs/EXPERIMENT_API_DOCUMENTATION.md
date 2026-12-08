# Experiment API Documentation (`/api/experiments` & `/api/demo-experiments`)

## Public Demo Endpoint
- `GET /api/demo-experiments` — Lists the 5 fictional demo experiments (`DEMO DATA — FICTIONAL EXPERIMENT — NOT REAL CUSTOMER RESULTS`).

## Authenticated Workspace Endpoints
All require `mp_session` cookie and `WorkspaceMember` authorization.

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/experiments?workspaceId=...` | List workspace experiments |
| `POST` | `/api/experiments` | Create experiment with default Control A & Treatment B |
| `GET` | `/api/experiments/compare?workspaceId=...&experimentIds=...` | Compare experiments with compatibility check |
| `GET` | `/api/experiments/:experimentId` | Get experiment, variants, stats, observations, decisions, activity |
| `PATCH` | `/api/experiments/:experimentId` | Update experiment (requires `amendmentReason` for critical changes after start) |
| `POST` | `/api/experiments/:experimentId/duplicate` | Duplicate experiment into `DRAFT` |
| `POST` | `/api/experiments/:experimentId/status` | Transition lifecycle status |
| `POST` | `/api/experiments/:experimentId/variants` | Add variant |
| `PATCH` | `/api/experiments/:experimentId/variants/:variantId` | Edit variant |
| `DELETE` | `/api/experiments/:experimentId/variants/:variantId` | Remove variant (`DRAFT`/`SCHEDULED` only, min 2 variants) |
| `GET` | `/api/experiments/:experimentId/results` | Full experiment results |
| `GET` | `/api/experiments/:experimentId/statistics` | Statistical comparisons & observational warnings |
| `GET` | `/api/experiments/:experimentId/sample-size` | Power-based sample size calculator |
| `POST` | `/api/experiments/:experimentId/observations` | Add daily variant observation (`409` on duplicate) |
| `PATCH` | `/api/experiments/:experimentId/observations/:observationId` | Update existing observation |
| `POST` | `/api/experiments/:experimentId/decision` | Record decision with explanation & statistical snapshot |
