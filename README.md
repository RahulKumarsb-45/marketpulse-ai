# MarketPulse AI

Marketing Intelligence, Investment Simulation, Experimentation, and Decision-Making Platform.

## Project Structure

Frontend and Backend are organized into independent top-level directories:

```text
Market Pulse AI/
├── backend/                 # Independent Express + TypeScript + Prisma + Gemini AI API
│   ├── prisma/              # Prisma schema, migrations, and seed script
│   ├── src/
│   │   ├── config/          # Environment validation & runtime config
│   │   ├── lib/             # Prisma client & typed HTTP errors
│   │   ├── middleware/      # Auth cookies, Zod validation, error handling
│   │   ├── routes/          # Express route handlers
│   │   ├── services/        # Business logic, analytics, statistics, AI analyst
│   │   └── validators/      # Zod request & AI output schemas
│   ├── tests/               # Jest unit & integration tests
│   └── .env.example         # Backend-only environment variables (DB, Session, Gemini)
├── frontend/                # Independent Next.js 15 + React 19 + Tailwind + Playwright App
│   ├── src/
│   │   ├── app/             # Next.js App Router pages
│   │   ├── components/      # Shared UI & layout components
│   │   ├── features/        # Domain feature modules
│   │   └── lib/             # Client API helpers, formatting, workspace context
│   ├── tests/               # Playwright E2E & responsive tests
│   └── .env.example         # Frontend-only environment variables
├── docs/                    # Architecture, Phase 0–6, API, DB, and Audit documentation
└── package.json             # Root npm workspaces (`backend`, `frontend`) + convenience scripts
```

## Implemented Scope (Phases 0–6)

- **Phase 1:** Cookie-based authentication, multi-tenant Workspaces, Business CRUD, Product/Service CRUD (`Decimal(14, 2)`), Audit Logging.
- **Phase 2:** Public Marketing Investment Simulator (`/simulator`) with 8 channels, 3 hypothetical scenarios, budget optimization assistant, CSV/print/share export, and 5 Fictional Demo Business Profiles (`/demo-businesses`).
- **Phase 3:** Campaign Management (`/campaigns`), lifecycle state machine, daily performance tracking (`/campaigns/[campaignId]/performance`), campaign dashboard & analytics, multi-campaign comparison (`/campaigns/compare`), activity timeline, and CSV import/export.
- **Phase 4:** Marketing Analytics & Business Intelligence (`/analytics/overview`, `/channels`, `/funnel`, `/revenue`, `/profitability`, `/campaigns`, `/businesses`) with global filters, period-over-period comparisons, time-series trends, and CSV report exports.
- **Phase 5:** Experiment Lab & A/B Testing (`/experiments`, `/experiments/new`, `/experiments/[id]`, `/results`, `/compare`) with two-proportion z-tests, confidence intervals, sample-size calculator, decision management, and 5 fictional demo experiments.
- **Phase 6:** Optional AI Marketing Analyst (`/ai-analyst/overview`, `/chat`, `/recommendations`, `/reports`, `/history`) with Gemini provider abstraction, grounded context sanitization, and graceful AI-disabled fallback.

## Technology Stack

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS
- **Backend:** Node.js, Express.js, TypeScript, Zod
- **Database:** PostgreSQL, Prisma ORM
- **Testing:** Jest, Supertest, Playwright

## Prerequisites

- Node.js `>= 20`
- PostgreSQL `>= 14`

## Installation

From the repository root:

```bash
npm install
```

## Environment Setup

1. **Backend (`backend/.env`):** Copy `backend/.env.example` to `backend/.env`. Set `DATABASE_URL`, a strong `SESSION_SECRET` (>= 32 chars), and optionally `GEMINI_API_KEY` (server-side only; never expose to the frontend).
2. **Frontend (`frontend/.env.local`):** Copy `frontend/.env.example` to `frontend/.env.local` if overriding `API_URL` (defaults to `http://localhost:4000`).

## Database Configuration & Migrations

```bash
cd backend
npm run db:generate
npm run db:migrate
npm run db:seed # optional
```

## Running Independently

### Backend (`http://localhost:4000`)
```bash
cd backend
npm run dev      # development
npm run build    # production TypeScript build
npm run start    # production server
```

### Frontend (`http://localhost:3000`)
```bash
cd frontend
npm run dev      # development
npm run build    # production Next.js build
npm run start    # production server
```

### Root Convenience Commands
```bash
npm run dev:api
npm run dev:web
npm run build
npm run typecheck
npm run lint
npm run test:api
npm run test:e2e
```
