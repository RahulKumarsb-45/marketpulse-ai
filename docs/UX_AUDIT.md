# MarketPulse AI — UX, Responsive & Accessibility Audit

**Audit Date:** 2026-12-08  
**Tooling:** Automated Playwright DOM & Viewport Audit across `375px`, `390px`, `768px`, `1366px`, and `1920px` on 12 primary routes (60 viewport checks).

---

## 1. Responsive Layout Matrix

| Viewport | Width x Height | Routes Checked | Horizontal Overflows | Status |
| --- | --- | --- | --- | --- |
| Mobile (Small) | `375 x 812` | 12 routes (`/simulator` .. `/settings`) | 0 | **PASS** |
| Mobile (Standard) | `390 x 844` | 12 routes | 0 | **PASS** |
| Tablet | `768 x 1024` | 12 routes | 0 | **PASS** |
| Laptop | `1366 x 768` | 12 routes | 0 | **PASS** |
| Desktop | `1920 x 1080` | 12 routes | 0 | **PASS** |

All 12 audited routes rendered with `scrollWidth <= clientWidth` across all 5 screen sizes.

---

## 2. Accessibility Findings

| ID | Severity | Finding | Affected Routes | Recommended Fix |
| --- | --- | --- | --- | --- |
| UX-01 | **LOW** | Skipped heading level (`h1 -> h3` without `h2`) | All 12 audited routes (`/simulator`, `/demo-businesses`, `/businesses`, `/campaigns`, `/analytics/overview`, `/experiments`, `/ai-analyst/*`, `/settings`) | Update `CardTitle` (`apps/web/src/components/ui/card.tsx`) or section headings to render `h2` under page `h1`, or pass `as="h2"`. |
| UX-02 | **LOW** | Unlabeled search `<input placeholder="Search campaigns...">` | `/campaigns` | Add `aria-label="Search campaigns"` or a visually hidden `<label>` (`sr-only`). |
| UX-03 | **LOW** | Icon-only `<button>` without accessible name | `/ai-analyst/reports` | Add `aria-label` (e.g., `aria-label="Print report"` or action label) to icon-only buttons. |

---

## 3. Confirmed UX & Accessibility Strengths
- `<html lang="en">` and `<main>` landmark are present on all audited routes.
- Every audited route has exactly one `<h1>` heading.
- All `<img>` elements have `alt` attributes.
- Loading, empty, and error/AI-unavailable states are explicitly surfaced across Simulator, Campaigns, Analytics, Experiments, and AI Analyst pages.
- **Manual checks remaining:** Screen-reader announcement verification for dynamic toast/error banners and automated WCAG contrast ratio scanning on muted badge/text pairs.
