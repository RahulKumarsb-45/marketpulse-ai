import { ExperimentStatus, Prisma } from '@prisma/client';
import {
  assertValidExperimentTransition,
  getAllowedNextExperimentStatuses,
} from '../src/services/experiment-lifecycle';
import {
  calculateRequiredSampleSize,
  compareControlAndTreatment,
  summarizeVariantMetrics,
} from '../src/services/experiment-statistics';

const D = (v: string) => new Prisma.Decimal(v);

describe('Experiment Statistical Engine & Lifecycle', () => {
  it('computes CTR, conversion rates, lift, SE, CI, z-stat, and p-value accurately for significant A/B test', () => {
    const result = compareControlAndTreatment({
      control: {
        variantId: 'v1',
        variantName: 'Control — Variant A',
        isControl: true,
        channel: 'Instagram Ads',
        impressions: 10000,
        reach: 8000,
        clicks: 500,
        visitors: 5000,
        leads: 250,
        qualifiedLeads: 150,
        customers: 50,
        conversions: 250, // 5.00%
        revenue: D('50000'),
        spend: D('10000'),
      },
      treatment: {
        variantId: 'v2',
        variantName: 'Treatment — Variant B',
        isControl: false,
        channel: 'Instagram Ads',
        impressions: 10000,
        reach: 8000,
        clicks: 650,
        visitors: 5000,
        leads: 350,
        qualifiedLeads: 210,
        customers: 75,
        conversions: 350, // 7.00%
        revenue: D('75000'),
        spend: D('10000'),
      },
      primaryMetric: 'CONVERSION_RATE',
      confidenceLevel: 95,
    });

    expect(result.controlRateOrValue).toBe('5.00');
    expect(result.treatmentRateOrValue).toBe('7.00');
    expect(result.absoluteDifference).toBe('2.00');
    expect(result.relativeLiftPct).toBe('40.00');
    expect(result.status).toBe('STATISTICALLY_SIGNIFICANT');
    expect(Number(result.pValue)).toBeLessThan(0.05);
    expect(Number(result.confidenceIntervalLower)).toBeGreaterThan(0);
  });

  it('marks insufficient sample sizes as INSUFFICIENT_DATA instead of claiming significance', () => {
    const result = compareControlAndTreatment({
      control: {
        variantId: 'v1',
        variantName: 'Control',
        isControl: true,
        channel: 'SEO',
        impressions: 100,
        reach: 80,
        clicks: 10,
        visitors: 15,
        leads: 1,
        qualifiedLeads: 1,
        customers: 1,
        conversions: 1,
        revenue: D('1000'),
        spend: D('100'),
      },
      treatment: {
        variantId: 'v2',
        variantName: 'Treatment',
        isControl: false,
        channel: 'SEO',
        impressions: 100,
        reach: 80,
        clicks: 12,
        visitors: 15,
        leads: 3,
        qualifiedLeads: 2,
        customers: 2,
        conversions: 3,
        revenue: D('2000'),
        spend: D('100'),
      },
      primaryMetric: 'CONVERSION_RATE',
      confidenceLevel: 95,
    });

    expect(result.status).toBe('INSUFFICIENT_DATA');
    expect(result.pValue).toBeNull();
  });

  it('marks two-proportion z-test as TEST_NOT_APPLICABLE for continuous/ratio metrics like ROAS', () => {
    const result = compareControlAndTreatment({
      control: {
        variantId: 'v1',
        variantName: 'Control',
        isControl: true,
        channel: 'Google Search Ads',
        impressions: 5000,
        reach: 4000,
        clicks: 200,
        visitors: 200,
        leads: 20,
        qualifiedLeads: 10,
        customers: 5,
        conversions: 5,
        revenue: D('10000'),
        spend: D('5000'),
      },
      treatment: {
        variantId: 'v2',
        variantName: 'Treatment',
        isControl: false,
        channel: 'Google Search Ads',
        impressions: 5000,
        reach: 4000,
        clicks: 250,
        visitors: 250,
        leads: 30,
        qualifiedLeads: 15,
        customers: 8,
        conversions: 8,
        revenue: D('16000'),
        spend: D('5000'),
      },
      primaryMetric: 'ROAS',
      confidenceLevel: 95,
    });

    expect(result.status).toBe('TEST_NOT_APPLICABLE');
    expect(result.isProportionMetric).toBe(false);
    expect(result.controlRateOrValue).toBe('2.0000');
    expect(result.treatmentRateOrValue).toBe('3.2000');
  });

  it('handles zero denominators and calculates required sample size', () => {
    const summary = summarizeVariantMetrics(
      {
        variantId: 'v0',
        variantName: 'Empty',
        isControl: true,
        channel: 'SEO',
        impressions: 0,
        reach: 0,
        clicks: 0,
        visitors: 0,
        leads: 0,
        qualifiedLeads: 0,
        customers: 0,
        conversions: 0,
        revenue: D('0'),
        spend: D('0'),
      },
      'CONVERSION_RATE',
    );
    expect(summary.ctrPct).toBeNull();
    expect(summary.conversionRatePct).toBeNull();
    expect(summary.roas).toBeNull();

    const sample = calculateRequiredSampleSize({
      baselineRatePct: 5,
      minimumDetectableEffectPct: 20,
      confidenceLevel: 95,
      powerPct: 80,
      variantCount: 2,
      currentSampleSize: 1000,
      dailyTrafficRate: 500,
    });
    expect(sample.requiredPerVariant).toBeGreaterThan(2000);
    expect(sample.totalRequired).toBe(sample.requiredPerVariant * 2);
    expect(sample.estimatedDaysRemaining).toBeGreaterThan(0);

    expect(() =>
      calculateRequiredSampleSize({
        baselineRatePct: 0,
        minimumDetectableEffectPct: 10,
      }),
    ).toThrow(/strictly between 0% and 100%/i);
  });

  it('validates experiment lifecycle status transitions', () => {
    expect(() =>
      assertValidExperimentTransition(ExperimentStatus.DRAFT, ExperimentStatus.RUNNING),
    ).not.toThrow();
    expect(() =>
      assertValidExperimentTransition(ExperimentStatus.RUNNING, ExperimentStatus.PAUSED),
    ).not.toThrow();
    expect(() =>
      assertValidExperimentTransition(ExperimentStatus.PAUSED, ExperimentStatus.RUNNING),
    ).not.toThrow();
    expect(() =>
      assertValidExperimentTransition(ExperimentStatus.DRAFT, ExperimentStatus.COMPLETED),
    ).toThrow(/Invalid experiment status transition/i);
    expect(getAllowedNextExperimentStatuses(ExperimentStatus.ARCHIVED)).toEqual([]);
  });

  it('matches independent hand-calculated values for equal, better, worse, zero-impr, zero-conv, and missing cases', () => {
    const baseVariant = (
      id: string,
      isControl: boolean,
      impr: number,
      clicks: number,
      visitors: number,
      conversions: number,
    ) => ({
      variantId: id,
      variantName: id,
      isControl,
      channel: 'Instagram Ads',
      impressions: impr,
      reach: impr,
      clicks,
      visitors,
      leads: conversions,
      qualifiedLeads: conversions,
      customers: conversions,
      conversions,
      revenue: D('0'),
      spend: D('0'),
    });

    // 1. Equal-performing variants (CTR: 500/10000 = 5.00% vs 500/10000 = 5.00%)
    const equal = compareControlAndTreatment({
      control: baseVariant('ctrl', true, 10000, 500, 500, 50),
      treatment: baseVariant('trt', false, 10000, 500, 500, 50),
      primaryMetric: 'CTR',
      confidenceLevel: 95,
    });
    expect(equal.absoluteDifference).toBe('0.00');
    expect(equal.relativeLiftPct).toBe('0.00');
    expect(equal.testStatistic).toBe('0.0000');
    expect(equal.pValue).toBe('1.000000');
    expect(equal.status).toBe('NOT_SIGNIFICANT');

    // 2. Clearly better treatment (250/5000 = 5.00% vs 350/5000 = 7.00%) -> z=4.2108, CI=[1.07, 2.93]
    const better = compareControlAndTreatment({
      control: baseVariant('ctrl', true, 10000, 500, 5000, 250),
      treatment: baseVariant('trt', false, 10000, 700, 5000, 350),
      primaryMetric: 'CONVERSION_RATE',
      confidenceLevel: 95,
    });
    expect(better.testStatistic).toBe('4.2108');
    expect(Number(better.pValue)).toBeCloseTo(0.000025, 5);
    expect(better.confidenceIntervalLower).toBe('1.07');
    expect(better.confidenceIntervalUpper).toBe('2.93');
    expect(better.status).toBe('STATISTICALLY_SIGNIFICANT');

    // 3. Worse treatment (250/5000 = 5.00% vs 150/5000 = 3.00%) -> abs=-2.00, rel=-40.00%, z=-5.1031
    const worse = compareControlAndTreatment({
      control: baseVariant('ctrl', true, 10000, 500, 5000, 250),
      treatment: baseVariant('trt', false, 10000, 300, 5000, 150),
      primaryMetric: 'CONVERSION_RATE',
      confidenceLevel: 95,
    });
    expect(worse.absoluteDifference).toBe('-2.00');
    expect(worse.relativeLiftPct).toBe('-40.00');
    expect(worse.testStatistic).toBe('-5.1031');
    expect(Number(worse.confidenceIntervalUpper)).toBeLessThan(0);
    expect(worse.status).toBe('STATISTICALLY_SIGNIFICANT');

    // 4. Zero impressions (CTR) -> null rates, INSUFFICIENT_DATA, no NaN
    const zeroImpr = compareControlAndTreatment({
      control: baseVariant('ctrl', true, 0, 0, 0, 0),
      treatment: baseVariant('trt', false, 0, 0, 0, 0),
      primaryMetric: 'CTR',
      confidenceLevel: 95,
    });
    expect(zeroImpr.controlRateOrValue).toBeNull();
    expect(zeroImpr.status).toBe('INSUFFICIENT_DATA');
    expect(zeroImpr.pValue).toBeNull();
    expect(JSON.stringify(zeroImpr)).not.toMatch(/NaN|Infinity/);

    // 5. Zero conversions on both (1000 visitors, 0 conversions) -> n*pPool = 0 < 5 -> INSUFFICIENT_DATA
    const zeroConv = compareControlAndTreatment({
      control: baseVariant('ctrl', true, 2000, 1000, 1000, 0),
      treatment: baseVariant('trt', false, 2000, 1000, 1000, 0),
      primaryMetric: 'CONVERSION_RATE',
      confidenceLevel: 95,
    });
    expect(zeroConv.controlRateOrValue).toBe('0.00');
    expect(zeroConv.status).toBe('INSUFFICIENT_DATA');
    expect(zeroConv.pValue).toBeNull();
    expect(JSON.stringify(zeroConv)).not.toMatch(/NaN|Infinity/);

    // 6. Exact sample size formula check: baseline=5%, MDE=20% (p1=0.05, p2=0.06), 95% conf, 80% power
    const ss = calculateRequiredSampleSize({
      baselineRatePct: 5,
      minimumDetectableEffectPct: 20,
      confidenceLevel: 95,
      powerPct: 80,
      variantCount: 2,
      currentSampleSize: 2000,
      dailyTrafficRate: 1000,
    });
    // n = ceil((1.959964*sqrt(2*0.055*0.945) + 0.8416212*sqrt(0.05*0.95 + 0.06*0.94))^2 / 0.01^2) = 8158
    expect(ss.requiredPerVariant).toBe(8158);
    expect(ss.totalRequired).toBe(16316);
    expect(ss.remainingSampleSize).toBe(14316);
    expect(ss.estimatedDaysRemaining).toBe(15); // ceil(14316 / 1000)
  });
});
