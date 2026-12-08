# MarketPulse AI — Dependency Security Review (`SEC-08`)

**Date:** 2026-12-08  
**Tooling:** `npm audit --json` / `npm audit fix --dry-run` (without `--force`).

---

## 1. Advisory Triage

| Package | Severity | Dependency Path | Exposure | Patched / Fix Path | Compatibility & Strategy |
| --- | --- | --- | --- | --- | --- |
| `zod` (`<4.6.6`) | **High** | Direct (`backend/package.json`, `frontend/package.json`, `^3.24.2`) | Runtime validation | `zod@4.6.7` (Major) | **Defer major upgrade.** Zod v4 introduces breaking schema/API changes. Mitigated at API boundary by `express.json({ limit: '1mb' })` and explicit `.max(...)` bounds on arrays/strings. |
| `postcss` (`<=8.5.22`) | **High** | `next` (`^15.2.3`) -> `postcss` | Build-time CSS | `next@16.5.1` (Major) | **Defer major upgrade.** `postcss` runs only at build time on trusted local CSS/Tailwind, not on untrusted user CSS. |
| `prisma` / `@prisma/config` / `deepmerge-ts` / `effect` | **High** | DevDependency (`backend/package.json`, `prisma@^6.6.0`) | Dev/CLI only | `prisma@7+` (Major) | **Defer major upgrade.** CLI migration tool only; not used by the Express runtime (`@prisma/client` is separate). |
| `glob` (`<=14.0.5`) | **Moderate** | `jest` / `ts-jest` -> `glob` | Test-time only | Downgrades `jest@25.0.0` (`--force`) | **Do NOT run `--force`.** Test runner devDependency only; never shipped to runtime. |
| `express-rate-limit` | **None** | Direct (`backend/package.json`) | Runtime | N/A | Added cleanly for `SEC-01` with **0** new vulnerabilities. |

---

## 2. Recommended Upgrade Cadence
- Schedule a dedicated dependency-upgrade sprint to migrate `zod` v3 -> v4, `next` 15 -> 16, and `prisma` 6 -> 7 with full regression testing rather than forcing breaking updates in-place.
