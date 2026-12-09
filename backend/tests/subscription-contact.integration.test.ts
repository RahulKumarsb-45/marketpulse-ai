import 'dotenv/config';
import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/lib/prisma';
import {
  type AIProvider,
  setAIProviderForTesting,
} from '../src/services/ai-provider';
import { assignUserPlanAdmin } from '../src/services/subscription.service';

const app = createApp();

describe('MarketPulse AI — Subscription Plans, Limits & Contact API Integration Tests', () => {
  const ts = Date.now();
  const userA = {
    name: 'Sub Tester A',
    email: `sub.a.${ts}@marketpulse.test`,
    password: 'StrongPassword123!',
  };
  const userB = {
    name: 'Sub Intruder B',
    email: `sub.b.${ts}@marketpulse.test`,
    password: 'StrongPassword123!',
  };

  let agentA: ReturnType<typeof request.agent>;
  let agentB: ReturnType<typeof request.agent>;
  let userAId = '';
  let workspaceAId = '';
  let businessA1Id = '';
  let productA1Id = '';
  const contactEmailsToClean: string[] = [];

  beforeAll(async () => {
    agentA = request.agent(app);
    agentB = request.agent(app);
    await prisma.$connect();

    const regA = await agentA.post('/api/auth/register').send(userA);
    expect(regA.status).toBe(201);
    userAId = regA.body.user.id;

    const regB = await agentB.post('/api/auth/register').send(userB);
    expect(regB.status).toBe(201);

    const wsRes = await agentA.post('/api/workspaces').send({
      name: `Sub Workspace ${ts}`,
      type: 'INDIVIDUAL',
    });
    expect(wsRes.status).toBe(201);
    workspaceAId = wsRes.body.workspace.id;
  });

  afterAll(async () => {
    setAIProviderForTesting(null);
    if (contactEmailsToClean.length > 0) {
      await prisma.contactSubmission.deleteMany({
        where: { email: { in: contactEmailsToClean } },
      });
    }
    const users = await prisma.user.findMany({
      where: { email: { in: [userA.email.toLowerCase(), userB.email.toLowerCase()] } },
      select: { id: true },
    });
    const ids = users.map((u) => u.id);
    if (ids.length > 0) {
      await prisma.auditLog.deleteMany({ where: { actorId: { in: ids } } });
      await prisma.experiment.deleteMany({ where: { workspace: { ownerId: { in: ids } } } });
      await prisma.product.deleteMany({ where: { business: { workspace: { ownerId: { in: ids } } } } });
      await prisma.business.deleteMany({ where: { workspace: { ownerId: { in: ids } } } });
      await prisma.workspace.deleteMany({ where: { ownerId: { in: ids } } });
      await prisma.user.deleteMany({ where: { id: { in: ids } } });
    }
    await prisma.$disconnect();
  });

  it('returns public plans with INR pricing, GST note, and unconfigured payment gateway', async () => {
    const res = await request(app).get('/api/subscriptions/plans');
    expect(res.status).toBe(200);
    expect(res.body.currency).toBe('INR');
    expect(res.body.paymentGateway.configured).toBe(false);
    expect(res.body.plans.map((p: { code: string }) => p.code)).toEqual([
      'FREE',
      'PRO',
      'MAX',
    ]);
  });

  it('assigns FREE plan on registration and blocks client-side plan tampering', async () => {
    const meRes = await agentA.get('/api/subscriptions/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.subscription.planCode).toBe('FREE');
    expect(meRes.body.limits.maxBusinesses).toBe(1);
    expect(meRes.body.limits.aiDailyLimit).toBe(3);
    expect(meRes.body.limits.monthlyExportLimit).toBe(5);
    expect(meRes.body.limits.maxActiveExperiments).toBe(1);

    const tamperRes = await agentA
      .patch('/api/subscriptions/me')
      .send({ planCode: 'MAX' });
    expect(tamperRes.status).toBe(403);

    const checkoutRes = await agentA
      .post('/api/subscriptions/checkout')
      .send({ planCode: 'PRO', billingPeriod: 'MONTHLY' });
    expect(checkoutRes.status).toBe(503);
    expect(checkoutRes.body.error.code).toBe('PAYMENT_GATEWAY_NOT_CONFIGURED');
  });

  it('enforces FREE (1), PRO (4), and MAX (unlimited) business profile limits and blocks cross-workspace access', async () => {
    // 1st business on FREE succeeds
    const b1 = await agentA.post(`/api/workspaces/${workspaceAId}/businesses`).send({
      name: 'Biz 1',
      industry: 'SaaS',
      country: 'India',
      currency: 'INR',
      timezone: 'Asia/Kolkata',
    });
    expect(b1.status).toBe(201);
    businessA1Id = b1.body.business.id;

    // 2nd business on FREE blocked with 403 PLAN_LIMIT_REACHED
    const b2Free = await agentA.post(`/api/workspaces/${workspaceAId}/businesses`).send({
      name: 'Biz 2 Blocked',
      industry: 'SaaS',
      country: 'India',
      currency: 'INR',
      timezone: 'Asia/Kolkata',
    });
    expect(b2Free.status).toBe(403);
    expect(b2Free.body.error.code).toBe('PLAN_LIMIT_REACHED');
    expect(b2Free.body.error.details.upgradeUrl).toBe('/pricing');

    // Cross-workspace creation blocked
    const crossWs = await agentB.post(`/api/workspaces/${workspaceAId}/businesses`).send({
      name: 'Intruder Biz',
      industry: 'SaaS',
      country: 'India',
      currency: 'INR',
      timezone: 'Asia/Kolkata',
    });
    expect(crossWs.status).toBe(403);

    // Upgrade to PRO -> allows up to 4 businesses, blocks 5th
    await assignUserPlanAdmin(userAId, 'PRO');
    for (const n of [2, 3, 4]) {
      const ok = await agentA.post(`/api/workspaces/${workspaceAId}/businesses`).send({
        name: `Biz ${n}`,
        industry: 'SaaS',
        country: 'India',
        currency: 'INR',
        timezone: 'Asia/Kolkata',
      });
      expect(ok.status).toBe(201);
    }
    const b5Pro = await agentA.post(`/api/workspaces/${workspaceAId}/businesses`).send({
      name: 'Biz 5 Blocked',
      industry: 'SaaS',
      country: 'India',
      currency: 'INR',
      timezone: 'Asia/Kolkata',
    });
    expect(b5Pro.status).toBe(403);
    expect(b5Pro.body.error.code).toBe('PLAN_LIMIT_REACHED');

    // Upgrade to MAX -> allows 5th+
    await assignUserPlanAdmin(userAId, 'MAX');
    const b5Max = await agentA.post(`/api/workspaces/${workspaceAId}/businesses`).send({
      name: 'Biz 5 Max',
      industry: 'SaaS',
      country: 'India',
      currency: 'INR',
      timezone: 'Asia/Kolkata',
    });
    expect(b5Max.status).toBe(201);

    // Reset back to FREE for subsequent quota tests
    await assignUserPlanAdmin(userAId, 'FREE');
  });

  it('enforces FREE plan AI daily limit (3), monthly export limit (5), and active experiment limit (1)', async () => {
    const prod = await agentA.post(`/api/businesses/${businessA1Id}/products`).send({
      name: 'Sub Test Product',
      type: 'PRODUCT',
      sellingPrice: '1000.00',
      currency: 'INR',
      basicCost: '400.00',
    });
    expect(prod.status).toBe(201);
    productA1Id = prod.body.product.id;

    // Active experiment limit: 1 allowed, 2nd blocked
    const exp1 = await agentA.post('/api/experiments').send({
      workspaceId: workspaceAId,
      businessId: businessA1Id,
      productId: productA1Id,
      name: 'Exp 1',
      objective: 'Increase Click-Through Rate',
      hypothesis: 'Variant B improves click-through rate.',
      primaryMetric: 'CTR',
      startDate: '2026-12-01',
      endDate: '2026-12-31',
      channel: 'Instagram Ads',
      experimentType: 'Ad Creative Test',
      confidenceLevel: 95,
    });
    expect(exp1.status).toBe(201);

    const exp2 = await agentA.post('/api/experiments').send({
      workspaceId: workspaceAId,
      businessId: businessA1Id,
      productId: productA1Id,
      name: 'Exp 2 Blocked',
      objective: 'Increase Click-Through Rate',
      hypothesis: 'Variant B improves click-through rate.',
      primaryMetric: 'CTR',
      startDate: '2026-12-01',
      endDate: '2026-12-31',
      channel: 'Instagram Ads',
      experimentType: 'Ad Creative Test',
      confidenceLevel: 95,
    });
    expect(exp2.status).toBe(403);
    expect(exp2.body.error.code).toBe('PLAN_LIMIT_REACHED');

    // Monthly export limit: 5 allowed, 6th blocked
    for (let i = 0; i < 5; i++) {
      const expCsv = await agentA.get(
        `/api/analytics/export?workspaceId=${workspaceAId}&type=overview`,
      );
      expect(expCsv.status).toBe(200);
    }
    const expCsv6 = await agentA.get(
      `/api/analytics/export?workspaceId=${workspaceAId}&type=overview`,
    );
    expect(expCsv6.status).toBe(403);
    expect(expCsv6.body.error.code).toBe('PLAN_LIMIT_REACHED');

    // AI daily limit on FREE: 3 allowed, 4th blocked with 429
    const mockProvider: AIProvider = {
      providerName: 'gemini',
      modelName: 'mock-test',
      isConfigured: () => true,
      generateStructured: async ({ schema }) => ({
        data: schema.parse({
          answer: 'Mocked grounded answer.',
          citedMetrics: [],
          assumptionsAndLimitations: ['Mock'],
          recommendedActions: ['Monitor ROAS'],
        }),
        usage: {
          promptTokens: 10,
          completionTokens: 10,
          totalTokens: 20,
        },
      }),
    };
    setAIProviderForTesting(mockProvider);

    for (let i = 0; i < 3; i++) {
      const aiRes = await agentA.post('/api/ai/chat').send({
        workspaceId: workspaceAId,
        message: `Question ${i + 1}`,
      });
      expect(aiRes.status).toBe(200);
    }
    const aiRes4 = await agentA.post('/api/ai/chat').send({
      workspaceId: workspaceAId,
      message: 'Question 4 blocked',
    });
    expect(aiRes4.status).toBe(429);
  });

  it('validates contact form submissions, blocks honeypot spam, and persists valid inquiries', async () => {
    const badRes = await request(app).post('/api/contact').send({
      fullName: 'A',
      email: 'not-an-email',
      subject: 'Hi',
      inquiryType: 'GENERAL',
      message: 'short',
    });
    expect(badRes.status).toBe(400);

    const spamRes = await request(app).post('/api/contact').send({
      fullName: 'Spam Bot',
      email: `spam.${ts}@example.com`,
      subject: 'Spam Subject',
      inquiryType: 'OTHER',
      message: 'This is a valid length message from a bot.',
      website: 'https://spam.example.com',
    });
    expect(spamRes.status).toBe(400);

    const contactEmail = `contact.${ts}@example.com`;
    contactEmailsToClean.push(contactEmail);
    const okRes = await request(app).post('/api/contact').send({
      fullName: 'Priya Sharma',
      email: contactEmail,
      subject: 'Pricing Inquiry',
      inquiryType: 'PRICING_SUBSCRIPTION',
      message: 'Interested in Pro plan GST invoicing details for our team.',
    });
    expect(okRes.status).toBe(201);
    expect(okRes.body.submission.status).toBe('RECEIVED');
  });
});
