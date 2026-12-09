# MarketPulse AI — Final UI/UX Audit & Product Experience Review

**Audit Date:** 2026-12-08  
**Scope:** Full frontend audit across 12 product areas and 7 viewports (`360px`, `375px`, `390px`, `768px`, `1024px`, `1366px`, `1920px`).  
**Design Constraint:** Preserve the existing blue-and-white SaaS visual identity, typography, card system, buttons, and form styling.

---

## 1. Page-Wise Audit (12 Product Areas)

| # | Area / Route | Visual & Functional State | Key Findings |
| --- | --- | --- | --- |
| 1 | **Public Home & Navigation** (`/`, `PublicShell`) | Clean blue/white header; CTA to Simulator, Demo, Sign In, Get Started | `13px` horizontal overflow at `360px` (`scrollWidth: 373`). |
| 2 | **Investment Simulator** (`/simulator`, `/simulator/share/[shareToken]`) | Functional 8-channel calculator, 3 scenarios, optimizer, CSV/share | Zero overflow at `360px–1920px`; works cleanly on mobile/tablet. |
| 3 | **Demo Businesses** (`/demo-businesses`, `/demo-businesses/[slug]`) | Clear fictional disclaimer and isolated 5-business showcase | Zero overflow; fictional labeling preserved and prominent. |
| 4 | **Workspace Management** (`/workspaces`, `/workspaces/new`) | Workspace list, switcher, and creation form | `13px` horizontal overflow at `360px` (`scrollWidth: 373`); zero-workspace users who leave `/workspaces/new` hit disconnected empty states across app pages. |
| 5 | **Business Management** (`/businesses`, `/businesses/[id]`, `/products`) | Clean CRUD cards, decimal pricing, empty state with `Create Workspace` / `Add Business` CTA | Needs onboarding progress banner guiding Business -> Product -> Campaign. |
| 6 | **Analytics & BI** (`/analytics/overview`, `/channels`, `/funnel`, `/revenue`, `/profitability`, `/campaigns`, `/businesses`) | 16 KPI cards, bar charts, date/business filters, CSV export | **High:** Hardcoded `'INR'` currency in `analytics/overview/page.tsx:71`; `EmptyState` for 0 performance records lacks a `"Go to Campaigns"` CTA; sub-nav tabs clip off-screen at `360px–390px`. |
| 7 | **AI Marketing Analyst** (`/ai-analyst/overview`, `/chat`, `/recommendations`, `/reports`, `/history`) | Live Gemini (`gemini-3-flash-preview`), status badge, daily quota, grounded citations | **High:** `Run AI Campaign Diagnosis` disabled (`!activeWorkspace`) without inline explanation; hardcoded `'INR'` currency in `ai-analyst/overview/page.tsx:182-203`; sub-nav tabs clip at `360px–390px`; icon-only button on `/ai-analyst/reports` lacks `aria-label`. |
| 8 | **Experiment Lab** (`/experiments`, `/new`, `/[id]`, `/results`, `/compare`) | Clean variant builder, z-test/CI results, sample-size calculator, observational warnings | Zero overflow across all 7 viewports; benefits from onboarding CTA when 0 experiments exist. |
| 9 | **Campaign Management** (`/campaigns`, `/new`, `/[id]`, `/performance`) | Full lifecycle, daily performance entry, CSV import/export | Unlabeled search `<input placeholder="Search campaigns...">` on `/campaigns`; zero overflow. |
| 10 | **Campaign Comparison** (`/campaigns/compare`) | Multi-campaign side-by-side metrics | Zero overflow across all 7 viewports. |
| 11 | **Account Settings** (`/settings`) | Profile name update + password change with Zod validation | Missing dedicated Session / Sign Out card on `/settings` page itself (sign-out only in sidebar/header dropdown). |
| 12 | **Authentication Pages** (`/login`, `/register`) | Clean centered card layout, inline validation errors | `13px` horizontal overflow at `360px` (`scrollWidth: 373`). |

---

## 2. Critical UX Issues Investigated

1. **Users without workspaces see disconnected empty pages:** Verified on `/businesses`, `/campaigns`, `/analytics/overview`, `/experiments`, `/ai-analyst/overview`. While most show a `Create Workspace` link, `/ai-analyst/overview` leaves `Run AI Campaign Diagnosis` disabled without explaining why, and there is no persistent onboarding banner.
2. **Analytics shows no performance records for new users:** Verified on `/analytics/overview:84-89` — `EmptyState` displays `"No performance records in this period"` with **no CTA button** to create a campaign or log performance.
3. **AI Diagnosis button disabled without clear explanation:** Verified on `ai-analyst/overview/page.tsx:153` (`disabled={!activeWorkspace}`) — lacks an inline helper message explaining when a workspace, AI configuration, or performance data is needed.
4. **First-time users need guided onboarding:** No unified step-by-step progress indicator connects `Signup -> Workspace -> Business -> Product -> Campaign -> Performance -> Analytics -> AI Insights`.
5. **Sidebar mobile navigation:** `app-shell.tsx` `navItems` are out of workflow order (`Analytics` and `AI Analyst` appear before `Campaigns`), mobile `<nav>` lacks `overflow-y-auto` for short viewports, and mobile header omits the active workspace name.
6. **Account settings & logout experience:** `/settings` lacks a Session / Sign Out section; password change refreshes session cleanly but doesn't inform the user that other devices were signed out.
7. **Demo businesses fictional labeling:** Verified intact and clearly labeled (`PASS`).
8. **Investment Simulator mobile/tablet usability:** Verified `0` horizontal overflows across `360px–1920px` (`PASS`).

