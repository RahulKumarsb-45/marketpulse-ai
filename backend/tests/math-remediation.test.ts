import 'dotenv/config';
import { Prisma } from '@prisma/client';
import request from 'supertest';
import { createApp } from '../src/app';
import { BadRequestError } from '../src/lib/errors';
import { prisma } from '../src/lib/prisma';
import { assignUserPlanAdmin } from '../src/services/subscription.service';
import { aggregateCampaigns } from '../src/services/analytics-core.service';
import {
  calculateRequiredSampleSize,
  compareControlAndTreatment,
  getVariantSampleSize,
  type VariantObservationTotals,
} from '../src/services/experiment-statistics';
import { runMarketingSimulation } from '../src/services/simulation-engine';

const Decimal = Prisma.Decimal;
const app = createApp();

function makeVariant(
  overrides: Partial<VariantObservationTotals> = {},
): VariantObservationTotals {
  return {
    variantId: 'v-1',
    variantName: 'Variant',
    isControl: false,
    channel: 'Google Search Ads',
    impressions: 0,
    reach: 0,
    clicks: 0,
    visitors: 0,
    leads: 0,
    qualifiedLeads: 0,
    customers: 0,
    conversions: 0,
    spend: new Decimal(0),
    revenue: new Decimal(0),
    ...overrides,
  };
}

