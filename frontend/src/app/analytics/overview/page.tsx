'use client';

import * as React from 'react';
import Link from 'next/link';
import { BarChart3 } from 'lucide-react';
import { Alert } from '@/components/ui/alert';
import { HorizontalBarChart } from '@/components/ui/bar-chart';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Select } from '@/components/ui/select';
import { PageLoading } from '@/components/ui/spinner';
import { useAnalyticsFilters } from '@/features/analytics/analytics-context';
import { AnalyticsShell } from '@/features/analytics/analytics-shell';
import { useAnalyticsEndpoint } from '@/features/analytics/use-analytics-data';
import { useWorkspace } from '@/features/workspaces/workspace-context';
import { api } from '@/lib/api-client';
import { formatMoney } from '@/lib/utils';
import type { Business } from '@/types/api';

interface OverviewResponse {
  window: { startDate: string; endDate: string };
  summary: {
    totalSpend: string;
    impressions: number;
    reach: number;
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
    hasData: boolean;
  };
  periodComparison: {
    revenueGrowthPct: string | null;
    spendGrowthPct: string | null;
    leadsGrowthPct: string | null;
    customersGrowthPct: string | null;
  };
  attributionNote: string;
}

interface TrendsResponse {
  granularity: 'daily' | 'weekly' | 'monthly';
  series: Array<{
    period: string;
    spend: string;
    revenue: string;
    leads: number;
    customers: number;
    cac: string | null;
    roas: string | null;
    contribution: string | null;
  }>;
  missingPeriodsNote: string;
}

export default function AnalyticsOverviewPage() {
  const [granularity, setGranularity] = React.useState<'daily' | 'weekly' | 'monthly'>(
    'daily',
  );
  const { activeWorkspace } = useWorkspace();
  const { filters } = useAnalyticsFilters();
  const [businesses, setBusinesses] = React.useState<Business[]>([]);
  const { data, isLoading, error, reload } =
    useAnalyticsEndpoint<OverviewResponse>('overview');
  const { data: trendsData } = useAnalyticsEndpoint<TrendsResponse>('trends', {
    granularity,
  });

  React.useEffect(() => {
    if (!activeWorkspace) return;
    api.businesses
      .list(activeWorkspace.id)
      .then((r) => setBusinesses(r.businesses))
      .catch(() => {});
  }, [activeWorkspace]);

  const selectedBiz = businesses.find((b) => b.id === filters.businessId);
  const currency =
    selectedBiz?.currency || businesses[0]?.currency || 'USD';

  return (
    <AnalyticsShell
      title="Marketing Analytics Overview"
      description="Aggregate performance across stored workspace campaigns"
      exportType="overview"
      windowRange={data?.window ?? null}
    >
      {isLoading ? (
        <PageLoading label="Aggregating workspace analytics..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !data || !data.summary.hasData ? (
        <EmptyState
          icon={BarChart3}
          title="No performance records in this period"
          description="Log daily campaign performance or adjust your date range and filters to view analytics."
          action={
            <Link href="/campaigns">
              <Button>Go to Campaigns</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-6">
          <Alert variant="info">{data.attributionNote}</Alert>

          {/* 16 KPI Cards */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: 'Total Marketing Spend',
                value: formatMoney(data.summary.totalSpend, currency),
              },
              {
                label: 'Total Impressions',
                value: data.summary.impressions.toLocaleString(),
              },
              {
                label: 'Total Reach',
                value: data.summary.reach.toLocaleString(),
              },
              {
                label: 'Total Clicks',
                value: data.summary.clicks.toLocaleString(),
              },
              {
                label: 'Total Leads',
                value: data.summary.leads.toLocaleString(),
              },
              {
                label: 'Qualified Leads',
                value: data.summary.qualifiedLeads.toLocaleString(),
              },
              {
                label: 'Total Customers',
                value: data.summary.customers.toLocaleString(),
              },
              {
                label: 'Total Conversions',
                value: data.summary.conversions.toLocaleString(),
              },
              {
                label: 'Total Revenue',
                value: formatMoney(data.summary.revenue, currency),
              },
              {
                label: 'Total Gross Profit',
                value:
                  data.summary.grossProfit !== null
                    ? formatMoney(data.summary.grossProfit, currency)
                    : 'N/A',
              },
              {
                label: 'Marketing Contribution',
                value:
                  data.summary.marketingContribution !== null
                    ? formatMoney(data.summary.marketingContribution, currency)
                    : 'N/A',
              },
              {
                label: 'Average CAC',
                value:
                  data.summary.averageCac !== null
                    ? formatMoney(data.summary.averageCac, currency)
                    : 'N/A',
              },
              {
                label: 'Average CPL',
                value:
                  data.summary.averageCpl !== null
                    ? formatMoney(data.summary.averageCpl, currency)
                    : 'N/A',
              },
              {
                label: 'Overall CTR',
                value:
                  data.summary.overallCtrPct !== null
                    ? `${data.summary.overallCtrPct}%`
                    : 'N/A',
              },
              {
                label: 'Overall ROAS',
                value:
                  data.summary.overallRoas !== null
                    ? `${Number(data.summary.overallRoas).toFixed(2)}x`
                    : 'N/A',
              },
              {
                label: 'Marketing ROI',
                value:
                  data.summary.marketingRoiPct !== null
                    ? `${data.summary.marketingRoiPct}%`
                    : 'N/A',
              },
            ].map((kpi) => (
              <Card key={kpi.label}>
                <CardContent className="p-4">
                  <p className="text-xs font-medium text-muted-foreground">
                    {kpi.label}
                  </p>
                  <p className="mt-1.5 text-xl font-semibold tabular-nums">
                    {kpi.value}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Trends */}
          {trendsData && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-semibold">Time-Series Trends</h2>
                  <p className="text-xs text-muted-foreground">
                    {trendsData.missingPeriodsNote}
                  </p>
                </div>
                <Select
                  aria-label="Trend granularity"
                  value={granularity}
                  onChange={(e) =>
                    setGranularity(e.target.value as 'daily' | 'weekly' | 'monthly')
                  }
                  className="w-40"
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </Select>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <HorizontalBarChart
                  title="Marketing Spend Trend"
                  items={trendsData.series.map((s) => ({
                    label: s.period,
                    value: Number(s.spend),
                    displayValue: formatMoney(s.spend, currency),
                  }))}
                  barClassName="bg-primary"
                />
                <HorizontalBarChart
                  title="Revenue Trend"
                  items={trendsData.series.map((s) => ({
                    label: s.period,
                    value: Number(s.revenue),
                    displayValue: formatMoney(s.revenue, currency),
                  }))}
                  barClassName="bg-emerald-600"
                />
                <HorizontalBarChart
                  title="Leads & Customer Acquisition Trend"
                  items={trendsData.series.map((s) => ({
                    label: s.period,
                    value: s.leads,
                    displayValue: `${s.leads} leads • ${s.customers} cust.`,
                  }))}
                  barClassName="bg-indigo-600"
                />
                <HorizontalBarChart
                  title="ROAS Trend"
                  items={trendsData.series.map((s) => ({
                    label: s.period,
                    value: s.roas ? Number(s.roas) : 0,
                    displayValue: s.roas ? `${Number(s.roas).toFixed(2)}x` : 'N/A',
                  }))}
                  barClassName="bg-amber-600"
                />
              </div>
            </div>
          )}
        </div>
      )}
    </AnalyticsShell>
  );
}
