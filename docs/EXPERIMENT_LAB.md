# Experiment Lab Guide

## Lifecycle & Amendments
- Valid transitions: `DRAFT -> SCHEDULED | RUNNING | CANCELLED | ARCHIVED`, `SCHEDULED -> RUNNING | CANCELLED | ARCHIVED`, `RUNNING -> PAUSED | COMPLETED | CANCELLED`, `PAUSED -> RUNNING | COMPLETED | CANCELLED`, `COMPLETED -> ARCHIVED`, `CANCELLED -> ARCHIVED`.
- Variants can only be removed while an experiment is `DRAFT` or `SCHEDULED` (and at least 2 variants must remain).
- Editing critical design fields (`hypothesis`, `primaryMetric`, `confidenceLevel`, `channel`, `experimentType`, `startDate`, `endDate`) after activation requires an `amendmentReason` and is logged in `ExperimentAmendment`.

## Decision Workflow
- Decisions (`ADOPT_TREATMENT`, `KEEP_CONTROL`, `CONTINUE_TESTING`, `INCONCLUSIVE`, `REJECT_BOTH`) require a written explanation and capture a `statisticalSnapshot`.
- Decisions never automatically modify live campaign budgets.
