'use client';

import { Alert } from '@/components/ui/alert';
import { HorizontalBarChart } from '@/components/ui/bar-chart';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { PageLoading } from '@/components/ui/spinner';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { AnalyticsShell } from '@/features/analytics/analytics-shell';
import { useAnalyticsEndpoint } from '@/features/analytics/use-analytics-data';
import { formatMoney } from '@/lib/utils';

interface RevenueResponse {
  window: { startDate: string; endDate: string };
  totalRevenue: string;
  previousPeriodRevenue: string;
  revenueGrowthPct: string | null;
  byCampaign: Array<{
    campaignId: string;
    campaignName: string;
    channel: string;
    businessName: string;
    revenue: string;
    spend: string;
    roas: string | null;
  }>;
  byChannel: Array<{ channel: string; revenue: string }>;
  byBusiness: Array<{ businessId: string; businessName: string; revenue: string }>;
  byProduct: Array<{ productId: string; productName: string; revenue: string }>;
  daily: Array<{ period: string; revenue: string }>;
  attributionDisclaimer: string;
}

export default function RevenueAnalyticsPage() {
  const { data, isLoading, error, reload } =
    useAnalyticsEndpoint<RevenueResponse>('revenue');

  const currency = 'INR';

  return (
    <AnalyticsShell
      title="Revenue Intelligence"
      description="Reported campaign revenue breakdown and period-over-period growth"
      exportType="revenue"
      windowRange={data?.window ?? null}
    >
      {isLoading ? (
        <PageLoading label="Loading revenue intelligence..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !data || Number(data.totalRevenue) === 0 ? (
        <EmptyState
          title="No reported revenue in this period"
          description="Log campaign performance revenue to inspect period-over-period growth and channel attribution."
        />
      ) : (
        <div className="space-y-6">
          <Alert variant="info">{data.attributionDisclaimer}</Alert>

          <div className="grid gap-3 sm:grid-cols-3">
            <Card>
              <CardContent className="p-4">
                <p className="text-xs font-medium text-muted-foreground">
                  Current Period Revenue
                </p>
                <p className="mt-1 text-2xl font-semibold tabular-nums">
                  {formatMoney(data.totalRevenue, currency)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs font-medium text-muted-foreground">
                  Previous Period Revenue
                </p>
                <p className="mt-1 text-2xl font-semibold tabular-nums">
                  {formatMoney(data.previousPeriodRevenue, currency)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs font-medium text-muted-foreground">
                  Period-over-Period Growth
                </p>
                <p className="mt-1 text-2xl font-semibold tabular-nums">
                  {data.revenueGrowthPct !== null ? `${data.revenueGrowthPct}%` : 'N/A'}
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <HorizontalBarChart
              title="Revenue by Channel"
              items={data.byChannel.map((c) => ({
                label: c.channel,
                value: Number(c.revenue),
                displayValue: formatMoney(c.revenue, currency),
              }))}
              barClassName="bg-emerald-600"
            />
            <HorizontalBarChart
              title="Daily Revenue Trend"
              items={data.daily.map((d) => ({
                label: d.period,
                value: Number(d.revenue),
                displayValue: formatMoney(d.revenue, currency),
              }))}
              barClassName="bg-primary"
            />
            <HorizontalBarChart
              title="Revenue by Business"
              items={data.byBusiness.map((b) => ({
                label: b.businessName,
                value: Number(b.revenue),
                displayValue: formatMoney(b.revenue, currency),
              }))}
              barClassName="bg-indigo-600"
            />
            <HorizontalBarChart
              title="Revenue by Product / Service"
              items={data.byProduct.map((p) => ({
                label: p.productName,
                value: Number(p.revenue),
                displayValue: formatMoney(p.revenue, currency),
              }))}
              barClassName="bg-amber-600"
            />
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Campaign</TableHead>
                <TableHead>Business</TableHead>
                <TableHead>Channel</TableHead>
                <TableHead>Spend</TableHead>
                <TableHead>Reported Revenue</TableHead>
                <TableHead>ROAS</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.byCampaign.map((c) => (
                <TableRow key={c.campaignId}>
                  <TableCell className="font-medium">{c.campaignName}</TableCell>
                  <TableCell>{c.businessName}</TableCell>
                  <TableCell>{c.channel}</TableCell>
                  <TableCell className="tabular-nums">
                    {formatMoney(c.spend, currency)}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {formatMoney(c.revenue, currency)}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {c.roas ? `${Number(c.roas).toFixed(2)}x` : 'N/A'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </AnalyticsShell>
  );
}
