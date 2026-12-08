import {
  aggregateCampaigns,
  type CampaignWithPerfForAnalytics,
} from './analytics-core.service';
import {
  type AnalyticsFilterInput,
  fetchFilteredWorkspaceCampaigns,
  type ResolvedDateWindow,
} from './analytics-filters';

export function computeCampaignIntelligenceAnalytics(data: {
  window: ResolvedDateWindow;
  currentCampaigns: CampaignWithPerfForAnalytics[];
}) {
  const enriched = data.currentCampaigns.map((camp) => {
    const agg = aggregateCampaigns([camp]);
    const budgetExceeded = Number(agg.totalSpend) > Number(camp.totalBudget.toFixed(2));

    // Declining performance check: compare second half ROAS/CTR vs first half when >= 4 records exist
    let decliningPerformance = false;
    if (camp.performance.length >= 4) {
      const mid = Math.floor(camp.performance.length / 2);
      const firstHalf = aggregateCampaigns([
        { ...camp, performance: camp.performance.slice(0, mid) },
      ]);
      const secondHalf = aggregateCampaigns([
        { ...camp, performance: camp.performance.slice(mid) },
      ]);
      if (
        firstHalf.overallRoas !== null &&
        secondHalf.overallRoas !== null &&
        Number(secondHalf.overallRoas) < Number(firstHalf.overallRoas) * 0.85
      ) {
        decliningPerformance = true;
      }
    }

    return {
      campaignId: camp.id,
      campaignName: camp.name,
      businessName: camp.business.name,
      channel: camp.channel,
      objective: camp.objective,
      status: camp.status,
      totalBudget: camp.totalBudget.toFixed(2),
      budgetExceeded,
      decliningPerformance,
      insufficientData: agg.recordCount === 0,
      ...agg,
    };
  });

  const withData = enriched.filter((c) => !c.insufficientData);

  return {
    window: data.window,
    campaigns: enriched,
    rankings: {
      topByRevenue: [...withData]
        .sort((a, b) => Number(b.revenue) - Number(a.revenue))
        .slice(0, 5),
      topByContribution: [...withData]
        .filter((c) => c.marketingContribution !== null)
        .sort(
          (a, b) =>
            Number(b.marketingContribution) - Number(a.marketingContribution),
        )
        .slice(0, 5),
      lowestCac: [...withData]
        .filter((c) => c.averageCac !== null)
        .sort((a, b) => Number(a.averageCac) - Number(b.averageCac))
        .slice(0, 5),
      highestConversionRate: [...withData]
        .filter((c) => c.overallConversionRatePct !== null)
        .sort(
          (a, b) =>
            Number(b.overallConversionRatePct) - Number(a.overallConversionRatePct),
        )
        .slice(0, 5),
      exceedingBudget: enriched.filter((c) => c.budgetExceeded),
      decliningPerformance: enriched.filter((c) => c.decliningPerformance),
      insufficientData: enriched.filter((c) => c.insufficientData),
    },
  };
}

export async function getCampaignIntelligenceAnalytics(
  userId: string,
  filters: AnalyticsFilterInput,
) {
  const data = await fetchFilteredWorkspaceCampaigns(userId, filters);
  return computeCampaignIntelligenceAnalytics(data);
}
