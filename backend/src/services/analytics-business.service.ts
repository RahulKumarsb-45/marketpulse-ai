import { prisma } from '../lib/prisma';
import {
  aggregateCampaigns,
  computeFunnelMetrics,
} from './analytics-core.service';
import {
  type AnalyticsFilterInput,
  fetchFilteredWorkspaceCampaigns,
} from './analytics-filters';

export async function getWorkspaceBusinessAnalytics(
  userId: string,
  filters: AnalyticsFilterInput,
) {
  const { window, currentCampaigns } = await fetchFilteredWorkspaceCampaigns(
    userId,
    filters,
  );

  const byBizMap = new Map<string, typeof currentCampaigns>();
  for (const camp of currentCampaigns) {
    const list = byBizMap.get(camp.business.id) ?? [];
    list.push(camp);
    byBizMap.set(camp.business.id, list);
  }

  const businesses = Array.from(byBizMap.entries()).map(([businessId, list]) => {
    const agg = aggregateCampaigns(list);
    return {
      businessId,
      businessName: list[0].business.name,
      currency: list[0].business.currency,
      campaignCount: list.length,
      ...agg,
    };
  });

  return {
    window,
    businesses,
  };
}

// Completely isolated from real workspace data
export async function getDemoBusinessAnalytics() {
  const profiles = await prisma.demoBusinessProfile.findMany({
    orderBy: { createdAt: 'asc' },
  });

  return {
    disclaimer: 'DEMO DATA — FICTIONAL BUSINESS — NOT REAL CUSTOMER DATA',
    businesses: profiles.map((p) => {
      const dash = p.dashboardJson as {
        disclaimer: string;
        location: string;
        campaignDuration: string;
        summary: {
          totalAllocatedSpend: string;
          clicks: string;
          leads: string;
          customers: string;
          revenue: string;
          grossProfit: string;
          marketingContribution: string;
          cac: string | null;
          roas: string | null;
          marketingRoiPct: string | null;
        };
        channels: Array<{
          channelName: string;
          allocatedBudget: string;
          clicks: string;
          leads: string;
          customers: string;
          revenue: string;
          marketingContribution: string;
          roas: string | null;
        }>;
        campaigns: Array<{
          name: string;
          channel: string;
          status: string;
          budget: string;
        }>;
      };

      const clicksNum = Math.round(Number(dash.summary.clicks));
      const leadsNum = Math.round(Number(dash.summary.leads));
      const customersNum = Math.round(Number(dash.summary.customers));

      const funnel = computeFunnelMetrics({
        impressions: clicksNum * 20, // illustrative impressions only when not explicitly stored
        clicks: clicksNum,
        leads: leadsNum,
        qualifiedLeads: leadsNum,
        customers: customersNum,
        conversions: customersNum,
      });

      return {
        slug: p.slug,
        name: p.name,
        category: p.category,
        exampleProduct: p.exampleProduct,
        currency: p.currency,
        disclaimer: p.disclaimer,
        location: dash.location,
        campaignDuration: dash.campaignDuration,
        summary: dash.summary,
        channels: dash.channels,
        campaigns: dash.campaigns,
        funnel,
      };
    }),
  };
}
