# AI Security & Data Governance

1. **No Unrestricted DB Access:** The model never queries PostgreSQL or executes generated SQL/code. Context is assembled strictly by `buildSanitizedAnalyticsContext` after `requireAuth` and `assertWorkspaceMembership`.
2. **Prompt Injection Defense:** `sanitizeUntrustedText` strips control characters and neutralizes instruction-override patterns (`ignore previous instructions`, `system:`, `<|im_start|>`) in user-entered business/campaign/experiment names and chat inputs. System prompts explicitly instruct the model to treat JSON data fields as untrusted data.
3. **Output Validation:** Every model response is parsed as JSON and validated against strict Zod schemas (`aiChatStructuredOutputSchema`, `aiDiagnosisStructuredOutputSchema`, `aiRecommendationsStructuredOutputSchema`, `aiReportStructuredOutputSchema`) before persistence or rendering.
4. **Failure Safety:** Failed or malformed model calls log `AIUsageRecord` (`FAILED` / `DISABLED`) and never store fabricated assistant messages.
5. **Secret Protection:** `GEMINI_API_KEY`, `DATABASE_URL`, `SESSION_SECRET`, and `passwordHash` are never included in AI prompts, logs, or frontend responses.
