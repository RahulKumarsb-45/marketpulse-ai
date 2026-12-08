import { aggregateCampaigns } from './analytics-core.service';
import {
  type AnalyticsFilterInput,
  fetchFilteredWorkspaceCampaigns,
} from './analytics-filters';
import { CAMPAIGN_CHANNELS } from '../validators/campaign.validator';

export async function getProfitabilityAnalytics(
  userId: string,
  filters: AnalyticsFilterInput,
) {
  const { window, currentCampaigns } = await fetchFilteredWorkspaceCampaigns(
    userId,
    filters,
  );

  const summary = aggregateCampaigns(currentCampaigns);

  const campaignRows = currentCampaigns.map((camp) => {
    const agg = aggregateCampaigns([camp]);
    const contribNum =
      agg.marketingContribution !== null ? Number(agg.marketingContribution) : null;
    const classification =
      !agg.hasData || !agg.profitabilityAvailable
        ? 'INSUFFICIENT_COST_DATA'
        : contribNum !== null && contribNum > 0
          ? 'PROFITABLE'
          : 'LOSS_MAKING';

    return {
      campaignId: camp.id,
      campaignName: camp.name,
      businessName: camp.business.name,
      channel: camp.channel,
      productName: camp.product?.name ?? null,
      classification,
      ...agg,
    };
  });

  const byChannel = CAMPAIGN_CHANNELS.map((channelName) => {
    const matching = currentCampaigns.filter((c) => c.channel === channelName);
    const agg = aggregateCampaigns(matching);
    return {
      channel: channelName,
      ...agg,
    };
  }).filter((c) => c.hasData);

  const businessIds = Array.from(
    new Set(currentCampaigns.map((c) => c.business.id)),
  );
  const byBusiness = businessIds.map((bizId) => {
    const matching = currentCampaigns.filter((c) => c.business.id === bizId);
    const agg = aggregateCampaigns(matching);
    return {
      businessId: bizId,
      businessName: matching[0].business.name,
      ...agg,
    };
  });

  return {
    window,
    summary,
    profitableCampaigns: campaignRows.filter((r) => r.classification === 'PROFITABLE'),
    lossMakingCampaigns: campaignRows.filter((r) => r.classification === 'LOSS_MAKING'),
    insufficientCostCampaigns: campaignRows.filter(
      (r) => r.classification === 'INSUFFICIENT_COST_DATA',
    ),
    byChannel,
    byBusiness,
    financialDefinitionsNote:
      'Gross Profit = Revenue - COGS. Marketing Contribution = Gross Profit - Marketing Spend. Marketing Contribution is NOT company-wide Net Profit (operating expenses are excluded). Campaigns without linked product unit cost are marked N/A.',
  };
}
