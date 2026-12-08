# Demo Business Profiles Documentation

**Disclaimer:** `DEMO DATA — FICTIONAL BUSINESS — NOT REAL CUSTOMER DATA`

All five demo profiles are stored in the `DemoBusinessProfile` table via `apps/api/prisma/seed.ts` and generated from `apps/api/src/services/demo-profiles.data.ts` using `runMarketingSimulation(...)` so that every channel breakdown, funnel metric, revenue figure, gross profit, contribution, CAC, ROAS, and ROI is mathematically consistent.

---

## Five Fictional Profiles

| Slug | Business Name | Category | Example Offering | Selling Price | Variable Cost | Illustrative Budget |
| --- | --- | --- | --- | --- | --- | --- |
| `rangriti-fashion-house` | Rangriti Fashion House | Clothing & Fashion | Designer Saree | ₹2,499.00 | ₹1,450.00 | ₹120,000.00 |
| `brightpath-academy` | BrightPath Academy | Education & Coaching | Competitive Exam Preparation Course | ₹8,999.00 | ₹2,500.00 | ₹180,000.00 |
| `futurebridge-education-campus` | FutureBridge Education Campus | School & University | Annual Admission Program | ₹45,000.00 | ₹20,000.00 | ₹300,000.00 |
| `celebrationcraft-events` | CelebrationCraft Events | Wedding & Events | Wedding Planning Package | ₹250,000.00 | ₹160,000.00 | ₹150,000.00 |
| `dailyneeds-mart` | DailyNeeds Mart | Local Retail | Monthly Household Essentials Basket | ₹1,499.00 | ₹1,050.00 | ₹60,000.00 |

## Limitations

- Values are illustrative assumptions for exploring MarketPulse AI, not real customer data or industry benchmarks.
- Demo dashboards do not connect to live Google Ads, Meta Ads, or any external advertising platform.
