import 'dotenv/config';
import request from 'supertest';
import { createApp } from '../src/app';
import { env } from '../src/config/env';
import { prisma } from '../src/lib/prisma';
import { assignUserPlanAdmin } from '../src/services/subscription.service';
import { buildSanitizedAnalyticsContext } from '../src/services/ai-context.service';
import { compareWorkspaceExperiments } from '../src/services/experiment.service';

const app = createApp();

describe('MarketPulse AI — Performance & Hardening Regression Tests (PERF-01, PERF-02, OPS-01)', () => {
  const ts = Date.now();
  const user = {
    name: 'Perf Auditor',
    email: `perf.${ts}@marketpulse.test`,
    password: 'StrongPassword123!',
  };

  let agent: ReturnType<typeof request.agent>;
  let userId = '';
  let workspaceId = '';
  let businessId = '';
  let productId = '';
  let exp1Id = '';
  let exp2Id = '';

  beforeAll(async () => {
    agent = request.agent(app);
    await prisma.$connect();

    const reg = await agent.post('/api/auth/register').send(user);
    userId = reg.body.user.id;
    await assignUserPlanAdmin(userId, 'MAX');

    const ws = await agent.post('/api/workspaces').send({
      name: `Perf Workspace ${ts}`,
      type: 'INDIVIDUAL',
    });
    workspaceId = ws.body.workspace.id;

    const biz = await agent
      .post(`/api/workspaces/${workspaceId}/businesses`)
      .send({
        name: 'Perf Biz',
        industry: 'SaaS',
        country: 'US',
        currency: 'USD',
        timezone: 'America/New_York',
      });
    businessId = biz.body.business.id;

    const prod = await agent.post(`/api/businesses/${businessId}/products`).send({
      name: 'Perf Product',
      type: 'PRODUCT',
      sellingPrice: '100.00',
      currency: 'USD',
      basicCost: '30.00',
    });
    productId = prod.body.product.id;

    const e1 = await agent.post('/api/experiments').send({
      workspaceId,
      businessId,
      productId,
      name: 'Perf Exp 1',
      objective: 'Increase Customer Conversion',
      hypothesis: 'Hypothesis 1',
      primaryMetric: 'CONVERSION_RATE',
      startDate: '2026-11-01',
      endDate: '2026-12-31',
      channel: 'Google Search Ads',
      experimentType: 'Landing Page A/B Test',
      confidenceLevel: 95,
    });
    exp1Id = e1.body.experiment.id;

    const e2 = await agent.post('/api/experiments').send({
      workspaceId,
      businessId,
      productId,
      name: 'Perf Exp 2',
      objective: 'Increase Customer Conversion',
      hypothesis: 'Hypothesis 2',
      primaryMetric: 'CONVERSION_RATE',
      startDate: '2026-11-01',
      endDate: '2026-12-31',
      channel: 'Google Search Ads',
      experimentType: 'Landing Page A/B Test',
      confidenceLevel: 95,
    });
    exp2Id = e2.body.experiment.id;
  });

  afterAll(async () => {
    await prisma.experiment.deleteMany({ where: { workspaceId } });
    await prisma.product.deleteMany({ where: { businessId } });
    await prisma.business.deleteMany({ where: { id: businessId } });
    await prisma.auditLog.deleteMany({ where: { actorId: userId } });
    await prisma.workspace.deleteMany({ where: { ownerId: userId } });
    await prisma.user.deleteMany({ where: { id: userId } });
    await prisma.$disconnect();
  });

  it('PERF-01: buildSanitizedAnalyticsContext fetches campaigns once (2 queries, not 10) and batches experiments', async () => {
    const campSpy = jest.spyOn(prisma.campaign, 'findMany');
    const expManySpy = jest.spyOn(prisma.experiment, 'findMany');
    const expUniqueSpy = jest.spyOn(prisma.experiment, 'findUnique');

    try {
      const t0 = performance.now();
      const ctx = await buildSanitizedAnalyticsContext({
        userId,
        workspaceId,
        businessId,
        preset: 'last_30_days',
      });
      const elapsedMs = performance.now() - t0;

      expect(ctx.reportingPeriod.preset).toBe('last_30_days');
      expect(ctx.experiments).toHaveLength(2);
      expect(campSpy).toHaveBeenCalledTimes(2);
      expect(expManySpy).toHaveBeenCalledTimes(1);
      expect(expUniqueSpy).toHaveBeenCalledTimes(0);
      expect(elapsedMs).toBeLessThan(2000);
    } finally {
      campSpy.mockRestore();
      expManySpy.mockRestore();
      expUniqueSpy.mockRestore();
    }
  });

  it('PERF-01: compareWorkspaceExperiments uses 1 batched findMany instead of N findUnique calls', async () => {
    const expManySpy = jest.spyOn(prisma.experiment, 'findMany');
    const expUniqueSpy = jest.spyOn(prisma.experiment, 'findUnique');

    try {
      const comparison = await compareWorkspaceExperiments(userId, workspaceId, [
        exp1Id,
        exp2Id,
      ]);
      expect(comparison.experiments).toHaveLength(2);
      expect(expManySpy).toHaveBeenCalledTimes(1);
      expect(expUniqueSpy).toHaveBeenCalledTimes(0);
    } finally {
      expManySpy.mockRestore();
      expUniqueSpy.mockRestore();
    }
  });

  it('PERF-02: list endpoints enforce bounded take limits', async () => {
    const bizSpy = jest.spyOn(prisma.business, 'findMany');
    const prodSpy = jest.spyOn(prisma.product, 'findMany');
    const expSpy = jest.spyOn(prisma.experiment, 'findMany');
    const recSpy = jest.spyOn(prisma.aIRecommendation, 'findMany');
    const repSpy = jest.spyOn(prisma.aIReport, 'findMany');
    const convSpy = jest.spyOn(prisma.aIConversation, 'findMany');

    try {
      await agent.get(`/api/workspaces/${workspaceId}/businesses`);
      await agent.get(`/api/businesses/${businessId}/products`);
      await agent.get(`/api/experiments?workspaceId=${workspaceId}`);
      await agent.get(`/api/ai/recommendations?workspaceId=${workspaceId}`);
      await agent.get(`/api/ai/reports?workspaceId=${workspaceId}`);
      await agent.get(`/api/ai/conversations?workspaceId=${workspaceId}`);

      for (const spy of [bizSpy, prodSpy, expSpy, recSpy, repSpy, convSpy]) {
        expect(spy).toHaveBeenCalled();
        const arg = spy.mock.calls[0]?.[0] as { take?: number } | undefined;
        expect(typeof arg?.take).toBe('number');
        expect(arg!.take!).toBeLessThanOrEqual(200);
      }
    } finally {
      bizSpy.mockRestore();
      prodSpy.mockRestore();
      expSpy.mockRestore();
      recSpy.mockRestore();
      repSpy.mockRestore();
      convSpy.mockRestore();
    }
  });

  it('OPS-01: startup env validates DATABASE_URL and SESSION_SECRET', () => {
    expect(env.databaseUrl.length).toBeGreaterThan(0);
    expect(env.sessionSecret.length).toBeGreaterThanOrEqual(32);
  });
});