describe('MarketPulse AI — Math & Business Logic Remediation (MATH-01 to MATH-06)', () => {
  const ts = Date.now();
  const user = {
    name: 'Math Auditor',
    email: `math.${ts}@marketpulse.test`,
    password: 'StrongPassword123!',
  };

  let agent: ReturnType<typeof request.agent>;
  let workspaceId = '';
  let bizUsdId = '';
  let bizInrId = '';
  let prodUsdId = '';
  let prodInrId = '';
  let campUsdId = '';
  let campInrId = '';
  let ctrExperimentId = '';

  beforeAll(async () => {
    agent = request.agent(app);
    await prisma.$connect();

    const reg = await agent.post('/api/auth/register').send(user);
    await assignUserPlanAdmin(reg.body.user.id, 'MAX');
    const ws = await agent.post('/api/workspaces').send({
      name: `Math Workspace ${ts}`,
      type: 'AGENCY',
    });
    workspaceId = ws.body.workspace.id;

    const bizUsd = await agent
      .post(`/api/workspaces/${workspaceId}/businesses`)
      .send({
        name: 'US Store',
        industry: 'E-commerce',
        country: 'US',
        currency: 'USD',
        timezone: 'America/New_York',
      });
    bizUsdId = bizUsd.body.business.id;

    const bizInr = await agent
      .post(`/api/workspaces/${workspaceId}/businesses`)
      .send({
        name: 'India Store',
        industry: 'E-commerce',
        country: 'India',
        currency: 'INR',
        timezone: 'Asia/Kolkata',
      });
    bizInrId = bizInr.body.business.id;

    const pUsd = await agent.post(`/api/businesses/${bizUsdId}/products`).send({
      name: 'USD Widget',
      type: 'PRODUCT',
      sellingPrice: '100.00',
      currency: 'USD',
      basicCost: '40.00',
    });
    prodUsdId = pUsd.body.product.id;

    const pInr = await agent.post(`/api/businesses/${bizInrId}/products`).send({
      name: 'INR Widget',
      type: 'PRODUCT',
      sellingPrice: '1000.00',
      currency: 'INR',
      basicCost: '400.00',
    });
    prodInrId = pInr.body.product.id;

    const today = new Date().toISOString().slice(0, 10);

    const cUsd = await agent.post('/api/campaigns').send({
      workspaceId,
      businessId: bizUsdId,
      productId: prodUsdId,
      name: 'USD Search Campaign',
      channel: 'Google Search Ads',
      campaignType: 'Paid Advertising',
      objective: 'Sales and Conversions',
      totalBudget: 2000,
      startDate: '2026-11-01',
      endDate: '2026-12-31',
    });
    campUsdId = cUsd.body.campaign.id;
    await agent.post(`/api/campaigns/${campUsdId}/status`).send({ status: 'ACTIVE' });
    await agent.post(`/api/campaigns/${campUsdId}/performance`).send({
      reportDate: today,
      impressions: 1000,
      clicks: 100,
      leads: 20,
      customers: 5,
      conversions: 5,
      actualSpend: 200,
      revenue: 500,
    });

    const cInr = await agent.post('/api/campaigns').send({
      workspaceId,
      businessId: bizInrId,
      productId: prodInrId,
      name: 'INR Search Campaign',
      channel: 'Google Search Ads',
      campaignType: 'Paid Advertising',
      objective: 'Sales and Conversions',
      totalBudget: 20000,
      startDate: '2026-11-01',
      endDate: '2026-12-31',
    });
    campInrId = cInr.body.campaign.id;
    await agent.post(`/api/campaigns/${campInrId}/status`).send({ status: 'ACTIVE' });
    await agent.post(`/api/campaigns/${campInrId}/performance`).send({
      reportDate: today,
      impressions: 1000,
      clicks: 100,
      leads: 20,
      customers: 5,
      conversions: 5,
      actualSpend: 2000,
      revenue: 5000,
    });

    // CTR experiment with 0 visitors and 500 impressions per variant (MATH-04)
    const expRes = await agent.post('/api/experiments').send({
      workspaceId,
      businessId: bizUsdId,
      productId: prodUsdId,
      name: 'Ad CTR Copy Test',
      objective: 'Increase Customer Conversion',
      hypothesis: 'Shorter headline increases ad CTR',
      primaryMetric: 'CTR',
      startDate: '2026-11-01',
      endDate: '2026-12-31',
      channel: 'Google Search Ads',
      experimentType: 'Landing Page A/B Test',
      confidenceLevel: 95,
    });
    if (expRes.status !== 201) {
      throw new Error(`Experiment creation failed: ${expRes.status} ${JSON.stringify(expRes.body)}`);
    }
    ctrExperimentId = expRes.body.experiment.id;
    const ctrlId = expRes.body.experiment.variants.find(
      (v: { isControl: boolean }) => v.isControl,
    ).id;
    const trtId = expRes.body.experiment.variants.find(
      (v: { isControl: boolean }) => !v.isControl,
    ).id;
    await agent
      .post(`/api/experiments/${ctrExperimentId}/status`)
      .send({ status: 'RUNNING' });
    await agent.post(`/api/experiments/${ctrExperimentId}/observations`).send({
      variantId: ctrlId,
      reportDate: today,
      impressions: 500,
      clicks: 25,
      visitors: 0,
    });
    await agent.post(`/api/experiments/${ctrExperimentId}/observations`).send({
      variantId: trtId,
      reportDate: today,
      impressions: 500,
      clicks: 40,
      visitors: 0,
    });
  });

  afterAll(async () => {
    const users = await prisma.user.findMany({
      where: { email: user.email.toLowerCase() },
      select: { id: true },
    });
    const userIds = users.map((u) => u.id);
    if (userIds.length > 0) {
      await prisma.experiment.deleteMany({ where: { workspaceId } });
      await prisma.campaign.deleteMany({ where: { workspaceId } });
      await prisma.product.deleteMany({
        where: { businessId: { in: [bizUsdId, bizInrId] } },
      });
      await prisma.business.deleteMany({
        where: { id: { in: [bizUsdId, bizInrId] } },
      });
      await prisma.auditLog.deleteMany({ where: { actorId: { in: userIds } } });
      await prisma.workspace.deleteMany({ where: { ownerId: { in: userIds } } });
      await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    }
    await prisma.$disconnect();
  });

  it('MATH-01: prevents NaN in SE/CI when successes > trials and handles zero trials', () => {
    const res = compareControlAndTreatment({
      control: makeVariant({
        variantId: 'c',
        isControl: true,
        visitors: 50,
        conversions: 60, // > trials
      }),
      treatment: makeVariant({
        variantId: 't',
        visitors: 50,
        conversions: 25,
      }),
      primaryMetric: 'CONVERSION_RATE',
      confidenceLevel: 95,
    });

    expect(res.status).toBe('TEST_NOT_APPLICABLE');
    expect(res.standardError).toBeNull();
    expect(res.confidenceIntervalLower).toBeNull();
    expect(res.confidenceIntervalUpper).toBeNull();
    expect(JSON.stringify(res)).not.toContain('NaN');

    const zeroRes = compareControlAndTreatment({
      control: makeVariant({ variantId: 'c', isControl: true, visitors: 0 }),
      treatment: makeVariant({ variantId: 't', visitors: 100, conversions: 10 }),
      primaryMetric: 'CONVERSION_RATE',
      confidenceLevel: 95,
    });
    expect(zeroRes.status).toBe('INSUFFICIENT_DATA');
    expect(zeroRes.standardError).toBeNull();
  });

  it('MATH-02: rejects invalid/boundary sample size inputs instead of returning Infinity or clamping MDE', () => {
    const valid = calculateRequiredSampleSize({
      baselineRatePct: 5,
      minimumDetectableEffectPct: 20,
      confidenceLevel: 95,
      powerPct: 80,
    });
    expect(Number.isFinite(valid.requiredPerVariant)).toBe(true);
    expect(valid.requiredPerVariant).toBeGreaterThan(0);

    expect(() =>
      calculateRequiredSampleSize({
        baselineRatePct: 99.99,
        minimumDetectableEffectPct: 10,
      }),
    ).toThrow(BadRequestError);

    expect(() =>
      calculateRequiredSampleSize({
        baselineRatePct: 60,
        minimumDetectableEffectPct: 100,
      }),
    ).toThrow(BadRequestError);

    expect(() =>
      calculateRequiredSampleSize({
        baselineRatePct: 0,
        minimumDetectableEffectPct: 20,
      }),
    ).toThrow(BadRequestError);

    expect(() =>
      calculateRequiredSampleSize({
        baselineRatePct: 100,
        minimumDetectableEffectPct: 10,
      }),
    ).toThrow(BadRequestError);

    expect(() =>
      calculateRequiredSampleSize({
        baselineRatePct: 5,
        minimumDetectableEffectPct: 0,
      }),
    ).toThrow(BadRequestError);
  });

  it('MATH-03: computes non-proportion ratio lift from unrounded Decimal values', () => {
    // 100.00 / 3 = 33.3333... vs 100.04 / 3 = 33.3466...
    // Exact absDiff = 0.0133, relLift = 0.04% (pre-rounded gave 0.0200 and 0.06%)
    const res = compareControlAndTreatment({
      control: makeVariant({
        variantId: 'c',
        isControl: true,
        customers: 3,
        spend: new Decimal('100.00'),
      }),
      treatment: makeVariant({
        variantId: 't',
        customers: 3,
        spend: new Decimal('100.04'),
      }),
      primaryMetric: 'CAC',
      confidenceLevel: 95,
    });

    expect(res.status).toBe('TEST_NOT_APPLICABLE');
    expect(res.absoluteDifference).toBe('0.0133');
    expect(res.relativeLiftPct).toBe('0.04');
  });

  it('MATH-04: uses metric-appropriate sample size denominator instead of visitors', async () => {
    expect(
      getVariantSampleSize(
        makeVariant({ impressions: 500, clicks: 25, leads: 10, visitors: 0 }),
        'CTR',
      ),
    ).toBe(500);
    expect(
      getVariantSampleSize(
        makeVariant({ impressions: 500, clicks: 25, leads: 10, visitors: 0 }),
        'CLICK_TO_LEAD_RATE',
      ),
    ).toBe(25);
    expect(
      getVariantSampleSize(
        makeVariant({ impressions: 500, clicks: 25, leads: 10, visitors: 0 }),
        'LEAD_TO_CUSTOMER_RATE',
      ),
    ).toBe(10);

    const ssRes = await agent.get(
      `/api/experiments/${ctrExperimentId}/sample-size?baselineRatePct=5&minimumDetectableEffectPct=20`,
    );
    expect(ssRes.status).toBe(200);
    expect(ssRes.body.sampleSize.currentSampleSize).toBe(1000);
  });

  it('MATH-05: supports zero-budget FIXED_TRAFFIC organic simulation without requiring budget > 0', () => {
    const result = runMarketingSimulation({
      sellingPrice: '1000.00',
      productCost: '300.00',
      totalBudget: '0.00',
      channels: [
        {
          channelCode: 'SEO',
          channelName: 'SEO',
          calculationModel: 'FIXED_TRAFFIC',
          allocatedBudget: '0.00',
          estimatedVisits: '1000',
          leadConversionRatePct: '5',
          leadToCustomerRatePct: '20',
        },
      ],
    });

    expect(result.base.clicks).toBe('1000.00');
    expect(result.base.leads).toBe('50.00');
    expect(result.base.customers).toBe('10.00');
    expect(result.base.revenue).toBe('10000.00');
    expect(result.base.grossProfit).toBe('7000.00');
    expect(result.channels[0].roas).toBeNull();
    expect(result.base.cac).toBeNull();
    expect(result.base.roas).toBeNull();
    expect(result.base.marketingRoiPct).toBeNull();
  });

  it('MATH-06: rejects invalid aggregation across different currencies without conversion', async () => {
    expect(() =>
      aggregateCampaigns([
        {
          id: '1',
          name: 'USD',
          objective: 'Sales',
          channel: 'Search',
          campaignType: 'Paid',
          status: 'ACTIVE',
          currency: 'USD',
          totalBudget: new Decimal(1000),
          business: { id: 'b1', name: 'US', currency: 'USD' },
          product: null,
          performance: [
            {
              reportDate: new Date(),
              impressions: 100,
              reach: 100,
              clicks: 10,
              websiteVisits: 10,
              leads: 2,
              qualifiedLeads: 1,
              customers: 1,
              conversions: 1,
              revenue: new Decimal(100),
              actualSpend: new Decimal(50),
            },
          ],
        },
        {
          id: '2',
          name: 'INR',
          objective: 'Sales',
          channel: 'Search',
          campaignType: 'Paid',
          status: 'ACTIVE',
          currency: 'INR',
          totalBudget: new Decimal(10000),
          business: { id: 'b2', name: 'IN', currency: 'INR' },
          product: null,
          performance: [
            {
              reportDate: new Date(),
              impressions: 100,
              reach: 100,
              clicks: 10,
              websiteVisits: 10,
              leads: 2,
              qualifiedLeads: 1,
              customers: 1,
              conversions: 1,
              revenue: new Decimal(1000),
              actualSpend: new Decimal(500),
            },
          ],
        },
      ]),
    ).toThrow(BadRequestError);

    // Workspace-wide unfiltered overview across USD + INR businesses must return 400
    const mixedOverview = await agent.get(
      `/api/analytics/overview?workspaceId=${workspaceId}`,
    );
    expect(mixedOverview.status).toBe(400);

    // Filtered to single-currency business succeeds
    const usdOverview = await agent.get(
      `/api/analytics/overview?workspaceId=${workspaceId}&businessId=${bizUsdId}`,
    );
    expect(usdOverview.status).toBe(200);
    expect(usdOverview.body.summary.revenue).toBe('500.00');

    // Per-business breakdown succeeds because each business is aggregated in its own currency
    const bizBreakdown = await agent.get(
      `/api/analytics/businesses?workspaceId=${workspaceId}`,
    );
    expect(bizBreakdown.status).toBe(200);
    expect(bizBreakdown.body.businesses).toHaveLength(2);
  });
});
