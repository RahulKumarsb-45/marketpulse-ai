import { Prisma } from '@prisma/client';
import {
  aggregateCampaigns,
  computeGrowthPct,
} from './analytics-core.service';
import {
  type AnalyticsFilterInput,
  fetchFilteredWorkspaceCampaigns,
} from './analytics-filters';

const Decimal = Prisma.Decimal;

function groupPeriodKey(date: Date, granularity: 'daily' | 'weekly' | 'monthly'): string {
  const iso = date.toISOString().slice(0, 10);
  if (granularity === 'daily') return iso;
  if (granularity === 'monthly') return iso.slice(0, 7);

  // ISO week start (Monday) in UTC
  const d = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() - day + 1);
  return d.toISOString().slice(0, 10);
}

export async function getRevenueAnalytics(
  userId: string,
  filters: AnalyticsFilterInput,
) {
  const { window, currentCampaigns, previousCampaigns } =
    await fetchFilteredWorkspaceCampaigns(userId, filters);

  const current = aggregateCampaigns(currentCampaigns);
  const previous = aggregateCampaigns(previousCampaigns);
  const revenueGrowthPct = computeGrowthPct(current.revenue, previous.revenue);

  const byCampaign = currentCampaigns.map((c) => {
    const agg = aggregateCampaigns([c]);
    return {
      campaignId: c.id,
      campaignName: c.name,
      channel: c.channel,
      businessName: c.business.name,
      revenue: agg.revenue,
      spend: agg.totalSpend,
      roas: agg.overallRoas,
    };
  });

  const channelMap = new Map<string, Prisma.Decimal>();
  const businessMap = new Map<string, { name: string; revenue: Prisma.Decimal }>();
  const productMap = new Map<string, { name: string; revenue: Prisma.Decimal }>();
  const dailyMap = new Map<string, Prisma.Decimal>();
  const weeklyMap = new Map<string, Prisma.Decimal>();
  const monthlyMap = new Map<string, Prisma.Decimal>();

  for (const c of currentCampaigns) {
    for (const r of c.performance) {
      channelMap.set(
        c.channel,
        (channelMap.get(c.channel) ?? new Decimal(0)).plus(r.revenue),
      );

      const bizEntry = businessMap.get(c.business.id) ?? {
        name: c.business.name,
        revenue: new Decimal(0),
      };
      bizEntry.revenue = bizEntry.revenue.plus(r.revenue);
      businessMap.set(c.business.id, bizEntry);

      const prodKey = c.product?.id ?? 'UNLINKED';
      const prodName = c.product?.name ?? 'Unlinked / No Product Selected';
      const prodEntry = productMap.get(prodKey) ?? {
        name: prodName,
        revenue: new Decimal(0),
      };
      prodEntry.revenue = prodEntry.revenue.plus(r.revenue);
      productMap.set(prodKey, prodEntry);

      const dKey = groupPeriodKey(r.reportDate, 'daily');
      dailyMap.set(dKey, (dailyMap.get(dKey) ?? new Decimal(0)).plus(r.revenue));

      const wKey = groupPeriodKey(r.reportDate, 'weekly');
      weeklyMap.set(wKey, (weeklyMap.get(wKey) ?? new Decimal(0)).plus(r.revenue));

      const mKey = groupPeriodKey(r.reportDate, 'monthly');
      monthlyMap.set(mKey, (monthlyMap.get(mKey) ?? new Decimal(0)).plus(r.revenue));
    }
  }

  const sortSeries = (map: Map<string, Prisma.Decimal>) =>
    Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([period, val]) => ({ period, revenue: val.toFixed(2) }));

  return {
    window,
    totalRevenue: current.revenue,
    previousPeriodRevenue: previous.revenue,
    revenueGrowthPct,
    byCampaign,
    byChannel: Array.from(channelMap.entries()).map(([channel, rev]) => ({
      channel,
      revenue: rev.toFixed(2),
    })),
    byBusiness: Array.from(businessMap.entries()).map(([businessId, val]) => ({
      businessId,
      businessName: val.name,
      revenue: val.revenue.toFixed(2),
    })),
    byProduct: Array.from(productMap.entries()).map(([productId, val]) => ({
      productId,
      productName: val.name,
      revenue: val.revenue.toFixed(2),
    })),
    daily: sortSeries(dailyMap),
    weekly: sortSeries(weeklyMap),
    monthly: sortSeries(monthlyMap),
    attributionDisclaimer:
      'Revenue is sourced exclusively from stored campaign performance records (manual entry or CSV import), not simulated projections. Reported campaign revenue reflects direct user attribution and may not represent sole marketing causality.',
  };
}
