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
});
