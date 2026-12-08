import { Prisma } from '@prisma/client';
import { BadRequestError } from '../lib/errors';

const Decimal = Prisma.Decimal;

export interface CampaignWithPerfForAnalytics {
  id: string;
  name: string;
  objective: string;
  channel: string;
  campaignType: string;
  status: string;
  currency: string;
  totalBudget: Prisma.Decimal;
  business: { id: string; name: string; currency: string };
  product: { id: string; name: string; basicCost: Prisma.Decimal } | null;
  performance: Array<{
    reportDate: Date;
    impressions: number;
    reach: number;
    clicks: number;
    websiteVisits: number;
    leads: number;
    qualifiedLeads: number;
    customers: number;
    conversions: number;
    revenue: Prisma.Decimal;
    actualSpend: Prisma.Decimal;
  }>;
}

export interface AggregateAnalyticsSummary {
  totalSpend: string;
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
  averageCac: string | null;
  averageCpl: string | null;
  overallCtrPct: string | null;
  overallCpc: string | null;
  overallCpm: string | null;
  overallConversionRatePct: string | null;
  overallRoas: string | null;
  marketingRoiPct: string | null;
  profitabilityAvailable: boolean;
  missingCostCampaignCount: number;
  recordCount: number;
  hasData: boolean;
}

export function assertSingleCurrency(
  campaigns: CampaignWithPerfForAnalytics[],
): string | null {
  const distinctCurrencies = new Set<string>();
  for (const camp of campaigns) {
    if (camp.performance.length === 0) continue;
    const cur = (camp.business?.currency || camp.currency || '').trim().toUpperCase();
    if (cur) distinctCurrencies.add(cur);
  }
  if (distinctCurrencies.size > 1) {
    throw new BadRequestError(
      `Cannot aggregate monetary metrics across multiple currencies (${Array.from(distinctCurrencies).sort().join(', ')}) without currency conversion. Please filter by a specific business.`,
    );
  }
  return distinctCurrencies.size === 1
    ? Array.from(distinctCurrencies)[0]
    : null;
}

export function aggregateCampaigns(
  campaigns: CampaignWithPerfForAnalytics[],
): AggregateAnalyticsSummary {
  assertSingleCurrency(campaigns);
  let totalSpend = new Decimal(0);
  let totalRevenue = new Decimal(0);
  let totalCogs = new Decimal(0);
  let impressions = 0;
  let reach = 0;
  let clicks = 0;
  let websiteVisits = 0;
  let leads = 0;
  let qualifiedLeads = 0;
  let customers = 0;
  let conversions = 0;
  let recordCount = 0;

  let campaignsWithRecords = 0;
  let missingCostCampaignCount = 0;

  for (const camp of campaigns) {
    if (camp.performance.length === 0) continue;
    campaignsWithRecords += 1;

    let campCustomers = 0;
    for (const r of camp.performance) {
      recordCount += 1;
      impressions += r.impressions;
      reach += r.reach;
      clicks += r.clicks;
      websiteVisits += r.websiteVisits;
      leads += r.leads;
      qualifiedLeads += r.qualifiedLeads;
      customers += r.customers;
      campCustomers += r.customers;
      conversions += r.conversions;
      totalRevenue = totalRevenue.plus(r.revenue);
      totalSpend = totalSpend.plus(r.actualSpend);
    }

    if (camp.product?.basicCost !== undefined && camp.product?.basicCost !== null) {
      totalCogs = totalCogs.plus(camp.product.basicCost.mul(campCustomers));
    } else {
      missingCostCampaignCount += 1;
    }
  }

  const hundred = new Decimal(100);
  const thousand = new Decimal(1000);
  const hasData = recordCount > 0;

  const profitabilityAvailable =
    hasData && campaignsWithRecords > 0 && missingCostCampaignCount === 0;

  const grossProfitDec = profitabilityAvailable ? totalRevenue.minus(totalCogs) : null;
  const contributionDec =
    grossProfitDec !== null ? grossProfitDec.minus(totalSpend) : null;

  return {
    totalSpend: totalSpend.toFixed(2),
    impressions,
    reach,
    clicks,
    websiteVisits,
    leads,
    qualifiedLeads,
    customers,
    conversions,
    revenue: totalRevenue.toFixed(2),
    cogs: profitabilityAvailable ? totalCogs.toFixed(2) : null,
    grossProfit: grossProfitDec ? grossProfitDec.toFixed(2) : null,
    marketingContribution: contributionDec ? contributionDec.toFixed(2) : null,
    averageCac: customers > 0 ? totalSpend.div(customers).toFixed(2) : null,
    averageCpl: leads > 0 ? totalSpend.div(leads).toFixed(2) : null,
    overallCtrPct:
      impressions > 0
        ? new Decimal(clicks).div(impressions).mul(hundred).toFixed(2)
        : null,
    overallCpc: clicks > 0 ? totalSpend.div(clicks).toFixed(2) : null,
    overallCpm:
      impressions > 0 ? totalSpend.div(impressions).mul(thousand).toFixed(2) : null,
    overallConversionRatePct:
      clicks > 0
        ? new Decimal(conversions).div(clicks).mul(hundred).toFixed(2)
        : null,
    overallRoas: totalSpend.gt(0) ? totalRevenue.div(totalSpend).toFixed(4) : null,
    marketingRoiPct:
      contributionDec !== null && totalSpend.gt(0)
        ? contributionDec.div(totalSpend).mul(hundred).toFixed(2)
        : null,
    profitabilityAvailable,
    missingCostCampaignCount,
    recordCount,
    hasData,
  };
}

