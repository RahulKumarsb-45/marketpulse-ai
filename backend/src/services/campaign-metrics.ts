import { Prisma } from '@prisma/client';

const Decimal = Prisma.Decimal;

export interface PerformanceRowInput {
  reportDate: Date | string;
  impressions: number;
  reach: number;
  clicks: number;
  websiteVisits: number;
  leads: number;
  qualifiedLeads: number;
  customers: number;
  conversions: number;
  revenue: string | number | Prisma.Decimal;
  actualSpend: string | number | Prisma.Decimal;
}

export interface CampaignMetricsSummary {
  totalBudget: string;
  actualSpend: string;
  remainingBudget: string;
  budgetUtilizationPct: string | null;
  budgetExceeded: boolean;
  impressions: number;
  reach: number;
  clicks: number;
  websiteVisits: number;
  leads: number;
  qualifiedLeads: number;
  customers: number;
  conversions: number;
  revenue: string;
  cogs: string | null;
  grossProfit: string | null;
  marketingContribution: string | null;
  ctrPct: string | null;
  cpc: string | null;
  cpm: string | null;
  cpl: string | null;
  cac: string | null;
  conversionRatePct: string | null;
  roas: string | null;
  marketingRoiPct: string | null;
  profitabilityAvailable: boolean;
}

function toDec(val: string | number | Prisma.Decimal | null | undefined): Prisma.Decimal {
  if (val === null || val === undefined || val === '') return new Decimal(0);
  if (val instanceof Decimal) return val;
  return new Decimal(String(val).trim());
}

export function computeCampaignMetrics(params: {
  totalBudget: string | number | Prisma.Decimal;
  unitProductCost?: string | number | Prisma.Decimal | null;
  records: PerformanceRowInput[];
}): CampaignMetricsSummary {
  const totalBudget = toDec(params.totalBudget);
  const unitCost =
    params.unitProductCost !== null && params.unitProductCost !== undefined
      ? toDec(params.unitProductCost)
      : null;

  let impressions = 0;
  let reach = 0;
  let clicks = 0;
  let websiteVisits = 0;
  let leads = 0;
  let qualifiedLeads = 0;
  let customers = 0;
  let conversions = 0;
  let revenue = new Decimal(0);
  let actualSpend = new Decimal(0);

  for (const r of params.records) {
    impressions += r.impressions;
    reach += r.reach;
    clicks += r.clicks;
    websiteVisits += r.websiteVisits;
    leads += r.leads;
    qualifiedLeads += r.qualifiedLeads;
    customers += r.customers;
    conversions += r.conversions;
    revenue = revenue.plus(toDec(r.revenue));
    actualSpend = actualSpend.plus(toDec(r.actualSpend));
  }

  const remainingBudget = totalBudget.minus(actualSpend);
  const hundred = new Decimal(100);
  const thousand = new Decimal(1000);

  const budgetUtilizationPct = totalBudget.gt(0)
    ? actualSpend.div(totalBudget).mul(hundred).toFixed(2)
    : null;
  const budgetExceeded = actualSpend.gt(totalBudget);

  const ctrPct =
    impressions > 0
      ? new Decimal(clicks).div(impressions).mul(hundred).toFixed(2)
      : null;
  const cpc = clicks > 0 ? actualSpend.div(clicks).toFixed(2) : null;
  const cpm =
    impressions > 0 ? actualSpend.div(impressions).mul(thousand).toFixed(2) : null;
  const cpl = leads > 0 ? actualSpend.div(leads).toFixed(2) : null;
  const cac = customers > 0 ? actualSpend.div(customers).toFixed(2) : null;
  const conversionRatePct =
    clicks > 0
      ? new Decimal(conversions).div(clicks).mul(hundred).toFixed(2)
      : null;
  const roas = actualSpend.gt(0) ? revenue.div(actualSpend).toFixed(4) : null;

  let cogs: string | null = null;
  let grossProfit: string | null = null;
  let marketingContribution: string | null = null;
  let marketingRoiPct: string | null = null;
  const profitabilityAvailable = unitCost !== null;

  if (unitCost !== null) {
    const cogsDec = unitCost.mul(customers);
    const grossDec = revenue.minus(cogsDec);
    const contribDec = grossDec.minus(actualSpend);
    cogs = cogsDec.toFixed(2);
    grossProfit = grossDec.toFixed(2);
    marketingContribution = contribDec.toFixed(2);
    marketingRoiPct = actualSpend.gt(0)
      ? contribDec.div(actualSpend).mul(hundred).toFixed(2)
      : null;
  }

  return {
    totalBudget: totalBudget.toFixed(2),
    actualSpend: actualSpend.toFixed(2),
    remainingBudget: remainingBudget.toFixed(2),
    budgetUtilizationPct,
    budgetExceeded,
    impressions,
    reach,
    clicks,
    websiteVisits,
    leads,
    qualifiedLeads,
    customers,
    conversions,
    revenue: revenue.toFixed(2),
    cogs,
    grossProfit,
    marketingContribution,
    ctrPct,
    cpc,
    cpm,
    cpl,
    cac,
    conversionRatePct,
    roas,
    marketingRoiPct,
    profitabilityAvailable,
  };
}

export function findMissingReportDates(
  startDate: Date,
  endDate: Date,
  records: Array<{ reportDate: Date }>,
  referenceDate = new Date(),
): string[] {
  const reportedSet = new Set(
    records.map((r) => r.reportDate.toISOString().slice(0, 10)),
  );
  const missing: string[] = [];

  const capEnd = endDate < referenceDate ? endDate : referenceDate;
  const cursor = new Date(
    Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth(), startDate.getUTCDate()),
  );
  const endUtc = new Date(
    Date.UTC(capEnd.getUTCFullYear(), capEnd.getUTCMonth(), capEnd.getUTCDate()),
  );

  // Limit to 366 days to avoid unbounded loops on very long campaigns
  let guard = 0;
  while (cursor <= endUtc && guard < 366) {
    const iso = cursor.toISOString().slice(0, 10);
    if (!reportedSet.has(iso)) {
      missing.push(iso);
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    guard += 1;
  }

  return missing;
}
