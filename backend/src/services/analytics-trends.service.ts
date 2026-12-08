import { Prisma } from '@prisma/client';
import { assertSingleCurrency } from './analytics-core.service';
import {
  type AnalyticsFilterInput,
  fetchFilteredWorkspaceCampaigns,
} from './analytics-filters';

const Decimal = Prisma.Decimal;

export type TrendGranularity = 'daily' | 'weekly' | 'monthly';

function getBucketKey(date: Date, granularity: TrendGranularity): string {
  const iso = date.toISOString().slice(0, 10);
  if (granularity === 'daily') return iso;
  if (granularity === 'monthly') return iso.slice(0, 7);

  const d = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() - day + 1);
  return d.toISOString().slice(0, 10);
}

export async function getTrendAnalytics(
  userId: string,
  filters: AnalyticsFilterInput & { granularity?: TrendGranularity },
) {
  const granularity: TrendGranularity = filters.granularity ?? 'daily';
  const { window, currentCampaigns } = await fetchFilteredWorkspaceCampaigns(
    userId,
    filters,
  );
  assertSingleCurrency(currentCampaigns);

  // Only aggregate periods that actually have stored records — never invent zero rows
  const buckets = new Map<
    string,
    {
      spend: Prisma.Decimal;
      revenue: Prisma.Decimal;
      cogs: Prisma.Decimal;
      hasAllCosts: boolean;
      leads: number;
      customers: number;
      recordCount: number;
    }
  >();

  for (const camp of currentCampaigns) {
    const hasUnitCost = camp.product?.basicCost !== undefined && camp.product?.basicCost !== null;

    for (const r of camp.performance) {
      const key = getBucketKey(r.reportDate, granularity);
      const entry = buckets.get(key) ?? {
        spend: new Decimal(0),
        revenue: new Decimal(0),
        cogs: new Decimal(0),
        hasAllCosts: true,
        leads: 0,
        customers: 0,
        recordCount: 0,
      };

      entry.spend = entry.spend.plus(r.actualSpend);
      entry.revenue = entry.revenue.plus(r.revenue);
      entry.leads += r.leads;
      entry.customers += r.customers;
      entry.recordCount += 1;

      if (hasUnitCost && camp.product) {
        entry.cogs = entry.cogs.plus(camp.product.basicCost.mul(r.customers));
      } else {
        entry.hasAllCosts = false;
      }

      buckets.set(key, entry);
    }
  }

  const series = Array.from(buckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([period, val]) => {
      const contribution = val.hasAllCosts
        ? val.revenue.minus(val.cogs).minus(val.spend).toFixed(2)
        : null;
      return {
        period,
        spend: val.spend.toFixed(2),
        revenue: val.revenue.toFixed(2),
        leads: val.leads,
        customers: val.customers,
        cac: val.customers > 0 ? val.spend.div(val.customers).toFixed(2) : null,
        roas: val.spend.gt(0) ? val.revenue.div(val.spend).toFixed(4) : null,
        contribution,
        recordCount: val.recordCount,
      };
    });

  return {
    window,
    granularity,
    series,
    missingPeriodsNote:
      'Only periods with actual stored performance records are included. Missing reporting dates are omitted rather than filled with synthetic zero values.',
  };
}
