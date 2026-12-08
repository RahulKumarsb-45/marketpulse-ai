import { Prisma } from '@prisma/client';
import { BadRequestError } from '../lib/errors';

const Decimal = Prisma.Decimal;

export type ExperimentPrimaryMetric =
  | 'CTR'
  | 'CLICK_TO_LEAD_RATE'
  | 'LEAD_TO_CUSTOMER_RATE'
  | 'CUSTOMER_CONVERSION_RATE'
  | 'CONVERSION_RATE'
  | 'CPL'
  | 'CAC'
  | 'REVENUE_PER_VISITOR'
  | 'ROAS';

const PROPORTION_METRICS = new Set<ExperimentPrimaryMetric>([
  'CTR',
  'CLICK_TO_LEAD_RATE',
  'LEAD_TO_CUSTOMER_RATE',
  'CUSTOMER_CONVERSION_RATE',
  'CONVERSION_RATE',
]);

export interface VariantObservationTotals {
  variantId: string;
  variantName: string;
  isControl: boolean;
  channel: string;
  impressions: number;
  reach: number;
  clicks: number;
  visitors: number;
  leads: number;
  qualifiedLeads: number;
  customers: number;
  conversions: number;
  revenue: Prisma.Decimal;
  spend: Prisma.Decimal;
}

export interface VariantMetricsSummary {
  variantId: string;
  variantName: string;
  isControl: boolean;
  channel: string;
  impressions: number;
  reach: number;
  clicks: number;
  visitors: number;
  leads: number;
  qualifiedLeads: number;
  customers: number;
  conversions: number;
  revenue: string;
  spend: string;
  ctrPct: string | null;
  clickToLeadRatePct: string | null;
  leadToCustomerRatePct: string | null;
  customerConversionRatePct: string | null;
  conversionRatePct: string | null;
  cpl: string | null;
  cac: string | null;
  revenuePerVisitor: string | null;
  roas: string | null;
  primaryMetricValue: string | null;
}

export type StatisticalSignificanceStatus =
  | 'STATISTICALLY_SIGNIFICANT'
  | 'NOT_SIGNIFICANT'
  | 'INSUFFICIENT_DATA'
  | 'TEST_NOT_APPLICABLE';

export interface VariantPairwiseComparison {
  controlVariantId: string;
  controlVariantName: string;
  treatmentVariantId: string;
  treatmentVariantName: string;
  primaryMetric: ExperimentPrimaryMetric;
  isProportionMetric: boolean;
  controlSampleSize: number;
  treatmentSampleSize: number;
  controlRateOrValue: string | null;
  treatmentRateOrValue: string | null;
  absoluteDifference: string | null;
  relativeLiftPct: string | null;
  standardError: string | null;
  confidenceIntervalLower: string | null;
  confidenceIntervalUpper: string | null;
  testStatistic: string | null;
  pValue: string | null;
  confidenceLevel: number;
  significanceLevelPct: number;
  status: StatisticalSignificanceStatus;
  explanation: string;
}

export interface SampleSizeCalculationResult {
  baselineRatePct: string;
  minimumDetectableEffectPct: string;
  confidenceLevel: number;
  powerPct: number;
  requiredPerVariant: number;
  totalRequired: number;
  currentSampleSize: number;
  remainingSampleSize: number;
  estimatedDaysRemaining: number | null;
  assumptionsNote: string;
}

/**
 * Standard normal CDF via Abramowitz & Stegun 7.1.26 erf approximation.
 */
