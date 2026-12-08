# AI Analyst API Documentation (`/api/ai`)

All endpoints require `mp_session` cookie and `WorkspaceMember` authorization.

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/ai/status?workspaceId=...` | Provider availability, model, and daily usage quota |
| `GET` | `/api/ai/usage?workspaceId=...` | Workspace AI request & token usage history |
| `GET` | `/api/ai/insights?workspaceId=...` | Grounded analytics context + deterministic risks/opportunities |
| `POST` | `/api/ai/diagnose` | AI campaign & funnel diagnosis (`503` if AI unconfigured) |
| `POST` | `/api/ai/chat` | Grounded marketing chat (`503` if AI unconfigured) |
| `GET` | `/api/ai/conversations?workspaceId=...` | List user conversations in workspace |
| `POST` | `/api/ai/conversations` | Create conversation |
| `GET` | `/api/ai/conversations/:conversationId` | Get conversation & messages |
| `PATCH` | `/api/ai/conversations/:conversationId` | Rename conversation |
| `DELETE` | `/api/ai/conversations/:conversationId` | Delete conversation |
| `GET` | `/api/ai/recommendations?workspaceId=...` | List workspace AI recommendations |
| `POST` | `/api/ai/recommendations/generate` | Generate advisory recommendations (`503` if AI unconfigured) |
| `POST` | `/api/ai/recommendations/:recommendationId/review` | Review recommendation status + audit log |
| `GET` | `/api/ai/reports?workspaceId=...` | List stored AI reports |
| `POST` | `/api/ai/reports` | Generate & store AI report (`503` if AI unconfigured) |
| `GET` | `/api/ai/reports/:reportId` | Get stored AI report |
