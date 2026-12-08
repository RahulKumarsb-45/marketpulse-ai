import { Prisma } from '@prisma/client';
import { CAMPAIGN_CHANNELS } from '../validators/campaign.validator';
import { aggregateCampaigns } from './analytics-core.service';
import {
  type AnalyticsFilterInput,
  fetchFilteredWorkspaceCampaigns,
} from './analytics-filters';

const Decimal = Prisma.Decimal;

export async function getCustomerAcquisitionAnalytics(
  userId: string,
  filters: AnalyticsFilterInput,
) {
  const { window, currentCampaigns } = await fetchFilteredWorkspaceCampaigns(
    userId,
    filters,
  );

  const summary = aggregateCampaigns(currentCampaigns);

  const leadQualificationRatePct =
    summary.leads > 0
      ? new Decimal(summary.qualifiedLeads).div(summary.leads).mul(100).toFixed(2)
      : null;

  const leadToCustomerRatePct =
    summary.leads > 0
      ? new Decimal(summary.customers).div(summary.leads).mul(100).toFixed(2)
      : null;

  const byChannel = CAMPAIGN_CHANNELS.map((channelName) => {
    const matching = currentCampaigns.filter((c) => c.channel === channelName);
    const agg = aggregateCampaigns(matching);
    return {
      channel: channelName,
      leads: agg.leads,
      qualifiedLeads: agg.qualifiedLeads,
      customers: agg.customers,
      cpl: agg.averageCpl,
      cac: agg.averageCac,
      totalSpend: agg.totalSpend,
      hasData: agg.hasData,
    };
  }).filter((c) => c.hasData);

  const byCampaign = currentCampaigns
    .map((camp) => {
      const agg = aggregateCampaigns([camp]);
      return {
        campaignId: camp.id,
        campaignName: camp.name,
        channel: camp.channel,
        leads: agg.leads,
        qualifiedLeads: agg.qualifiedLeads,
        customers: agg.customers,
        cpl: agg.averageCpl,
        cac: agg.averageCac,
        hasData: agg.hasData,
      };
    })
    .filter((c) => c.hasData);

  const dailyMap = new Map<
    string,
    { leads: number; customers: number; spend: Prisma.Decimal }
  >();
  for (const camp of currentCampaigns) {
    for (const r of camp.performance) {
      const key = r.reportDate.toISOString().slice(0, 10);
      const existing = dailyMap.get(key) ?? {
        leads: 0,
        customers: 0,
        spend: new Decimal(0),
      };
      existing.leads += r.leads;
      existing.customers += r.customers;
      existing.spend = existing.spend.plus(r.actualSpend);
      dailyMap.set(key, existing);
    }
  }

  const trends = Array.from(dailyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, val]) => ({
      date,
      leads: val.leads,
      customers: val.customers,
      cac: val.customers > 0 ? val.spend.div(val.customers).toFixed(2) : null,
    }));

  return {
    window,
    summary: {
      totalLeads: summary.leads,
      qualifiedLeads: summary.qualifiedLeads,
      totalCustomers: summary.customers,
      cpl: summary.averageCpl,
      cac: summary.averageCac,
      leadQualificationRatePct,
      leadToCustomerRatePct,
    },
    byChannel,
    byCampaign,
    trends,
    limitationNote:
      'Customer Lifetime Value (CLV) and cohort retention metrics are not calculated because customer-level longitudinal transaction history is not stored in this phase.',
  };
}