---

## 3. Functional, Responsive & Accessibility Issues Summary

- **Functional:**
  - `UX-FUNC-01 (High)`: `analytics/overview/page.tsx:71` and `ai-analyst/overview/page.tsx:182-203` hardcode `'INR'` instead of using the selected business's `currency` (or workspace `defaultCurrency`).
  - `UX-FUNC-02 (Medium)`: `EmptyState` on `/analytics/overview` lacks an actionable button (`Go to Campaigns`).
  - `UX-FUNC-03 (Medium)`: `Run AI Campaign Diagnosis` button (`ai-analyst/overview/page.tsx:153`) shows no explanation when disabled.
- **Responsive (`360px`, `375px`, `390px`, `768px`, `1024px`, `1366px`, `1920px`):**
  - `UX-RESP-01 (Medium)`: `13px` horizontal overflow at `360px` on `/`, `/login`, `/register`, and `/workspaces`.
  - `UX-RESP-02 (Medium)`: Sub-navigation tabs on `/analytics/*` (`Profitability`, `Campaigns & Acquisition`, `Businesses`) and `/ai-analyst/*` (`Recommendations`, `AI Reports`, `History & Usage`) clip past the right edge on `360px–390px` (need `overflow-x-auto` / wrapping flex container with `flex-wrap` or scrollable pill bar).
  - `UX-RESP-03 (Low)`: Mobile sidebar `<nav>` (`app-shell.tsx:201`) needs `overflow-y-auto` and mobile header should show an active workspace badge.
- **Accessibility:**
  - `UX-A11Y-01 (Low)`: Skipped heading level `h1 -> h3` across all pages (`CardTitle` renders `<h3>`).
  - `UX-A11Y-02 (Low)`: Unlabeled search input on `/campaigns`.
  - `UX-A11Y-03 (Low)`: Icon-only button on `/ai-analyst/reports` lacks `aria-label`.

---

## 4. Recommended First-Time User Journey (No Fake Data)

1. **Signup (`/register`)** -> auto-redirect to **Create Workspace (`/workspaces/new`)**.
2. **Persistent Onboarding Checklist Banner** (rendered inside `AppShell` or `/businesses` until completed/dismissed, driven by real workspace counts — zero fake records):
   1. `Create Workspace` -> `/workspaces/new`
   2. `Add Business` -> `/businesses/new`
   3. `Add Product / Service` -> `/businesses/[id]/products/new`
   4. `Launch Campaign` -> `/campaigns/new`
   5. `Log Performance` -> `/campaigns/[id]/performance`
   6. `Explore Analytics` -> `/analytics/overview`
   7. `Ask AI Analyst` -> `/ai-analyst/overview`
3. **Workflow-Ordered Sidebar (`AppShell`):**
   - **Workspace:** Workspaces, Businesses
   - **Marketing:** Campaigns, Compare Campaigns, Analytics & BI
   - **Intelligence:** Experiment Lab, AI Analyst
   - **Tools & Account:** Investment Simulator, Demo Businesses, Account Settings

---

## 5. Prioritized Improvements & Implementation Sequence

| Priority | ID | Improvement |
| --- | --- | --- |
| **High** | `UX-FUNC-01` | Replace hardcoded `'INR'` in `analytics/overview/page.tsx` and `ai-analyst/overview/page.tsx` with active business/workspace currency |
| **High** | `UX-FUNC-03` | Explain disabled `Run AI Campaign Diagnosis` state clearly when workspace/AI/data is missing |
| **High** | `UX-ONB-01` | Add real-data-driven Onboarding Checklist banner (`Workspace -> Business -> Product -> Campaign -> Performance -> Analytics -> AI`) |
| **Medium** | `UX-FUNC-02` | Add `"Go to Campaigns"` CTA to `/analytics/overview` empty state |
| **Medium** | `UX-RESP-01` | Fix `360px` horizontal overflow on `/`, `/login`, `/register`, `/workspaces` |
| **Medium** | `UX-RESP-02` | Make `/analytics/*` and `/ai-analyst/*` sub-nav tabs wrap or scroll cleanly on `360px–390px` |
| **Medium** | `UX-NAV-01` | Reorder `AppShell` sidebar into logical workflow groups, add `overflow-y-auto` on mobile drawer, and show active workspace on mobile header |
| **Medium** | `UX-SET-01` | Add Session / Sign Out card on `/settings` |
| **Low** | `UX-A11Y-01..03` | Fix `h1 -> h2` card headings, `/campaigns` search `aria-label`, and `/ai-analyst/reports` icon button `aria-label` |

**Proposed Sequence:**
1. Fix High-priority functional & currency issues (`UX-FUNC-01`, `UX-FUNC-03`, `UX-FUNC-02`).
2. Fix `360px–390px` responsive overflow & tab clipping (`UX-RESP-01`, `UX-RESP-02`).
3. Improve `AppShell` workflow navigation, mobile drawer scrolling, and `/settings` Sign Out card (`UX-NAV-01`, `UX-SET-01`).
4. Add real-data-driven Onboarding Checklist (`UX-ONB-01`) and Accessibility polish (`UX-A11Y-01..03`).
5. Re-run `typecheck`, `build`, `lint`, and Playwright E2E across all 7 viewports.