function normalCdf(z: number): number {
  const sign = z < 0 ? -1 : 1;
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const erf =
    1 - ((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);
  return 0.5 * (1 + sign * erf);
}

function getZCritical(confidenceLevel: number): number {
  if (confidenceLevel === 90) return 1.6448536;
  if (confidenceLevel === 99) return 2.5758293;
  return 1.959964; // 95% default
}

function getZBeta(powerPct: number): number {
  if (powerPct >= 90) return 1.2815516;
  if (powerPct >= 85) return 1.0364334;
  return 0.8416212; // 80% default
}

function extractProportionCounts(
  v: VariantObservationTotals,
  metric: ExperimentPrimaryMetric,
): { successes: number; trials: number } {
  switch (metric) {
    case 'CTR':
      return { successes: v.clicks, trials: v.impressions };
    case 'CLICK_TO_LEAD_RATE':
      return { successes: v.leads, trials: v.clicks };
    case 'LEAD_TO_CUSTOMER_RATE':
      return { successes: v.customers, trials: v.leads };
    case 'CUSTOMER_CONVERSION_RATE':
      return { successes: v.customers, trials: v.visitors };
    case 'CONVERSION_RATE':
    default:
      return { successes: v.conversions, trials: v.visitors };
  }
}

export function getVariantSampleSize(
  v: Pick<
    VariantObservationTotals,
    'impressions' | 'clicks' | 'leads' | 'customers' | 'visitors'
  >,
  metric: ExperimentPrimaryMetric,
): number {
  switch (metric) {
    case 'CTR':
      return v.impressions;
    case 'CLICK_TO_LEAD_RATE':
      return v.clicks;
    case 'CPL':
    case 'LEAD_TO_CUSTOMER_RATE':
      return v.leads;
    case 'CAC':
      return v.customers;
    case 'CUSTOMER_CONVERSION_RATE':
    case 'CONVERSION_RATE':
    case 'REVENUE_PER_VISITOR':
      return v.visitors;
    case 'ROAS':
    default:
      return v.visitors || v.clicks || v.impressions;
  }
}

function getExactNonProportionMetric(
  v: VariantObservationTotals,
  metric: ExperimentPrimaryMetric,
): Prisma.Decimal | null {
  switch (metric) {
    case 'CPL':
      return v.leads > 0 ? v.spend.div(v.leads) : null;
    case 'CAC':
      return v.customers > 0 ? v.spend.div(v.customers) : null;
    case 'REVENUE_PER_VISITOR':
      return v.visitors > 0 ? v.revenue.div(v.visitors) : null;
    case 'ROAS':
      return v.spend.gt(0) ? v.revenue.div(v.spend) : null;
    default:
      return null;
  }
}

export function summarizeVariantMetrics(
  v: VariantObservationTotals,
  primaryMetric: ExperimentPrimaryMetric,
): VariantMetricsSummary {
  const pct = (num: number, den: number) =>
    den > 0 ? new Decimal(num).div(den).mul(100).toFixed(2) : null;

  const ctrPct = pct(v.clicks, v.impressions);
  const clickToLeadRatePct = pct(v.leads, v.clicks);
  const leadToCustomerRatePct = pct(v.customers, v.leads);
  const customerConversionRatePct = pct(v.customers, v.visitors);
  const conversionRatePct = pct(v.conversions, v.visitors);

  const cpl = v.leads > 0 ? v.spend.div(v.leads).toFixed(2) : null;
  const cac = v.customers > 0 ? v.spend.div(v.customers).toFixed(2) : null;
  const revenuePerVisitor =
    v.visitors > 0 ? v.revenue.div(v.visitors).toFixed(2) : null;
  const roas = v.spend.gt(0) ? v.revenue.div(v.spend).toFixed(4) : null;

  const primaryMetricValue = (() => {
    switch (primaryMetric) {
      case 'CTR':
        return ctrPct;
      case 'CLICK_TO_LEAD_RATE':
        return clickToLeadRatePct;
      case 'LEAD_TO_CUSTOMER_RATE':
        return leadToCustomerRatePct;
      case 'CUSTOMER_CONVERSION_RATE':
        return customerConversionRatePct;
      case 'CONVERSION_RATE':
        return conversionRatePct;
      case 'CPL':
        return cpl;
      case 'CAC':
        return cac;
      case 'REVENUE_PER_VISITOR':
        return revenuePerVisitor;
      case 'ROAS':
        return roas;
    }
  })();

  return {
    variantId: v.variantId,
    variantName: v.variantName,
    isControl: v.isControl,
    channel: v.channel,
    impressions: v.impressions,
    reach: v.reach,
    clicks: v.clicks,
    visitors: v.visitors,
    leads: v.leads,
    qualifiedLeads: v.qualifiedLeads,
    customers: v.customers,
    conversions: v.conversions,
    revenue: v.revenue.toFixed(2),
    spend: v.spend.toFixed(2),
    ctrPct,
    clickToLeadRatePct,
    leadToCustomerRatePct,
    customerConversionRatePct,
    conversionRatePct,
    cpl,
    cac,
    revenuePerVisitor,
    roas,
    primaryMetricValue,
  };
}

export function compareControlAndTreatment(params: {
  control: VariantObservationTotals;
  treatment: VariantObservationTotals;
  primaryMetric: ExperimentPrimaryMetric;
  confidenceLevel: number;
}): VariantPairwiseComparison {
  const { control, treatment, primaryMetric, confidenceLevel } = params;
  const isProportion = PROPORTION_METRICS.has(primaryMetric);
  const sigLevelPct = 100 - confidenceLevel;

  const ctrlSummary = summarizeVariantMetrics(control, primaryMetric);
  const trtSummary = summarizeVariantMetrics(treatment, primaryMetric);

  if (!isProportion) {
    const cExact = getExactNonProportionMetric(control, primaryMetric);
    const tExact = getExactNonProportionMetric(treatment, primaryMetric);
    const absDiff =
      cExact !== null && tExact !== null ? tExact.minus(cExact).toFixed(4) : null;
    const relLift =
      cExact !== null && tExact !== null && !cExact.isZero()
        ? tExact.minus(cExact).div(cExact).mul(100).toFixed(2)
        : null;

    return {
      controlVariantId: control.variantId,
      controlVariantName: control.variantName,
      treatmentVariantId: treatment.variantId,
      treatmentVariantName: treatment.variantName,
      primaryMetric,
      isProportionMetric: false,
      controlSampleSize: control.visitors || control.clicks || control.impressions,
      treatmentSampleSize:
        treatment.visitors || treatment.clicks || treatment.impressions,
      controlRateOrValue: ctrlSummary.primaryMetricValue,
      treatmentRateOrValue: trtSummary.primaryMetricValue,
      absoluteDifference: absDiff,
      relativeLiftPct: relLift,
      standardError: null,
      confidenceIntervalLower: null,
      confidenceIntervalUpper: null,
      testStatistic: null,
      pValue: null,
      confidenceLevel,
      significanceLevelPct: sigLevelPct,
      status: 'TEST_NOT_APPLICABLE',
      explanation: `Two-proportion z-test is not applicable for continuous/ratio metric ${primaryMetric} without user-level variance observations. Descriptive comparison only.`,
    };
  }

  const c = extractProportionCounts(control, primaryMetric);
  const t = extractProportionCounts(treatment, primaryMetric);

  if (c.trials === 0 || t.trials === 0) {
    return {
      controlVariantId: control.variantId,
      controlVariantName: control.variantName,
      treatmentVariantId: treatment.variantId,
      treatmentVariantName: treatment.variantName,
      primaryMetric,
      isProportionMetric: true,
      controlSampleSize: c.trials,
      treatmentSampleSize: t.trials,
      controlRateOrValue: ctrlSummary.primaryMetricValue,
      treatmentRateOrValue: trtSummary.primaryMetricValue,
      absoluteDifference: null,
      relativeLiftPct: null,
      standardError: null,
      confidenceIntervalLower: null,
      confidenceIntervalUpper: null,
      testStatistic: null,
      pValue: null,
      confidenceLevel,
      significanceLevelPct: sigLevelPct,
      status: 'INSUFFICIENT_DATA',
      explanation: 'Zero eligible trials in Control or Treatment.',
    };
  }

  if (
    c.successes < 0 ||
    t.successes < 0 ||
    c.trials < 0 ||
    t.trials < 0 ||
    c.successes > c.trials ||
    t.successes > t.trials
  ) {
    return {
      controlVariantId: control.variantId,
      controlVariantName: control.variantName,
      treatmentVariantId: treatment.variantId,
      treatmentVariantName: treatment.variantName,
      primaryMetric,
      isProportionMetric: true,
      controlSampleSize: c.trials,
      treatmentSampleSize: t.trials,
      controlRateOrValue: ctrlSummary.primaryMetricValue,
      treatmentRateOrValue: trtSummary.primaryMetricValue,
      absoluteDifference: null,
      relativeLiftPct: null,
      standardError: null,
      confidenceIntervalLower: null,
      confidenceIntervalUpper: null,
      testStatistic: null,
      pValue: null,
      confidenceLevel,
      significanceLevelPct: sigLevelPct,
      status: 'TEST_NOT_APPLICABLE',
      explanation:
        'Binomial proportion test requires 0 <= successes <= trials for both Control and Treatment.',
    };
  }

  const p1 = c.successes / c.trials;
  const p2 = t.successes / t.trials;
  const absDiff = p2 - p1;
  const relLiftPct = p1 > 0 ? ((p2 - p1) / p1) * 100 : null;

  const pPool = (c.successes + t.successes) / (c.trials + t.trials);
  const assumptionsMet =
    c.trials >= 30 &&
    t.trials >= 30 &&
    c.trials * pPool >= 5 &&
    c.trials * (1 - pPool) >= 5 &&
    t.trials * pPool >= 5 &&
    t.trials * (1 - pPool) >= 5;

  const seDiff = Math.sqrt(
    Math.max(0, (p1 * (1 - p1)) / c.trials + (p2 * (1 - p2)) / t.trials),
  );
  const zCrit = getZCritical(confidenceLevel);
  const ciLower = (absDiff - zCrit * seDiff) * 100;
  const ciUpper = (absDiff + zCrit * seDiff) * 100;

  if (!assumptionsMet) {
    return {
      controlVariantId: control.variantId,
      controlVariantName: control.variantName,
      treatmentVariantId: treatment.variantId,
      treatmentVariantName: treatment.variantName,
      primaryMetric,
      isProportionMetric: true,
      controlSampleSize: c.trials,
      treatmentSampleSize: t.trials,
      controlRateOrValue: (p1 * 100).toFixed(2),
      treatmentRateOrValue: (p2 * 100).toFixed(2),
      absoluteDifference: (absDiff * 100).toFixed(2),
      relativeLiftPct: relLiftPct !== null ? relLiftPct.toFixed(2) : null,
      standardError: (seDiff * 100).toFixed(4),
      confidenceIntervalLower: ciLower.toFixed(2),
      confidenceIntervalUpper: ciUpper.toFixed(2),
      testStatistic: null,
      pValue: null,
      confidenceLevel,
      significanceLevelPct: sigLevelPct,
      status: 'INSUFFICIENT_DATA',
      explanation:
        'Sample size or expected success/failure count (< 5) is too small for normal-approximation z-test assumptions.',
    };
  }

  const sePool = Math.sqrt(pPool * (1 - pPool) * (1 / c.trials + 1 / t.trials));
  const zStat = sePool > 0 ? absDiff / sePool : 0;
  const pValue = Math.min(1, Math.max(0, 2 * (1 - normalCdf(Math.abs(zStat)))));
  const alpha = sigLevelPct / 100;
  const isSignificant = pValue < alpha;

  return {
    controlVariantId: control.variantId,
    controlVariantName: control.variantName,
    treatmentVariantId: treatment.variantId,
    treatmentVariantName: treatment.variantName,
    primaryMetric,
    isProportionMetric: true,
    controlSampleSize: c.trials,
    treatmentSampleSize: t.trials,
    controlRateOrValue: (p1 * 100).toFixed(2),
    treatmentRateOrValue: (p2 * 100).toFixed(2),
    absoluteDifference: (absDiff * 100).toFixed(2),
    relativeLiftPct: relLiftPct !== null ? relLiftPct.toFixed(2) : null,
    standardError: (seDiff * 100).toFixed(4),
    confidenceIntervalLower: ciLower.toFixed(2),
    confidenceIntervalUpper: ciUpper.toFixed(2),
    testStatistic: zStat.toFixed(4),
    pValue: pValue.toFixed(6),
    confidenceLevel,
    significanceLevelPct: sigLevelPct,
    status: isSignificant ? 'STATISTICALLY_SIGNIFICANT' : 'NOT_SIGNIFICANT',
    explanation: isSignificant
      ? `Two-proportion z-test p-value (${pValue.toFixed(4)}) is below α = ${alpha.toFixed(2)}. Statistical significance does not automatically imply business significance or causality.`
      : `Two-proportion z-test p-value (${pValue.toFixed(4)}) is ≥ α = ${alpha.toFixed(2)}. Observed difference may be due to random variation.`,
  };
}

export function calculateRequiredSampleSize(params: {
  baselineRatePct: number;
  minimumDetectableEffectPct: number;
  confidenceLevel?: number;
  powerPct?: number;
  variantCount?: number;
  currentSampleSize?: number;
  dailyTrafficRate?: number | null;
}): SampleSizeCalculationResult {
  const confidenceLevel = params.confidenceLevel ?? 95;
  const powerPct = params.powerPct ?? 80;
  const variantCount = Math.max(2, params.variantCount ?? 2);
  const currentSampleSize = Math.max(0, params.currentSampleSize ?? 0);

  if (
    !Number.isFinite(params.baselineRatePct) ||
    !Number.isFinite(params.minimumDetectableEffectPct)
  ) {
    throw new BadRequestError('Baseline conversion rate and MDE must be finite numbers');
  }

  const p1 = params.baselineRatePct / 100;
  const mdeRel = params.minimumDetectableEffectPct / 100;
  if (p1 <= 0 || p1 >= 1) {
    throw new BadRequestError('Baseline conversion rate must be strictly between 0% and 100%');
  }
  if (mdeRel <= 0) {
    throw new BadRequestError('Minimum detectable effect must be greater than 0%');
  }

  const p2 = p1 * (1 + mdeRel);
  if (p2 >= 1) {
    throw new BadRequestError(
      'Target conversion rate (baseline * (1 + MDE)) must be strictly less than 100%',
    );
  }
  const pBar = (p1 + p2) / 2;
  const zAlpha = getZCritical(confidenceLevel);
  const zBeta = getZBeta(powerPct);

  const numerator = Math.pow(
    zAlpha * Math.sqrt(2 * pBar * (1 - pBar)) +
      zBeta * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2)),
    2,
  );
  const denominator = Math.pow(p2 - p1, 2);
  const requiredPerVariant = Math.ceil(numerator / denominator);
  const totalRequired = requiredPerVariant * variantCount;
  const remainingSampleSize = Math.max(0, totalRequired - currentSampleSize);

  const estimatedDaysRemaining =
    params.dailyTrafficRate && params.dailyTrafficRate > 0
      ? Math.ceil(remainingSampleSize / params.dailyTrafficRate)
      : null;

  return {
    baselineRatePct: params.baselineRatePct.toFixed(2),
    minimumDetectableEffectPct: params.minimumDetectableEffectPct.toFixed(2),
    confidenceLevel,
    powerPct,
    requiredPerVariant,
    totalRequired,
    currentSampleSize,
    remainingSampleSize,
    estimatedDaysRemaining,
    assumptionsNote:
      'Two-proportion power calculation assumes independent observations, equal variant allocation, and stable traffic. Estimated duration is illustrative and not a guarantee.',
  };
}
