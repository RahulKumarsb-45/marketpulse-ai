# Simulator Formulas & Calculation Methodology

**Engine Location:** `apps/api/src/services/simulation-engine.ts`  
**Precision:** All intermediate and final calculations use `Prisma.Decimal` (`decimal.js`), rounding only for presentation (`toFixed(2)` for currency/counts, `toFixed(4)` for ROAS).

---

## 1. Channel Traffic Models

1. **`CPC` Model** (Instagram Ads, Facebook Ads, Google Search Ads, Google Display Ads, YouTube Ads):
   - `Effective CPC = Estimated CPC × cpcMultiplier`
   - `Clicks = Allocated Budget / Effective CPC` (returns `0` if `Allocated Budget <= 0` or `Effective CPC <= 0`)

2. **`FIXED_TRAFFIC` Model** (SEO, and default for Influencer Marketing / WhatsApp Marketing):
   - Used where CPC is not meaningful (e.g., organic/content SEO investment or fixed-fee creator/broadcast reach).
   - `Visits (Clicks) = Estimated Visits × trafficMultiplier` (returns `0` if `Allocated Budget <= 0` or `Estimated Visits <= 0`)

---

## 2. Funnel & Financial Formulas

- `Effective Lead Conversion (%) = clamp(Lead Conversion Rate % × conversionMultiplier, 0, 100)`
- `Effective Lead-to-Customer (%) = clamp(Lead-to-Customer Rate % × conversionMultiplier, 0, 100)`
- `Leads = Clicks × (Effective Lead Conversion % / 100)`
- `Customers = Leads × (Effective Lead-to-Customer % / 100)`
- `Revenue = Customers × Selling Price`
- `COGS (Product/Delivery Cost) = Customers × Product Cost`
- `Gross Profit = Revenue - COGS`
- `Marketing Spend = Sum(Allocated Channel Budgets)`
- `Marketing Contribution = Gross Profit - Marketing Spend`
- `Cost Per Lead (CPL) = Marketing Spend / Leads` (`null` if `Leads <= 0` or `Spend <= 0`)
- `CAC = Marketing Spend / Customers` (`null` if `Customers <= 0` or `Spend <= 0`)
- `ROAS = Revenue / Marketing Spend` (`null` if `Spend <= 0`)
- `Marketing ROI (%) = (Marketing Contribution / Marketing Spend) × 100` (`null` if `Spend <= 0`)

---

## 3. Scenario Multipliers (Hypothetical)

Default configurable multipliers:
- **Conservative (Hypothetical):** `cpcMultiplier = 1.15`, `trafficMultiplier = 0.80`, `conversionMultiplier = 0.75`
- **Expected (Baseline Assumptions):** `cpcMultiplier = 1.00`, `trafficMultiplier = 1.00`, `conversionMultiplier = 1.00`
- **Optimistic (Hypothetical):** `cpcMultiplier = 0.90`, `trafficMultiplier = 1.20`, `conversionMultiplier = 1.25`

All scenario outputs are sensitivity analyses of user-entered assumptions and are never presented as guaranteed outcomes.

---

## 4. Budget Allocation Assistant

- Evaluates each selected channel's estimated ROAS under the current assumptions.
- Allocates a 10% diversification floor per selected channel and distributes the remaining budget proportionally to positive channel ROAS.
- Preserves the exact total allocated budget.
- Never mutates the user's budget automatically; requires explicit user confirmation ("Apply Suggested Allocation").
