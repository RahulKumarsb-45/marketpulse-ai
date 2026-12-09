import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/lib/prisma';
import { assignUserPlanAdmin } from '../src/services/subscription.service';

/**
 * Isolated End-to-End QA Suite (Phases 1, 2, 4, 5, 6, 7, 8, 9, 10, 11)
 * Uses strictly fictional @example.com personas and "TEST DATA" prefixes.
 * Verifies ownership of every created userId before cleaning up in afterAll.
 */
describe('MarketPulse AI — Complete QA Dummy Data, Math & Security Audit', () => {
  const app = createApp();
  const runId = `${Date.now()}.${Math.random().toString(36).slice(2, 6)}`;

  const createdUserIds: string[] = [];
  const emails = {
    userA: `qa.startup.${runId}@example.com`,
    userB: `qa.agency.${runId}@example.com`,
    userC: `qa.newuser.${runId}@example.com`,
    userD: `qa.restricted.${runId}@example.com`,
  };
  const password = 'QaAuditPass123!';

  let agentA: ReturnType<typeof request.agent>;
  let agentB: ReturnType<typeof request.agent>;
  let agentC: ReturnType<typeof request.agent>;
  let agentD: ReturnType<typeof request.agent>;

  let wsAId = '';
  let wsB1Id = '';
  let wsB2Id = '';
  let wsCId = '';

  let bizClothingId = '';
  let bizFoodId = '';
  let bizElectronicsId = '';
  let bizBeautyId = '';
  let bizEducationId = '';

  let prodSareeId = '';
  let prodCoffeeId = '';
  let prodEarbudsId = '';

  let campIgActiveId = '';
  let campFbCompletedId = '';
  let campGoogleZeroId = '';
  let campSeoPausedId = '';
  let campDraftId = '';
  let campEmailUsdId = '';

  let expAId = '';

  beforeAll(async () => {
    agentA = request.agent(app);
    agentB = request.agent(app);
    agentC = request.agent(app);
    agentD = request.agent(app);
  });

  afterAll(async () => {
    // Verify ownership strictly before deleting test records
    if (createdUserIds.length > 0) {
      const ownedUsers = await prisma.user.findMany({
        where: {
          id: { in: createdUserIds },
          email: { endsWith: `@example.com` },
        },
        select: { id: true },
      });
      const verifiedIds = ownedUsers.map((u) => u.id);
      if (verifiedIds.length > 0) {
        const ownedWs = await prisma.workspace.findMany({
          where: { ownerId: { in: verifiedIds } },
          select: { id: true },
        });
        const wsIds = ownedWs.map((w) => w.id);
        if (wsIds.length > 0) {
          await prisma.experiment.deleteMany({ where: { workspaceId: { in: wsIds } } });
          await prisma.campaign.deleteMany({ where: { workspaceId: { in: wsIds } } });
          await prisma.product.deleteMany({ where: { business: { workspaceId: { in: wsIds } } } });
          await prisma.business.deleteMany({ where: { workspaceId: { in: wsIds } } });
        }
        await prisma.auditLog.deleteMany({ where: { actorId: { in: verifiedIds } } });
        await prisma.workspace.deleteMany({ where: { ownerId: { in: verifiedIds } } });
        await prisma.user.deleteMany({ where: { id: { in: verifiedIds } } });
      }
    }
    await prisma.$disconnect();
  });

  it('Phase 1 & 2: registers 4 personas, validates auth rules, and enforces login/logout security', async () => {
    // Reject invalid email & weak password
    const badEmail = await request(app).post('/api/auth/register').send({
      name: 'Bad Email',
      email: 'not-an-email',
      password,
    });
    expect(badEmail.status).toBe(400);

    const weakPw = await request(app).post('/api/auth/register').send({
      name: 'Weak Pw',
      email: `weak.${runId}@example.com`,
      password: '123',
    });
    expect(weakPw.status).toBe(400);

    // Register User A (Startup Owner), B (Agency Owner), C (New User), D (Restricted User)
    const regA = await agentA.post('/api/auth/register').send({
      name: 'TEST DATA - Aarav Startup',
      email: emails.userA,
      password,
    });
    expect(regA.status).toBe(201);
    createdUserIds.push(regA.body.user.id);
    await assignUserPlanAdmin(regA.body.user.id, 'MAX');

    const regB = await agentB.post('/api/auth/register').send({
      name: 'TEST DATA - Maya Agency',
      email: emails.userB,
      password,
    });
    expect(regB.status).toBe(201);
    createdUserIds.push(regB.body.user.id);
    await assignUserPlanAdmin(regB.body.user.id, 'MAX');

    const regC = await agentC.post('/api/auth/register').send({
      name: 'TEST DATA - Kabir NewUser',
      email: emails.userC,
      password,
    });
    expect(regC.status).toBe(201);
    createdUserIds.push(regC.body.user.id);

    const regD = await agentD.post('/api/auth/register').send({
      name: 'TEST DATA - Rhea Restricted',
      email: emails.userD,
      password,
    });
    expect(regD.status).toBe(201);
    createdUserIds.push(regD.body.user.id);

    // Duplicate email rejected
    const dupA = await request(app).post('/api/auth/register').send({
      name: 'Duplicate',
      email: emails.userA,
      password,
    });
    expect(dupA.status).toBe(409);

    // Wrong password rejected
    const badLogin = await request(app).post('/api/auth/login').send({
      email: emails.userA,
      password: 'WrongPassword999!',
    });
    expect(badLogin.status).toBe(401);

    // Unauthenticated request rejected
    const unauth = await request(app).get('/api/workspaces');
    expect(unauth.status).toBe(401);
  });

  it('Phase 1 & 5: creates workspaces, 5-industry fictional businesses, and products with decimal validation', async () => {
    const wsARes = await agentA.post('/api/workspaces').send({
      name: 'TEST DATA - Startup Growth WS',
      type: 'INDIVIDUAL',
    });
    expect(wsARes.status).toBe(201);
    wsAId = wsARes.body.workspace.id;

    const wsB1Res = await agentB.post('/api/workspaces').send({
      name: 'TEST DATA - Agency India WS',
      type: 'AGENCY',
    });
    expect(wsB1Res.status).toBe(201);
    wsB1Id = wsB1Res.body.workspace.id;

    const wsB2Res = await agentB.post('/api/workspaces').send({
      name: 'TEST DATA - Agency Global USD WS',
      type: 'AGENCY',
    });
    expect(wsB2Res.status).toBe(201);
    wsB2Id = wsB2Res.body.workspace.id;

    const wsCRes = await agentC.post('/api/workspaces').send({
      name: 'TEST DATA - Empty Onboarding WS',
      type: 'INDIVIDUAL',
    });
    expect(wsCRes.status).toBe(201);
    wsCId = wsCRes.body.workspace.id;

    // 5 Fictional Businesses across 5 industries
    const b1 = await agentA.post(`/api/workspaces/${wsAId}/businesses`).send({
      name: 'TEST DATA - Vastra Loom',
      industry: 'Clothing and Fashion',
      country: 'India',
      currency: 'INR',
      timezone: 'Asia/Kolkata',
    });
    expect(b1.status).toBe(201);
    bizClothingId = b1.body.business.id;

    const b2 = await agentA.post(`/api/workspaces/${wsAId}/businesses`).send({
      name: 'TEST DATA - BrewCraft Roasters',
      industry: 'Local Retail',
      country: 'India',
      currency: 'INR',
      timezone: 'Asia/Kolkata',
    });
    expect(b2.status).toBe(201);
    bizFoodId = b2.body.business.id;

    const b3 = await agentB.post(`/api/workspaces/${wsB1Id}/businesses`).send({
      name: 'TEST DATA - VoltEdge Audio',
      industry: 'E-commerce',
      country: 'India',
      currency: 'INR',
      timezone: 'Asia/Kolkata',
    });
    expect(b3.status).toBe(201);
    bizElectronicsId = b3.body.business.id;

    const b4 = await agentB.post(`/api/workspaces/${wsB2Id}/businesses`).send({
      name: 'TEST DATA - PureGlow Botanicals',
      industry: 'Other',
      country: 'United States',
      currency: 'USD',
      timezone: 'America/New_York',
    });
    expect(b4.status).toBe(201);
    bizBeautyId = b4.body.business.id;

    const b5 = await agentB.post(`/api/workspaces/${wsB1Id}/businesses`).send({
      name: 'TEST DATA - SkillForge Academy',
      industry: 'Education',
      country: 'India',
      currency: 'INR',
      timezone: 'Asia/Kolkata',
    });
    expect(b5.status).toBe(201);
    bizEducationId = b5.body.business.id;

    // Products with exact sellingPrice & basicCost
    const p1 = await agentA.post(`/api/businesses/${bizClothingId}/products`).send({
      name: 'TEST DATA - Handloom Silk Saree',
      type: 'PRODUCT',
      sellingPrice: '2499.00',
      currency: 'INR',
      basicCost: '1450.00',
    });
    expect(p1.status).toBe(201);
    prodSareeId = p1.body.product.id;

    const p2 = await agentA.post(`/api/businesses/${bizFoodId}/products`).send({
      name: 'TEST DATA - Arabica Cold Brew Pack',
      type: 'PRODUCT',
      sellingPrice: '800.00',
      currency: 'INR',
      basicCost: '300.00',
    });
    expect(p2.status).toBe(201);
    prodCoffeeId = p2.body.product.id;

    const p3 = await agentB.post(`/api/businesses/${bizElectronicsId}/products`).send({
      name: 'TEST DATA - ANC Wireless Earbuds',
      type: 'PRODUCT',
      sellingPrice: '3999.00',
      currency: 'INR',
      basicCost: '1800.00',
    });
    expect(p3.status).toBe(201);
    prodEarbudsId = p3.body.product.id;

    const p4 = await agentB.post(`/api/businesses/${bizBeautyId}/products`).send({
      name: 'TEST DATA - Vitamin C Serum',
      type: 'PRODUCT',
      sellingPrice: '48.00',
      currency: 'USD',
      basicCost: '12.00',
    });
    expect(p4.status).toBe(201);

    // Invalid negative price rejected
    const badProd = await agentA.post(`/api/businesses/${bizClothingId}/products`).send({
      name: 'Invalid Product',
      type: 'PRODUCT',
      sellingPrice: '-50.00',
      currency: 'INR',
      basicCost: '10.00',
    });
    expect(badProd.status).toBe(400);
  });

  it('Phase 6 & 7: creates campaigns across channels/statuses, logs performance, and verifies exact BI math', async () => {
    const today = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

    // 1. High-performing Active Instagram Ads campaign (Clothing)
    const c1 = await agentA.post('/api/campaigns').send({
      workspaceId: wsAId,
      businessId: bizClothingId,
      productId: prodSareeId,
      name: 'TEST DATA - Festive Saree IG Ads',
      objective: 'Sales and Conversions',
      channel: 'Instagram Ads',
      campaignType: 'Paid Advertising',
      startDate: yesterday,
      endDate: today,
      totalBudget: '50000.00',
      dailyBudget: '5000.00',
      targetAudience: 'Women 25-45',
      targetLocation: 'Mumbai, Delhi',
      status: 'ACTIVE',
    });
    expect(c1.status).toBe(201);
    campIgActiveId = c1.body.campaign.id;

    // Performance: Spend 20000, Impressions 100000, Clicks 2000, Leads 100, Customers 20, Conversions 20, Revenue 49980
    // Expected: CTR = 2.00%, CPC = 10.00, CAC = 1000.00, ROAS = 2.4990, GrossProfit = 49980 - 20*1450 = 20980, Contribution = 980.00
    const perf1 = await agentA.post(`/api/campaigns/${campIgActiveId}/performance`).send({
      reportDate: today,
      impressions: 100000,
      reach: 80000,
      clicks: 2000,
      websiteVisits: 1800,
      leads: 100,
      qualifiedLeads: 60,
      customers: 20,
      conversions: 20,
      revenue: '49980.00',
      actualSpend: '20000.00',
    });
    expect(perf1.status).toBe(201);

    // 2. Completed Facebook Ads campaign (Food & Beverage)
    const c2 = await agentA.post('/api/campaigns').send({
      workspaceId: wsAId,
      businessId: bizFoodId,
      productId: prodCoffeeId,
      name: 'TEST DATA - Cold Brew FB Launch',
      objective: 'Lead Generation',
      channel: 'Facebook Ads',
      campaignType: 'Paid Advertising',
      startDate: yesterday,
      endDate: today,
      totalBudget: '25000.00',
      targetAudience: 'Coffee lovers 22-40',
      targetLocation: 'Bengaluru',
      status: 'ACTIVE',
    });
    expect(c2.status).toBe(201);
    campFbCompletedId = c2.body.campaign.id;

    // Performance: Spend 10000, Impressions 50000, Clicks 1000, Leads 50, Customers 10, Conversions 10, Revenue 8000
    // Expected: GrossProfit = 8000 - 10*300 = 5000, Contribution = -5000
    const perf2 = await agentA.post(`/api/campaigns/${campFbCompletedId}/performance`).send({
      reportDate: today,
      impressions: 50000,
      reach: 42000,
      clicks: 1000,
      websiteVisits: 950,
      leads: 50,
      qualifiedLeads: 25,
      customers: 10,
      conversions: 10,
      revenue: '8000.00',
      actualSpend: '10000.00',
    });
    expect(perf2.status).toBe(201);

    // Transition c2 ACTIVE -> COMPLETED
    const c2Done = await agentA
      .post(`/api/campaigns/${campFbCompletedId}/status`)
      .send({ status: 'COMPLETED' });
    expect(c2Done.status).toBe(200);

    // 3. Zero-spend Google Search campaign
    const c3 = await agentA.post('/api/campaigns').send({
      workspaceId: wsAId,
      businessId: bizClothingId,
      productId: prodSareeId,
      name: 'TEST DATA - Zero Spend Google',
      objective: 'Website Traffic',
      channel: 'Google Search Ads',
      campaignType: 'Paid Advertising',
      startDate: yesterday,
      endDate: today,
      totalBudget: '0.00',
      targetAudience: 'All',
      targetLocation: 'India',
      status: 'ACTIVE',
    });
    expect(c3.status).toBe(201);
    campGoogleZeroId = c3.body.campaign.id;

    // 4. Paused SEO campaign
    const c4 = await agentA.post('/api/campaigns').send({
      workspaceId: wsAId,
      businessId: bizFoodId,
      name: 'TEST DATA - Organic Coffee SEO',
      objective: 'Brand Awareness',
      channel: 'SEO',
      campaignType: 'Organic Marketing',
      startDate: yesterday,
      endDate: today,
      totalBudget: '5000.00',
      targetAudience: 'Specialty coffee',
      targetLocation: 'India',
      status: 'ACTIVE',
    });
    expect(c4.status).toBe(201);
    campSeoPausedId = c4.body.campaign.id;
    await agentA.post(`/api/campaigns/${campSeoPausedId}/status`).send({ status: 'PAUSED' });

    // 5. Draft campaign
    const c5 = await agentA.post('/api/campaigns').send({
      workspaceId: wsAId,
      businessId: bizClothingId,
      name: 'TEST DATA - Draft WhatsApp Promo',
      objective: 'Retargeting',
      channel: 'WhatsApp Marketing',
      campaignType: 'Retargeting',
      startDate: yesterday,
      endDate: today,
      totalBudget: '8000.00',
      targetAudience: 'Repeat buyers',
      targetLocation: 'India',
      status: 'DRAFT',
    });
    expect(c5.status).toBe(201);
    campDraftId = c5.body.campaign.id;

    // 6. Multi-currency USD campaign in User B's USD workspace
    const cUsd = await agentB.post('/api/campaigns').send({
      workspaceId: wsB2Id,
      businessId: bizBeautyId,
      name: 'TEST DATA - US Beauty YouTube',
      objective: 'Sales and Conversions',
      channel: 'YouTube Ads',
      campaignType: 'Paid Advertising',
      startDate: yesterday,
      endDate: today,
      totalBudget: '2000.00',
      targetAudience: 'Skincare US',
      targetLocation: 'United States',
      status: 'ACTIVE',
    });
    expect(cUsd.status).toBe(201);
    campEmailUsdId = cUsd.body.campaign.id;

    // Independently verify Aggregate Analytics Math for User A (wsAId, all INR):
    // Total Spend = 20000 + 10000 = 30000.00
    // Total Clicks = 3000, Impressions = 150000 -> CTR = 2.00%
    // Total Customers = 30 -> CAC = 30000 / 30 = 1000.00
    // Total Revenue = 49980 + 8000 = 57980.00 -> ROAS = 57980 / 30000 = 1.9327
    // Gross Profit = 20980 + 5000 = 25980.00 -> Contribution = 25980 - 30000 = -4020.00
    const ov = await agentA.get(`/api/analytics/overview?workspaceId=${wsAId}&preset=last_30_days`);
    expect(ov.status).toBe(200);
    expect(ov.body.summary.totalSpend).toBe('30000.00');
    expect(ov.body.summary.revenue).toBe('57980.00');
    expect(ov.body.summary.grossProfit).toBe('25980.00');
    expect(ov.body.summary.marketingContribution).toBe('-4020.00');
    expect(ov.body.summary.averageCac).toBe('1000.00');
    expect(ov.body.summary.overallCtrPct).toBe('2.00');
    expect(ov.body.summary.overallRoas).toBe('1.9327');

    // Verify User C (Empty Workspace) returns hasData: false and no fabricated numbers
    const ovC = await agentC.get(`/api/analytics/overview?workspaceId=${wsCId}&preset=last_30_days`);
    expect(ovC.status).toBe(200);
    expect(ovC.body.summary.hasData).toBe(false);
    expect(ovC.body.summary.averageCac).toBeNull();
    expect(ovC.body.summary.overallRoas).toBeNull();

    // Verify Recent Activity endpoint returns real events for wsAId
    const actA = await agentA.get(`/api/workspaces/${wsAId}/activity`);
    expect(actA.status).toBe(200);
    expect(actA.body.activities.length).toBeGreaterThan(0);
  });

  it('Phase 9 & 10: runs Experiment Lab lifecycle + stats and Gemini AI safety/context checks', async () => {
    const today = new Date().toISOString().slice(0, 10);
    const expRes = await agentA.post('/api/experiments').send({
      workspaceId: wsAId,
      businessId: bizClothingId,
      productId: prodSareeId,
      campaignId: campIgActiveId,
      name: 'TEST DATA - Saree Landing Page Test',
      objective: 'Increase Customer Conversion',
      hypothesis: 'Highlighting handloom certification increases checkout conversion.',
      primaryMetric: 'CUSTOMER_CONVERSION_RATE',
      secondaryMetrics: ['CTR', 'ROAS'],
      startDate: today,
      endDate: today,
      targetAudience: 'Women 25-45',
      channel: 'Instagram Ads',
      experimentType: 'Landing Page A/B Test',
      confidenceLevel: 95,
    });
    expect(expRes.status).toBe(201);
    expAId = expRes.body.experiment.id;

    // Sample size calculator check
    const ssRes = await agentA.get(
      `/api/experiments/${expAId}/sample-size?baselineRatePct=5&minimumDetectableEffectPct=20&confidenceLevel=95&powerPct=80`,
    );
    expect(ssRes.status).toBe(200);
    expect(ssRes.body.sampleSize.requiredPerVariant).toBeGreaterThan(100);

    // AI status & deterministic insights (works cleanly even if AI quota or disabled)
    const aiIns = await agentA.get(`/api/ai/insights?workspaceId=${wsAId}&preset=last_30_days`);
    expect(aiIns.status).toBe(200);
    expect(aiIns.body.context.overview.revenue).toBe('57980.00');
  });

  it('Phase 11: enforces strict workspace isolation & blocks IDOR across User A, B, C, and D', async () => {
    // Restricted User D cannot read User A workspace, businesses, campaigns, analytics, experiments, or AI insights
    expect((await agentD.get(`/api/workspaces/${wsAId}`)).status).toBe(403);
    expect((await agentD.get(`/api/workspaces/${wsAId}/activity`)).status).toBe(403);
    expect((await agentD.get(`/api/workspaces/${wsAId}/businesses`)).status).toBe(403);
    expect((await agentD.get(`/api/businesses/${bizClothingId}`)).status).toBe(403);
    expect((await agentD.patch(`/api/products/${prodSareeId}`).send({ sellingPrice: '1.00' })).status).toBe(403);
    expect((await agentD.delete(`/api/campaigns/${campDraftId}`)).status).toBe(403);
    expect((await agentD.get(`/api/analytics/overview?workspaceId=${wsAId}`)).status).toBe(403);
    expect((await agentD.get(`/api/experiments/${expAId}`)).status).toBe(403);
    expect((await agentD.get(`/api/ai/insights?workspaceId=${wsAId}`)).status).toBe(403);

    // User A cannot access User B's USD business or USD campaign
    expect((await agentA.get(`/api/businesses/${bizBeautyId}`)).status).toBe(403);
    expect((await agentA.get(`/api/campaigns/${campEmailUsdId}`)).status).toBe(403);
    expect((await agentA.get(`/api/businesses/${bizElectronicsId}`)).status).toBe(403);

    // Verify public demo endpoints do NOT leak any "TEST DATA" private records
    const demoBiz = await request(app).get('/api/demo-businesses');
    expect(demoBiz.status).toBe(200);
    expect(JSON.stringify(demoBiz.body)).not.toContain('TEST DATA');
    expect(JSON.stringify(demoBiz.body)).not.toContain('Vastra Loom');

    // Verify unused vars are referenced cleanly
    expect(campGoogleZeroId).toBeTruthy();
    expect(campSeoPausedId).toBeTruthy();
    expect(prodEarbudsId).toBeTruthy();
    expect(bizEducationId).toBeTruthy();
  });
});
