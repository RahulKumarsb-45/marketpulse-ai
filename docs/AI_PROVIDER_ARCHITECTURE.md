# AI Provider Architecture

**Adapter Location:** `apps/api/src/services/ai-provider.ts`

## Configuration (`.env`)
- `AI_ENABLED`: `true` / `false` (default `true`)
- `AI_PROVIDER`: `gemini`
- `AI_MODEL`: configurable model name (default `gemini-2.5-flash`)
- `GEMINI_API_KEY`: server-side API key (never exposed to frontend)
- `AI_DAILY_REQUEST_LIMIT`: workspace daily request quota (default `50`)
- `AI_TIMEOUT_MS`: provider request timeout in milliseconds (default `20000`)

## Graceful Degradation
If `GEMINI_API_KEY` is unset or `AI_ENABLED=false`, `GET /api/ai/status` reports `configured: false` and AI generation endpoints return `503 AI_UNAVAILABLE` without storing fabricated messages or affecting Phases 1–5.
