import 'dotenv/config';
import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/lib/prisma';

const app = createApp();

describe('MarketPulse AI — Phase 5 Experiment Lab API & Security Tests', () => {
  const userA = {
    name: 'Phase5 Owner A',
    email: `p5.a.${Date.now()}@marketpulse.test`,
    password: 'StrongPassword123!',
  };
  const userB = {
    name: 'Phase5 Intruder B',
    email: `p5.b.${Date.now()}@marketpulse.test`,
    password: 'StrongPassword123!',
  };

  let agentA: ReturnType<typeof request.agent>;
  let agentB: ReturnType<typeof request.agent>;
  let workspaceAId = '';
  let businessAId = '';
  let productAId = '';
  let experimentId = '';
  let controlVariantId = '';
  let treatmentVariantId = '';
  let extraVariantId = '';

  beforeAll(async () => {
    agentA = request.agent(app);
    agentB = request.agent(app);
    await prisma.$connect();

    await agentA.post('/api/auth/register').send(userA);
    await agentB.post('/api/auth/register').send(userB);

    const wsA = await agentA.post('/api/workspaces').send({
      name: 'P5 Experiment Workspace',
      type: 'INDIVIDUAL',
    });
    workspaceAId = wsA.body.workspace.id;

    const bizA = await agentA
      .post(`/api/workspaces/${workspaceAId}/businesses`)
      .send({
        name: 'P5 Brand',
        industry: 'E-commerce',
        country: 'India',
        currency: 'INR',
        timezone: 'Asia/Kolkata',
      });
    businessAId = bizA.body.business.id;

    const prodA = await agentA.post(`/api/businesses/${businessAId}/products`).send({
      name: 'Linen Shirt',
      type: 'PRODUCT',
      sellingPrice: '1999.00',
      currency: 'INR',
      basicCost: '700.00',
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
      await prisma.experiment.deleteMany({ where: { workspaceId: workspaceAId } });
      await prisma.auditLog.deleteMany({ where: { actorId: { in: userIds } } });
      await prisma.product.deleteMany({ where: { businessId: businessAId } });
      await prisma.business.deleteMany({ where: { id: businessAId } });
      await prisma.workspace.deleteMany({ where: { ownerId: { in: userIds } } });
      await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    }

    await prisma.$disconnect();
  });

  it('creates an experiment with default Control A and Treatment B variants', async () => {
    const res = await agentA.post('/api/experiments').send({
      workspaceId: workspaceAId,
      businessId: businessAId,
      productId: productAId,
      name: 'Landing Page Hero Test',
      objective: 'Increase Customer Conversion',
      hypothesis: 'Video hero increases visitor-to-conversion rate',
      primaryMetric: 'CONVERSION_RATE',
      startDate: '2026-12-01',
      endDate: '2026-12-31',
      channel: 'Instagram Ads',
      experimentType: 'Landing Page A/B Test',
      confidenceLevel: 95,
    });
    expect(res.status).toBe(201);
    experimentId = res.body.experiment.id;
    expect(res.body.experiment.variants).toHaveLength(2);
    controlVariantId = res.body.experiment.variants.find(
      (v: { isControl: boolean }) => v.isControl,
    ).id;
    treatmentVariantId = res.body.experiment.variants.find(
      (v: { isControl: boolean }) => !v.isControl,
    ).id;
  });

  it('adds and removes a variant in DRAFT, then enforces lifecycle & amendment rules', async () => {
    const addVar = await agentA
      .post(`/api/experiments/${experimentId}/variants`)
      .send({
        name: 'Variant C (Cross-Channel)',
        isControl: false,
        channel: 'Google Search Ads',
        budgetAllocation: '5000.00',
      });
    expect(addVar.status).toBe(201);
    extraVariantId = addVar.body.variant.id;

    // Cross-channel variant triggers observational warning
    const statsRes = await agentA.get(`/api/experiments/${experimentId}/statistics`);
    expect(statsRes.status).toBe(200);
    expect(statsRes.body.isObservationalComparison).toBe(true);

    // Remove Variant C while DRAFT
    const delVar = await agentA.delete(
      `/api/experiments/${experimentId}/variants/${extraVariantId}`,
    );
    expect(delVar.status).toBe(200);

    // Invalid transition DRAFT -> COMPLETED
    const badStatus = await agentA
      .post(`/api/experiments/${experimentId}/status`)
      .send({ status: 'COMPLETED' });
    expect(badStatus.status).toBe(400);

    // Start experiment DRAFT -> RUNNING
    const startRes = await agentA
      .post(`/api/experiments/${experimentId}/status`)
      .send({ status: 'RUNNING' });
    expect(startRes.status).toBe(200);

    // Critical design change after start without amendmentReason -> 400
    const noReason = await agentA
      .patch(`/api/experiments/${experimentId}`)
      .send({ confidenceLevel: 99 });
    expect(noReason.status).toBe(400);

    // With amendmentReason -> 200 and recorded in amendments
    const withReason = await agentA
      .patch(`/api/experiments/${experimentId}`)
      .send({
        confidenceLevel: 99,
        amendmentReason: 'Stakeholders requested stricter 99% threshold',
      });
    expect(withReason.status).toBe(200);
  });

  it('logs observations, prevents duplicates, computes statistics & sample size, and records decisions', async () => {
    const obsA = await agentA
      .post(`/api/experiments/${experimentId}/observations`)
      .send({
        variantId: controlVariantId,
        reportDate: '2026-12-05',
        impressions: 10000,
        clicks: 500,
        visitors: 2000,
        leads: 100,
        customers: 20,
        conversions: 100, // 5.00%
        revenue: '39980.00',
        spend: '5000.00',
      });
    expect(obsA.status).toBe(201);

    // Duplicate -> 409
    const dup = await agentA
      .post(`/api/experiments/${experimentId}/observations`)
      .send({
        variantId: controlVariantId,
        reportDate: '2026-12-05',
        visitors: 100,
      });
    expect(dup.status).toBe(409);

    const obsB = await agentA
      .post(`/api/experiments/${experimentId}/observations`)
      .send({
        variantId: treatmentVariantId,
        reportDate: '2026-12-05',
        impressions: 10000,
        clicks: 650,
        visitors: 2000,
        leads: 150,
        customers: 30,
        conversions: 160, // 8.00%
        revenue: '59970.00',
        spend: '5000.00',
      });
    expect(obsB.status).toBe(201);

    const resultsRes = await agentA.get(`/api/experiments/${experimentId}/results`);
    expect(resultsRes.status).toBe(200);
    expect(resultsRes.body.comparisons[0].status).toBe('STATISTICALLY_SIGNIFICANT');
    expect(resultsRes.body.amendments).toHaveLength(1);

    const ssRes = await agentA.get(
      `/api/experiments/${experimentId}/sample-size?baselineRatePct=5&minimumDetectableEffectPct=20`,
    );
    expect(ssRes.status).toBe(200);
    expect(ssRes.body.sampleSize.requiredPerVariant).toBeGreaterThan(2000);

    const decRes = await agentA
      .post(`/api/experiments/${experimentId}/decision`)
      .send({
        decision: 'ADOPT_TREATMENT',
        explanation:
          'Treatment B achieved +3.00pp conversion lift with p < 0.01 and positive contribution.',
      });
    expect(decRes.status).toBe(201);

    const compareRes = await agentA.get(
      `/api/experiments/compare?workspaceId=${workspaceAId}&experimentIds=${experimentId}`,
    );
    expect(compareRes.status).toBe(200);
    expect(compareRes.body.experiments).toHaveLength(1);
  });

  it('prevents duplicate variant names, locks role/channel when running, and validates observation bounds', async () => {
    // Duplicate variant name (case-insensitive) -> 409
    const dupVar = await agentA
      .post(`/api/experiments/${experimentId}/variants`)
      .send({
        name: 'control — variant a',
        isControl: false,
        channel: 'Instagram Ads',
        budgetAllocation: '1000.00',
      });
    expect(dupVar.status).toBe(409);

    // Update variant creativeDescription & name when RUNNING -> 200
    const updVar = await agentA
      .patch(`/api/experiments/${experimentId}/variants/${controlVariantId}`)
      .send({
        name: 'Control — Static Saree Image',
        creativeDescription: 'Static Saree Product Image',
      });
    expect(updVar.status).toBe(200);
    expect(updVar.body.variant.creativeDescription).toBe('Static Saree Product Image');

    // Attempt to change channel while RUNNING -> 400
    const lockChannel = await agentA
      .patch(`/api/experiments/${experimentId}/variants/${controlVariantId}`)
      .send({ channel: 'YouTube Ads' });
    expect(lockChannel.status).toBe(400);

    // Observation with clicks > impressions -> 400
    const badClicks = await agentA
      .post(`/api/experiments/${experimentId}/observations`)
      .send({
        variantId: controlVariantId,
        reportDate: '2026-12-06',
        impressions: 100,
        clicks: 150,
        visitors: 100,
        conversions: 5,
      });
    expect(badClicks.status).toBe(400);

    // Observation with conversions > eligible population -> 400
    const badConv = await agentA
      .post(`/api/experiments/${experimentId}/observations`)
      .send({
        variantId: controlVariantId,
        reportDate: '2026-12-06',
        impressions: 1000,
        clicks: 100,
        visitors: 50,
        conversions: 60,
      });
    expect(badConv.status).toBe(400);

    // Add, edit, validate duplicate/bounds, and delete observation with activity logging
    const tempObs = await agentA
      .post(`/api/experiments/${experimentId}/observations`)
      .send({
        variantId: controlVariantId,
        reportDate: '2026-12-07',
        impressions: 500,
        clicks: 40,
        visitors: 200,
        leads: 10,
        customers: 5,
        conversions: 10,
        revenue: '2500.00',
        spend: '400.00',
      });
    expect(tempObs.status).toBe(201);
    const tempObsId = tempObs.body.observation.id;

    // Invalid edit: clicks > impressions -> 400
    expect(
      (
        await agentA
          .patch(`/api/experiments/${experimentId}/observations/${tempObsId}`)
          .send({ impressions: 30, clicks: 40 })
      ).status,
    ).toBe(400);

    // Duplicate date+variant edit -> 409 (2026-12-05 already exists on controlVariantId)
    expect(
      (
        await agentA
          .patch(`/api/experiments/${experimentId}/observations/${tempObsId}`)
          .send({ reportDate: '2026-12-05' })
      ).status,
    ).toBe(409);

    // Cross-workspace edit & delete blocked -> 403
    expect(
      (
        await agentB
          .patch(`/api/experiments/${experimentId}/observations/${tempObsId}`)
          .send({ clicks: 45 })
      ).status,
    ).toBe(403);
    expect(
      (await agentB.delete(`/api/experiments/${experimentId}/observations/${tempObsId}`))
        .status,
    ).toBe(403);

    // Valid edit -> 200
    const editOk = await agentA
      .patch(`/api/experiments/${experimentId}/observations/${tempObsId}`)
      .send({
        reportDate: '2026-12-08',
        impressions: 600,
        clicks: 60,
        visitors: 250,
        conversions: 15,
        revenue: '3000.00',
        spend: '450.00',
      });
    expect(editOk.status).toBe(200);
    expect(editOk.body.observation.clicks).toBe(60);

    // Delete -> 200 & activity history records OBSERVATION_UPDATED and OBSERVATION_DELETED
    const delOk = await agentA.delete(
      `/api/experiments/${experimentId}/observations/${tempObsId}`,
    );
    expect(delOk.status).toBe(200);

    const detailAfter = await agentA.get(`/api/experiments/${experimentId}`);
    const eventTypes = detailAfter.body.activities.map(
      (a: { eventType: string }) => a.eventType,
    );
    expect(eventTypes).toContain('OBSERVATION_UPDATED');
    expect(eventTypes).toContain('OBSERVATION_DELETED');
  });

  it('enforces cross-workspace isolation and returns isolated 5 demo experiments', async () => {
    expect((await agentB.get(`/api/experiments/${experimentId}`)).status).toBe(403);
    expect(
      (
        await agentB
          .post(`/api/experiments/${experimentId}/decision`)
          .send({ decision: 'KEEP_CONTROL', explanation: 'Unauthorized attempt' })
      ).status,
    ).toBe(403);

    const demoRes = await request(app).get('/api/demo-experiments');
    expect(demoRes.status).toBe(200);
    expect(demoRes.body.disclaimer).toBe(
      'DEMO DATA — FICTIONAL EXPERIMENT — NOT REAL CUSTOMER RESULTS',
    );
    expect(demoRes.body.experiments).toHaveLength(5);
  });
});
