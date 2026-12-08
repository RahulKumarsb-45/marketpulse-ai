import 'dotenv/config';
import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/lib/prisma';

const app = createApp();

describe('MarketPulse AI — Phase 3 Campaign Management, Performance & Security Tests', () => {
  const userA = {
    name: 'Phase3 Owner A',
    email: `p3.a.${Date.now()}@marketpulse.test`,
    password: 'StrongPassword123!',
  };
  const userB = {
    name: 'Phase3 Intruder B',
    email: `p3.b.${Date.now()}@marketpulse.test`,
    password: 'StrongPassword123!',
  };

  let agentA: ReturnType<typeof request.agent>;
  let agentB: ReturnType<typeof request.agent>;
  let workspaceAId = '';
  let workspaceBId = '';
  let businessAId = '';
  let businessBId = '';
  let productAId = '';
  let campaign1Id = '';
  let campaign2Id = '';
  let record1Id = '';

  beforeAll(async () => {
    agentA = request.agent(app);
    agentB = request.agent(app);
    await prisma.$connect();

    await agentA.post('/api/auth/register').send(userA);
    await agentB.post('/api/auth/register').send(userB);

    const wsA = await agentA.post('/api/workspaces').send({
      name: 'P3 Workspace A',
      type: 'INDIVIDUAL',
    });
    workspaceAId = wsA.body.workspace.id;

    const wsB = await agentB.post('/api/workspaces').send({
      name: 'P3 Workspace B',
      type: 'INDIVIDUAL',
    });
    workspaceBId = wsB.body.workspace.id;

    const bizA = await agentA
      .post(`/api/workspaces/${workspaceAId}/businesses`)
      .send({
        name: 'P3 Apparel A',
        industry: 'Clothing and Fashion',
        country: 'India',
        currency: 'INR',
        timezone: 'Asia/Kolkata',
      });
    businessAId = bizA.body.business.id;

    const bizB = await agentB
      .post(`/api/workspaces/${workspaceBId}/businesses`)
      .send({
        name: 'P3 Retail B',
        industry: 'Local Retail',
        country: 'India',
        currency: 'INR',
        timezone: 'Asia/Kolkata',
      });
    businessBId = bizB.body.business.id;

    const prodA = await agentA.post(`/api/businesses/${businessAId}/products`).send({
      name: 'Festive Saree',
      type: 'PRODUCT',
      sellingPrice: '2499.00',
      currency: 'INR',
      basicCost: '1000.00',
    });
    productAId = prodA.body.product.id;
  });

  afterAll(async () => {
    const users = await prisma.user.findMany({
      where: { email: { in: [userA.email.toLowerCase(), userB.email.toLowerCase()] } },
      select: { id: true },
    });
    const userIds = users.map((u) => u.id);

    if (userIds.length > 0) {
      await prisma.campaign.deleteMany({
        where: { workspaceId: { in: [workspaceAId, workspaceBId].filter(Boolean) } },
      });
      await prisma.auditLog.deleteMany({ where: { actorId: { in: userIds } } });
      await prisma.product.deleteMany({
        where: { businessId: { in: [businessAId, businessBId].filter(Boolean) } },
      });
      await prisma.business.deleteMany({
        where: { id: { in: [businessAId, businessBId].filter(Boolean) } },
      });
      await prisma.workspace.deleteMany({ where: { ownerId: { in: userIds } } });
      await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    }

    await prisma.$disconnect();
  });

  it('rejects creating a campaign with another workspace business', async () => {
    const res = await agentA.post('/api/campaigns').send({
      workspaceId: workspaceAId,
      businessId: businessBId,
      name: 'Cross-Tenant Campaign',
      objective: 'Lead Generation',
      channel: 'Instagram Ads',
      campaignType: 'Paid Advertising',
      startDate: '2026-12-01',
      endDate: '2026-12-31',
      totalBudget: '50000.00',
      status: 'DRAFT',
    });
    expect(res.status).toBe(400);
  });

  it('creates campaigns and records CAMPAIGN_CREATED activity', async () => {
    const res1 = await agentA.post('/api/campaigns').send({
      workspaceId: workspaceAId,
      businessId: businessAId,
      productId: productAId,
      name: 'Winter Saree Launch',
      objective: 'Sales and Conversions',
      channel: 'Instagram Ads',
      campaignType: 'Paid Advertising',
      startDate: '2026-12-01',
      endDate: '2026-12-31',
      totalBudget: '50000.00',
      dailyBudget: '2000.00',
      status: 'DRAFT',
    });
    expect(res1.status).toBe(201);
    campaign1Id = res1.body.campaign.id;

    const res2 = await agentA.post('/api/campaigns').send({
      workspaceId: workspaceAId,
      businessId: businessAId,
      productId: productAId,
      name: 'Search Intent Capture',
      objective: 'Lead Generation',
      channel: 'Google Search Ads',
      campaignType: 'Paid Advertising',
      startDate: '2026-12-01',
      endDate: '2026-12-31',
      totalBudget: '40000.00',
      status: 'ACTIVE',
    });
    expect(res2.status).toBe(201);
    campaign2Id = res2.body.campaign.id;

    const detail = await agentA.get(`/api/campaigns/${campaign1Id}`);
    expect(detail.status).toBe(200);
    expect(detail.body.activities[0].eventType).toBe('CAMPAIGN_CREATED');
  });

  it('enforces lifecycle transitions and logs status and budget changes', async () => {
    // Invalid: DRAFT -> COMPLETED
    const badTrans = await agentA
      .post(`/api/campaigns/${campaign1Id}/status`)
      .send({ status: 'COMPLETED' });
    expect(badTrans.status).toBe(400);

    // Valid: DRAFT -> ACTIVE
    const okTrans = await agentA
      .post(`/api/campaigns/${campaign1Id}/status`)
      .send({ status: 'ACTIVE' });
    expect(okTrans.status).toBe(200);
    expect(okTrans.body.campaign.status).toBe('ACTIVE');

    // Update budget
    const budgetRes = await agentA
      .patch(`/api/campaigns/${campaign1Id}`)
      .send({ totalBudget: '60000.00' });
    expect(budgetRes.status).toBe(200);

    const detail = await agentA.get(`/api/campaigns/${campaign1Id}`);
    const eventTypes = detail.body.activities.map(
      (a: { eventType: string }) => a.eventType,
    );
    expect(eventTypes).toContain('CAMPAIGN_ACTIVATED');
    expect(eventTypes).toContain('BUDGET_CHANGED');
  });

  it('adds daily performance records, prevents duplicates, and calculates analytics', async () => {
    const addRes = await agentA
      .post(`/api/campaigns/${campaign1Id}/performance`)
      .send({
        reportDate: '2026-12-05',
        source: 'MANUAL',
        impressions: 10000,
        reach: 8000,
        clicks: 250,
        websiteVisits: 220,
        leads: 25,
        qualifiedLeads: 15,
        customers: 5,
        conversions: 10,
        revenue: '12495.00',
        actualSpend: '5000.00',
      });
    expect(addRes.status).toBe(201);
    record1Id = addRes.body.record.id;

    // Duplicate same date + source -> 409
    const dupRes = await agentA
      .post(`/api/campaigns/${campaign1Id}/performance`)
      .send({
        reportDate: '2026-12-05',
        source: 'MANUAL',
        impressions: 100,
        reach: 100,
        clicks: 10,
        websiteVisits: 10,
        leads: 1,
        qualifiedLeads: 1,
        customers: 1,
        conversions: 1,
        revenue: '1000.00',
        actualSpend: '500.00',
      });
    expect(dupRes.status).toBe(409);

    // Edit existing record
    const editRes = await agentA
      .patch(`/api/campaigns/${campaign1Id}/performance/${record1Id}`)
      .send({ actualSpend: '6000.00' });
    expect(editRes.status).toBe(200);

    const analyticsRes = await agentA.get(`/api/campaigns/${campaign1Id}/analytics`);
    expect(analyticsRes.status).toBe(200);
    expect(analyticsRes.body.metrics.actualSpend).toBe('6000.00');
    expect(analyticsRes.body.metrics.ctrPct).toBe('2.50');
    expect(analyticsRes.body.metrics.profitabilityAvailable).toBe(true);
  });

  it('validates CSV import preview, rejects bad rows, imports valid rows, and exports CSV', async () => {
    const csvWithErrors = [
      'reportDate,impressions,reach,clicks,websiteVisits,leads,qualifiedLeads,customers,conversions,revenue,actualSpend',
      '2026-12-06,5000,4000,150,140,15,10,4,6,9996.00,3000.00',
      'invalid-date,5000,4000,150,140,15,10,4,6,9996.00,3000.00',
    ].join('\n');

    const previewRes = await agentA
      .post(`/api/campaigns/${campaign1Id}/performance/import`)
      .send({ fileName: 'dec.csv', csvText: csvWithErrors, confirm: false });
    expect(previewRes.status).toBe(200);
    expect(previewRes.body.importResult.validRowsCount).toBe(1);
    expect(previewRes.body.importResult.invalidRowsCount).toBe(1);

    const confirmRes = await agentA
      .post(`/api/campaigns/${campaign1Id}/performance/import`)
      .send({ fileName: 'dec.csv', csvText: csvWithErrors, confirm: true });
    expect(confirmRes.status).toBe(200);
    expect(confirmRes.body.importResult.importedCount).toBe(1);

    const exportRes = await agentA.get(`/api/campaigns/${campaign1Id}/performance/export`);
    expect(exportRes.status).toBe(200);
    expect(exportRes.text).toContain('2026-12-05');
    expect(exportRes.text).toContain('2026-12-06');
  });

  it('compares multiple campaigns and prevents deleting campaigns with performance records', async () => {
    const compareRes = await agentA.get(
      `/api/campaigns/compare?workspaceId=${workspaceAId}&campaignIds=${campaign1Id},${campaign2Id}`,
    );
    expect(compareRes.status).toBe(200);
    expect(compareRes.body.campaigns).toHaveLength(2);

    const delConflict = await agentA.delete(`/api/campaigns/${campaign1Id}`);
    expect(delConflict.status).toBe(409);
  });

  it('blocks cross-workspace access to campaigns, performance, import, and export', async () => {
    expect((await agentB.get(`/api/campaigns/${campaign1Id}`)).status).toBe(403);
    expect(
      (
        await agentB
          .patch(`/api/campaigns/${campaign1Id}`)
          .send({ name: 'Hijacked' })
      ).status,
    ).toBe(403);
    expect((await agentB.delete(`/api/campaigns/${campaign1Id}`)).status).toBe(403);
    expect(
      (
        await agentB
          .post(`/api/campaigns/${campaign1Id}/status`)
          .send({ status: 'PAUSED' })
      ).status,
    ).toBe(403);
    expect(
      (await agentB.get(`/api/campaigns/${campaign1Id}/performance/export`)).status,
    ).toBe(403);
  });
});