export function computeGrowthPct(
  currentVal: string | number,
  previousVal: string | number,
): string | null {
  const cur = new Decimal(String(currentVal));
  const prev = new Decimal(String(previousVal));
  if (prev.lte(0)) return null;
  return cur.minus(prev).div(prev).mul(100).toFixed(2);
}

export function computeFunnelMetrics(summary: {
  impressions: number;
  clicks: number;
  leads: number;
  qualifiedLeads: number;
  customers: number;
  conversions: number;
}) {
  const pct = (num: number, den: number) =>
    den > 0 ? new Decimal(num).div(den).mul(100).toFixed(2) : null;

  const stages = [
    {
      stage: 'Impressions',
      count: summary.impressions,
      conversionFromPreviousPct: null as string | null,
      dropOffCount: null as number | null,
      dropOffPct: null as string | null,
    },
    {
      stage: 'Clicks',
      count: summary.clicks,
      conversionFromPreviousPct: pct(summary.clicks, summary.impressions),
      dropOffCount:
        summary.impressions > 0 ? summary.impressions - summary.clicks : null,
      dropOffPct:
        summary.impressions > 0
          ? new Decimal(summary.impressions - summary.clicks)
              .div(summary.impressions)
              .mul(100)
              .toFixed(2)
          : null,
    },
    {
      stage: 'Leads',
      count: summary.leads,
      conversionFromPreviousPct: pct(summary.leads, summary.clicks),
      dropOffCount: summary.clicks > 0 ? summary.clicks - summary.leads : null,
      dropOffPct:
        summary.clicks > 0
          ? new Decimal(summary.clicks - summary.leads)
              .div(summary.clicks)
              .mul(100)
              .toFixed(2)
          : null,
    },
    {
      stage: 'Qualified Leads',
      count: summary.qualifiedLeads,
      conversionFromPreviousPct: pct(summary.qualifiedLeads, summary.leads),
      dropOffCount:
        summary.leads > 0 ? summary.leads - summary.qualifiedLeads : null,
      dropOffPct:
        summary.leads > 0
          ? new Decimal(summary.leads - summary.qualifiedLeads)
              .div(summary.leads)
              .mul(100)
              .toFixed(2)
          : null,
    },
    {
      stage: 'Customers',
      count: summary.customers,
      conversionFromPreviousPct: pct(summary.customers, summary.qualifiedLeads),
      dropOffCount:
        summary.qualifiedLeads > 0
          ? summary.qualifiedLeads - summary.customers
          : null,
      dropOffPct:
        summary.qualifiedLeads > 0
          ? new Decimal(summary.qualifiedLeads - summary.customers)
              .div(summary.qualifiedLeads)
              .mul(100)
              .toFixed(2)
          : null,
    },
    {
      stage: 'Conversions',
      count: summary.conversions,
      conversionFromPreviousPct: null as string | null,
      dropOffCount: null as number | null,
      dropOffPct: null as string | null,
    },
  ];

  return {
    stages,
    rates: {
      impressionToClickPct: pct(summary.clicks, summary.impressions),
      clickToLeadPct: pct(summary.leads, summary.clicks),
      leadQualificationPct: pct(summary.qualifiedLeads, summary.leads),
      qualifiedLeadToCustomerPct: pct(summary.customers, summary.qualifiedLeads),
      clickToCustomerPct: pct(summary.customers, summary.clicks),
      overallImpressionToCustomerPct: pct(summary.customers, summary.impressions),
    },
  };
}
