import 'dotenv/config';
import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/lib/prisma';

const app = createApp();

describe('MarketPulse AI — Phase 4 Analytics API & Security Integration Tests', () => {
  const userA = {
    name: 'Phase4 Owner A',
    email: `p4.a.${Date.now()}@marketpulse.test`,
    password: 'StrongPassword123!',
  };
  const userB = {
    name: 'Phase4 Intruder B',
    email: `p4.b.${Date.now()}@marketpulse.test`,
    password: 'StrongPassword123!',
  };

  let agentA: ReturnType<typeof request.agent>;
  let agentB: ReturnType<typeof request.agent>;
  let workspaceAId = '';
  let businessAId = '';
  let productAId = '';
  let campaign1Id = '';
  let campaign2Id = '';

  beforeAll(async () => {
    agentA = request.agent(app);
    agentB = request.agent(app);
    await prisma.$connect();

    await agentA.post('/api/auth/register').send(userA);
    await agentB.post('/api/auth/register').send(userB);

    const wsA = await agentA.post('/api/workspaces').send({
      name: 'P4 Analytics Workspace',
      type: 'INDIVIDUAL',
    });
    workspaceAId = wsA.body.workspace.id;

    const bizA = await agentA
      .post(`/api/workspaces/${workspaceAId}/businesses`)
      .send({
        name: 'P4 Brand Studio',
        industry: 'Clothing and Fashion',
        country: 'India',
        currency: 'INR',
        timezone: 'Asia/Kolkata',
      });
    businessAId = bizA.body.business.id;

    const prodA = await agentA.post(`/api/businesses/${businessAId}/products`).send({
      name: 'Silk Kurta',
      type: 'PRODUCT',
      sellingPrice: '2000.00',
      currency: 'INR',
      basicCost: '800.00',
    });
    productAId = prodA.body.product.id;

    const camp1 = await agentA.post('/api/campaigns').send({
      workspaceId: workspaceAId,
      businessId: businessAId,
      productId: productAId,
      name: 'P4 Insta Campaign',
      objective: 'Sales and Conversions',
      channel: 'Instagram Ads',
      campaignType: 'Paid Advertising',
      startDate: '2026-12-01',
      endDate: '2026-12-31',
      totalBudget: '20000.00',
      status: 'ACTIVE',
    });
    campaign1Id = camp1.body.campaign.id;

    const camp2 = await agentA.post('/api/campaigns').send({
      workspaceId: workspaceAId,
      businessId: businessAId,
      name: 'P4 Search No-Cost',
      objective: 'Lead Generation',
      channel: 'Google Search Ads',
      campaignType: 'Paid Advertising',
      startDate: '2026-12-01',
      endDate: '2026-12-31',
      totalBudget: '15000.00',
      status: 'ACTIVE',
    });
    campaign2Id = camp2.body.campaign.id;

    // Add performance in current window (2026-12-05) and previous window (2026-11-20)
    await agentA.post(`/api/campaigns/${campaign1Id}/performance`).send({
      reportDate: '2026-12-05',
      impressions: 10000,
      reach: 8000,
      clicks: 400,
      websiteVisits: 350,
      leads: 40,
      qualifiedLeads: 20,
      customers: 5,
      conversions: 5,
      revenue: '10000.00',
      actualSpend: '2500.00',
    });

    await agentA.post(`/api/campaigns/${campaign1Id}/performance`).send({
      reportDate: '2026-11-20',
      impressions: 5000,
      reach: 4000,
      clicks: 200,
      websiteVisits: 180,
      leads: 20,
      qualifiedLeads: 10,
      customers: 2,
      conversions: 2,
      revenue: '4000.00',
      actualSpend: '1500.00',
    });

    await agentA.post(`/api/campaigns/${campaign2Id}/performance`).send({
      reportDate: '2026-12-06',
      impressions: 5000,
      reach: 4000,
      clicks: 100,
      websiteVisits: 90,
      leads: 10,
      qualifiedLeads: 5,
      customers: 2,
      conversions: 2,
      revenue: '4000.00',
      actualSpend: '1500.00',
    });
  });

  afterAll(async () => {
    const users = await prisma.user.findMany({
      where: { email: { in: [userA.email.toLowerCase(), userB.email.toLowerCase()] } },
      select: { id: true },
    });
    const userIds = users.map((u) => u.id);

    if (userIds.length > 0) {
      await prisma.campaign.deleteMany({
        where: { workspaceId: workspaceAId },
      });
      await prisma.auditLog.deleteMany({ where: { actorId: { in: userIds } } });
      await prisma.product.deleteMany({ where: { businessId: businessAId } });
      await prisma.business.deleteMany({ where: { id: businessAId } });
      await prisma.workspace.deleteMany({ where: { ownerId: { in: userIds } } });
      await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    }

    await prisma.$disconnect();
  });

  it('denies unauthenticated and cross-workspace access to analytics endpoints', async () => {
    expect((await request(app).get(`/api/analytics/overview?workspaceId=${workspaceAId}`)).status).toBe(401);
    expect((await agentB.get(`/api/analytics/overview?workspaceId=${workspaceAId}`)).status).toBe(403);
    expect((await agentB.get(`/api/analytics/channels?workspaceId=${workspaceAId}`)).status).toBe(403);
    expect((await agentB.get(`/api/analytics/profitability?workspaceId=${workspaceAId}`)).status).toBe(403);
    expect((await agentB.get(`/api/analytics/export?workspaceId=${workspaceAId}&type=overview`)).status).toBe(403);
  });

  it('computes overview, channel, funnel, revenue, profitability, and trends with date & channel filters', async () => {
    const dateRange = 'preset=custom&startDate=2026-12-01&endDate=2026-12-10';

    const ovRes = await agentA.get(
      `/api/analytics/overview?workspaceId=${workspaceAId}&${dateRange}`,
    );
    expect(ovRes.status).toBe(200);
    expect(ovRes.body.summary.totalSpend).toBe('4000.00');
    expect(ovRes.body.summary.revenue).toBe('14000.00');
    expect(ovRes.body.summary.clicks).toBe(500);
    // campaign2 has no product cost -> aggregate profitability marked unavailable
    expect(ovRes.body.summary.profitabilityAvailable).toBe(false);

    // Filter to Instagram Ads only (which HAS product cost!)
    const instaRes = await agentA.get(
      `/api/analytics/profitability?workspaceId=${workspaceAId}&${dateRange}&channel=Instagram%20Ads`,
    );
    expect(instaRes.status).toBe(200);
    expect(instaRes.body.summary.profitabilityAvailable).toBe(true);
    expect(instaRes.body.summary.cogs).toBe('4000.00'); // 5 * 800
    expect(instaRes.body.summary.grossProfit).toBe('6000.00'); // 10000 - 4000
    expect(instaRes.body.summary.marketingContribution).toBe('3500.00'); // 6000 - 2500
    expect(instaRes.body.profitableCampaigns).toHaveLength(1);

    // Revenue growth vs previous period (10 days: 2026-11-21 to 2026-11-30 vs 2026-11-15..2026-12-05)
    const revRes = await agentA.get(
      `/api/analytics/revenue?workspaceId=${workspaceAId}&preset=custom&startDate=2026-12-01&endDate=2026-12-15`,
    );
    expect(revRes.status).toBe(200);
    expect(revRes.body.totalRevenue).toBe('14000.00');
    expect(revRes.body.previousPeriodRevenue).toBe('4000.00');
    expect(revRes.body.revenueGrowthPct).toBe('250.00');

    // Funnel
    const funnelRes = await agentA.get(
      `/api/analytics/funnel?workspaceId=${workspaceAId}&${dateRange}`,
    );
    expect(funnelRes.status).toBe(200);
    expect(funnelRes.body.overall.stages[0].count).toBe(15000);
    expect(funnelRes.body.overall.stages[1].count).toBe(500);

    // Trends
    const trendsRes = await agentA.get(
      `/api/analytics/trends?workspaceId=${workspaceAId}&${dateRange}&granularity=daily`,
    );
    expect(trendsRes.status).toBe(200);
    expect(trendsRes.body.series).toHaveLength(2);
  });

  it('rejects invalid custom date range and exports CSV reports', async () => {
    const badDate = await agentA.get(
      `/api/analytics/overview?workspaceId=${workspaceAId}&preset=custom&startDate=2026-12-10&endDate=2026-12-01`,
    );
    expect(badDate.status).toBe(400);

    const exportRes = await agentA.get(
      `/api/analytics/export?workspaceId=${workspaceAId}&type=channels&preset=custom&startDate=2026-12-01&endDate=2026-12-10`,
    );
    expect(exportRes.status).toBe(200);
    expect(exportRes.text).toContain('Instagram Ads');
    expect(exportRes.text).toContain('Google Search Ads');
  });

  it('keeps demo business analytics isolated from real workspace data', async () => {
    const demoRes = await request(app).get('/api/analytics/demo-businesses');
    expect(demoRes.status).toBe(200);
    expect(demoRes.body.disclaimer).toBe(
      'DEMO DATA — FICTIONAL BUSINESS — NOT REAL CUSTOMER DATA',
    );
    expect(demoRes.body.businesses).toHaveLength(5);
  });
});
