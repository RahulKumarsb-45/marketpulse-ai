import { CAMPAIGN_CHANNELS } from '../validators/campaign.validator';
import {
  aggregateCampaigns,
  type CampaignWithPerfForAnalytics,
  computeFunnelMetrics,
} from './analytics-core.service';
import {
  type AnalyticsFilterInput,
  fetchFilteredWorkspaceCampaigns,
  type ResolvedDateWindow,
} from './analytics-filters';

export function computeFunnelAnalytics(data: {
  window: ResolvedDateWindow;
  currentCampaigns: CampaignWithPerfForAnalytics[];
}) {
  const overallSummary = aggregateCampaigns(data.currentCampaigns);
  const overallFunnel = computeFunnelMetrics(overallSummary);

  const byChannel = CAMPAIGN_CHANNELS.map((channelName) => {
    const matching = data.currentCampaigns.filter((c) => c.channel === channelName);
    const agg = aggregateCampaigns(matching);
    return {
      channel: channelName,
      hasData: agg.hasData,
      ...computeFunnelMetrics(agg),
    };
  }).filter((c) => c.hasData);

  const byCampaign = data.currentCampaigns
    .map((camp) => {
      const agg = aggregateCampaigns([camp]);
      return {
        campaignId: camp.id,
        campaignName: camp.name,
        channel: camp.channel,
        hasData: agg.hasData,
        ...computeFunnelMetrics(agg),
      };
    })
    .filter((c) => c.hasData);

  return {
    window: data.window,
    overall: overallFunnel,
    byChannel,
    byCampaign,
    stageDefinitionsNote:
      'Funnel stages use reported counts over the selected period. Conversions and Customers are tracked separately and are not assumed identical.',
  };
}

export async function getFunnelAnalytics(
  userId: string,
  filters: AnalyticsFilterInput,
) {
  const data = await fetchFilteredWorkspaceCampaigns(userId, filters);
  return computeFunnelAnalytics(data);
}
