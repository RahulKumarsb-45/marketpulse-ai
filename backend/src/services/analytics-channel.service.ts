import { CAMPAIGN_CHANNELS } from '../validators/campaign.validator';
import {
  aggregateCampaigns,
  type CampaignWithPerfForAnalytics,
} from './analytics-core.service';
import {
  type AnalyticsFilterInput,
  fetchFilteredWorkspaceCampaigns,
  type ResolvedDateWindow,
} from './analytics-filters';

export function computeChannelAnalytics(data: {
  window: ResolvedDateWindow;
  currentCampaigns: CampaignWithPerfForAnalytics[];
}) {
  const channels = CAMPAIGN_CHANNELS.map((channelName) => {
    const matching = data.currentCampaigns.filter((c) => c.channel === channelName);
    const summary = aggregateCampaigns(matching);
    const insufficientData = !summary.hasData || summary.recordCount === 0;

    return {
      channel: channelName,
      campaignCount: matching.length,
      insufficientData,
      ...summary,
    };
  });

  return {
    window: data.window,
    channels,
  };
}

export async function getChannelAnalytics(
  userId: string,
  filters: AnalyticsFilterInput,
) {
  const data = await fetchFilteredWorkspaceCampaigns(userId, filters);
  return computeChannelAnalytics(data);
}
