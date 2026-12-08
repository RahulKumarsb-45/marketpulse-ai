import {
  aggregateCampaigns,
  type CampaignWithPerfForAnalytics,
  computeGrowthPct,
} from './analytics-core.service';
import {
  type AnalyticsFilterInput,
  fetchFilteredWorkspaceCampaigns,
  type ResolvedDateWindow,
} from './analytics-filters';

export function computeAnalyticsOverview(data: {
  window: ResolvedDateWindow;
  currentCampaigns: CampaignWithPerfForAnalytics[];
  previousCampaigns: CampaignWithPerfForAnalytics[];
}) {
  const current = aggregateCampaigns(data.currentCampaigns);
  const previous = aggregateCampaigns(data.previousCampaigns);

  return {
    window: data.window,
    summary: current,
    previousSummary: previous,
    periodComparison: {
      revenueGrowthPct: computeGrowthPct(current.revenue, previous.revenue),
      spendGrowthPct: computeGrowthPct(current.totalSpend, previous.totalSpend),
      leadsGrowthPct: computeGrowthPct(current.leads, previous.leads),
      customersGrowthPct: computeGrowthPct(current.customers, previous.customers),
    },
    campaignCount: data.currentCampaigns.length,
    attributionNote:
      'Metrics are aggregated from manually reported and CSV-imported campaign performance records. Revenue reflects reported campaign attribution and does not imply sole causation.',
  };
}

export async function getAnalyticsOverview(
  userId: string,
  filters: AnalyticsFilterInput,
) {
  const data = await fetchFilteredWorkspaceCampaigns(userId, filters);
  return computeAnalyticsOverview(data);
}
