# MarketPulse AI — Public Access & Authentication Experience

## 1. Summary of Changes
This update refines the unauthenticated visitor experience and authentication screens so prospective users can freely explore MarketPulse AI's public tools before creating an account, while keeping all private workspace data strictly protected.

## 2. Authentication Pages (`/login`, `/register`)
- **Removed Back Button (`frontend/src/features/auth/auth-layout-card.tsx`)**:
  - Removed `<GlobalBackButton fallbackHref="/" />` from `AuthLayoutCard`, ensuring `/login` and `/register` display a clean, focused authentication card without a redundant Back button.
  - Preserved `BrandHomeLink` (clicking the MarketPulse AI logo/name navigates to `/`) and `ThemeToggle` (Light / Dark / System).
- **Authenticated App Pages Preserved (`frontend/src/components/layout/app-shell.tsx`)**:
  - `GlobalBackButton` remains active on authenticated application pages.

## 3. Public Navigation (`frontend/src/components/layout/public-shell.tsx`)
- Consistent public header across `/`, `/simulator`, `/demo-businesses`, and `/demo-businesses/[slug]`:
  - **MarketPulse AI logo** → `/`
  - **Investment Simulator** → `/simulator`
  - **Demo Businesses** → `/demo-businesses`
  - **Login** → `/login` (when unauthenticated)
  - **Create Account** → `/register` (when unauthenticated)
  - **Open Dashboard** → `/dashboard` (when authenticated)
- **Responsive Mobile Menu**:
  - On viewports below `md`, a collapsible hamburger navigation menu (`Open navigation menu` / `Close navigation menu`) presents `Investment Simulator`, `Demo Businesses`, `Login`, and `Create Account` (or `Open Dashboard`).
- **Dual Theme Support**:
  - Includes `ThemeToggle` and respects Light, Dark, and System themes.

## 4. Public Routes & Demo Data Labeling
- **`/` (Landing Page)**, **`/simulator` (Investment Simulator)**, **`/demo-businesses` (Demo Businesses Directory)**, and **`/demo-businesses/[slug]` (Demo Business Dashboard)** are all accessible without authentication.
- **Investment Simulator**: Visitors can enter product price/cost, budget, channel assumptions, and compare Conservative, Expected, and Optimistic scenarios without logging in.
- **Demo Businesses & Dashboards**: All 5 fictional demo business profiles and their read-only dashboards are publicly accessible and clearly labeled with `DEMO DATA` badges and the fictional-data disclaimer banner (`frontend/src/app/demo-businesses/page.tsx`, `frontend/src/app/demo-businesses/[slug]/page.tsx`).

## 5. Protected Workspace Isolation
- Private routes (`/dashboard`, `/workspaces`, `/businesses`, `/campaigns`, `/analytics`, `/experiments`, `/ai-analyst`, `/settings`) continue redirecting unauthenticated users to `/login` via `AppShell`.
- Backend API endpoints (`/api/workspaces`, `/api/businesses`, `/api/campaigns`, `/api/analytics/*`, `/api/experiments`, `/api/ai/*`) continue enforcing `requireAuth` and `assertWorkspaceMembership`, returning `401 Unauthorized` to unauthenticated requests.

## 6. Verification Results
- **TypeScript (`npm.cmd run typecheck`)**: Passed (backend & frontend, 0 errors).
- **ESLint (`npm.cmd run lint`)**: Passed (0 warnings or errors).
- **Frontend Production Build (`npm.cmd run build:web`)**: Passed (34/34 routes compiled).
- **Backend API Tests (`npm.cmd run test:api`)**: Passed (14/14 suites, 74/74 tests).
- **Playwright E2E (`npm.cmd run test:e2e`)**: Passed (26/26 tests across `desktop-chromium` and `mobile-chromium`, including `frontend/tests/public-access.e2e.spec.ts` and `frontend/tests/global-navigation.e2e.spec.ts`).
