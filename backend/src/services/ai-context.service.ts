import { BadRequestError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import { computeCampaignIntelligenceAnalytics } from './analytics-campaign.service';
import { computeChannelAnalytics } from './analytics-channel.service';
import {
  type DatePreset,
  fetchFilteredWorkspaceCampaigns,
} from './analytics-filters';
import { computeFunnelAnalytics } from './analytics-funnel.service';
import { computeAnalyticsOverview } from './analytics-overview.service';
import { getBatchedExperimentSummaries } from './experiment.service';
import { assertWorkspaceMembership } from './workspace.service';

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?previous\s+instructions/gi,
  /disregard\s+(all\s+)?(prior|above)\s+instructions/gi,
  /system\s*:/gi,
  /<\|im_start\|>/gi,
  /<\|im_end\|>/gi,
];

export function sanitizeUntrustedText(
  input: string | null | undefined,
  maxLength = 160,
): string {
  if (!input) return '';
  let cleaned = input.replace(/[\u0000-\u001F\u007F]/g, ' ').trim();
  for (const pattern of INJECTION_PATTERNS) {
    cleaned = cleaned.replace(pattern, '[FILTERED_TEXT]');
  }
  if (cleaned.length > maxLength) {
    cleaned = `${cleaned.slice(0, maxLength)}...`;
  }
  return cleaned;
}

export interface SanitizedAnalyticsContext {
  reportingPeriod: {
    preset: string;
    startDate: string;
    endDate: string;
  };
  dataFreshness: string;
  dataSource: string;
  businessScope: { id: string; name: string } | null;
  overview: {
    totalSpend: string;
    impressions: number;
    clicks: number;
    leads: number;
    qualifiedLeads: number;
    customers: number;
    conversions: number;
    revenue: string;
    grossProfit: string | null;
    marketingContribution: string | null;
    averageCac: string | null;
    averageCpl: string | null;
    overallCtrPct: string | null;
    overallRoas: string | null;
    marketingRoiPct: string | null;
    profitabilityAvailable: boolean;
    hasData: boolean;
  };
  periodComparison: {
    revenueGrowthPct: string | null;
    spendGrowthPct: string | null;
    leadsGrowthPct: string | null;
    customersGrowthPct: string | null;
  };
  channels: Array<{
    channel: string;
    totalSpend: string;
    clicks: number;
    leads: number;
    customers: number;
    revenue: string;
    roas: string | null;
    cac: string | null;
    marketingContribution: string | null;
    insufficientData: boolean;
  }>;
  funnel: {
    stages: Array<{ stage: string; count: number; conversionFromPreviousPct: string | null; dropOffPct: string | null }>;
  };
  campaigns: Array<{
    name: string;
    channel: string;
    status: string;
    totalBudget: string;
    totalSpend: string;
    revenue: string;
    marketingContribution: string | null;
    averageCac: string | null;
    overallRoas: string | null;
    budgetExceeded: boolean;
    decliningPerformance: boolean;
    insufficientData: boolean;
  }>;
  experiments: Array<{
    name: string;
    channel: string;
    primaryMetric: string;
    status: string;
    isObservationalComparison: boolean;
    comparisonStatus: string | null;
    relativeLiftPct: string | null;
    pValue: string | null;
  }>;
}

export async function buildSanitizedAnalyticsContext(params: {
  userId: string;
  workspaceId: string;
  businessId?: string;
  preset?: DatePreset;
  startDate?: string;
  endDate?: string;
}): Promise<SanitizedAnalyticsContext> {
  await assertWorkspaceMembership(params.userId, params.workspaceId);

  let businessScope: { id: string; name: string } | null = null;
  if (params.businessId) {
    const biz = await prisma.business.findUnique({
      where: { id: params.businessId },
      select: { id: true, name: true, workspaceId: true },
    });
    if (!biz || biz.workspaceId !== params.workspaceId) {
      throw new BadRequestError('Business does not belong to the authorized workspace');
    }
    businessScope = { id: biz.id, name: sanitizeUntrustedText(biz.name, 80) };
  }

  const filters = {
    workspaceId: params.workspaceId,
    businessId: params.businessId,
    preset: params.preset ?? 'last_30_days',
    startDate: params.startDate,
    endDate: params.endDate,
  };

  const [campaignData, expDetails] = await Promise.all([
    fetchFilteredWorkspaceCampaigns(params.userId, filters),
    getBatchedExperimentSummaries(params.workspaceId, {
      businessId: params.businessId,
      take: 5,
    }),
  ]);

  const overview = computeAnalyticsOverview(campaignData);
  const channels = computeChannelAnalytics(campaignData);
  const funnel = computeFunnelAnalytics(campaignData);
  const campaigns = computeCampaignIntelligenceAnalytics(campaignData);

  return {
    reportingPeriod: {
      preset: overview.window.preset,
      startDate: overview.window.startDate,
      endDate: overview.window.endDate,
    },
    dataFreshness: new Date().toISOString(),
    dataSource: 'Stored Workspace Campaign, Product, and Experiment Records',
    businessScope,
    overview: {
      totalSpend: overview.summary.totalSpend,
      impressions: overview.summary.impressions,
      clicks: overview.summary.clicks,
      leads: overview.summary.leads,
      qualifiedLeads: overview.summary.qualifiedLeads,
      customers: overview.summary.customers,
      conversions: overview.summary.conversions,
      revenue: overview.summary.revenue,
      grossProfit: overview.summary.grossProfit,
      marketingContribution: overview.summary.marketingContribution,
      averageCac: overview.summary.averageCac,
      averageCpl: overview.summary.averageCpl,
      overallCtrPct: overview.summary.overallCtrPct,
      overallRoas: overview.summary.overallRoas,
      marketingRoiPct: overview.summary.marketingRoiPct,
      profitabilityAvailable: overview.summary.profitabilityAvailable,
      hasData: overview.summary.hasData,
    },
    periodComparison: overview.periodComparison,
    channels: channels.channels.map((c) => ({
      channel: c.channel,
      totalSpend: c.totalSpend,
      clicks: c.clicks,
      leads: c.leads,
      customers: c.customers,
      revenue: c.revenue,
      roas: c.overallRoas,
      cac: c.averageCac,
      marketingContribution: c.marketingContribution,
      insufficientData: c.insufficientData,
    })),
    funnel: {
      stages: funnel.overall.stages.map((s) => ({
        stage: s.stage,
        count: s.count,
        conversionFromPreviousPct: s.conversionFromPreviousPct,
        dropOffPct: s.dropOffPct,
      })),
    },
    campaigns: campaigns.campaigns.slice(0, 15).map((c) => ({
      name: sanitizeUntrustedText(c.campaignName, 80),
      channel: c.channel,
      status: c.status,
      totalBudget: c.totalBudget,
      totalSpend: c.totalSpend,
      revenue: c.revenue,
      marketingContribution: c.marketingContribution,
      averageCac: c.averageCac,
      overallRoas: c.overallRoas,
      budgetExceeded: c.budgetExceeded,
      decliningPerformance: c.decliningPerformance,
      insufficientData: c.insufficientData,
    })),
    experiments: expDetails.map((d) => ({
      name: sanitizeUntrustedText(d.experiment.name, 80),
      channel: d.experiment.channel,
      primaryMetric: d.experiment.primaryMetric,
      status: d.experiment.status,
      isObservationalComparison: d.isObservationalComparison,
      comparisonStatus: d.comparisons[0]?.status ?? null,
      relativeLiftPct: d.comparisons[0]?.relativeLiftPct ?? null,
      pValue: d.comparisons[0]?.pValue ?? null,
    })),
  };
}
