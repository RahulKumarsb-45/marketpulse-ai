# MarketPulse AI — Dummy Test Data Specification

All QA test records use strictly fictional identities, `@example.com` email addresses, and the `TEST DATA -` prefix. Every test suite verifies ownership of created `userId` records (`email.endsWith('@example.com')`) before deleting child records and test users in `afterAll`.

## 1. Test Personas (`backend/tests/qa-end-to-end.integration.test.ts`)
1. **User A — Startup Owner**: `qa.startup.<runId>@example.com` (`TEST DATA - Aarav Startup`)
   - 1 Workspace (`TEST DATA - Startup Growth WS`, `INDIVIDUAL`)
   - 2 INR Businesses (`TEST DATA - Vastra Loom`, `TEST DATA - BrewCraft Roasters`)
   - Multiple products, 5 campaigns across `ACTIVE`, `COMPLETED`, `PAUSED`, `DRAFT`, zero-spend, and `INSTAGRAM_ADS`, `FACEBOOK_ADS`, `GOOGLE_SEARCH_ADS`, `SEO`, `WHATSAPP_MARKETING`
   - 1 Experiment (`TEST DATA - Saree Landing Page Test`)
2. **User B — Agency Owner**: `qa.agency.<runId>@example.com` (`TEST DATA - Maya Agency`)
   - 2 Workspaces (`TEST DATA - Agency India WS` in `INR`, `TEST DATA - Agency Global USD WS` in `USD`)
   - 3 Businesses (`TEST DATA - VoltEdge Audio`, `TEST DATA - PureGlow Botanicals`, `TEST DATA - SkillForge Academy`)
3. **User C — New User**: `qa.newuser.<runId>@example.com` (`TEST DATA - Kabir NewUser`)
   - 1 Empty Workspace (`TEST DATA - Empty Onboarding WS`), 0 businesses, 0 products, 0 campaigns (`hasData: false`, `averageCac: null`, `overallRoas: null`)
4. **User D — Restricted User**: `qa.restricted.<runId>@example.com` (`TEST DATA - Rhea Restricted`)
   - Zero membership in User A/B/C workspaces; used to verify `403` isolation across workspaces, businesses, products, campaigns, analytics, experiments, and AI endpoints.

## 2. Five Fictional Industries Covered
1. `Clothing and Fashion` — **TEST DATA - Vastra Loom** (Handloom Silk Saree: ₹2,499 selling price, ₹1,450 cost)
2. `Local Retail` (Food & Beverage) — **TEST DATA - BrewCraft Roasters** (Arabica Cold Brew Pack: ₹800 selling price, ₹300 cost)
3. `E-commerce` (Electronics) — **TEST DATA - VoltEdge Audio** (ANC Wireless Earbuds: ₹3,999 selling price, ₹1,800 cost)
4. `Other` (Beauty & Personal Care) — **TEST DATA - PureGlow Botanicals** (Vitamin C Serum: \$48 selling price, \$12 cost)
5. `Education` — **TEST DATA - SkillForge Academy**
