'use client';

import * as React from 'react';
import { Badge } from '@/components/ui/badge';
import { HorizontalBarChart } from '@/components/ui/bar-chart';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Select } from '@/components/ui/select';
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

interface ChannelRow {
  channel: string;
  campaignCount: number;
  insufficientData: boolean;
  totalSpend: string;
  impressions: number;
  reach: number;
  clicks: number;
  leads: number;
  qualifiedLeads: number;
  customers: number;
  revenue: string;
  grossProfit: string | null;
  marketingContribution: string | null;
  overallCtrPct: string | null;
  overallCpc: string | null;
  overallCpm: string | null;
  averageCpl: string | null;
  averageCac: string | null;
  overallConversionRatePct: string | null;
  overallRoas: string | null;
  marketingRoiPct: string | null;
}

interface ChannelsResponse {
  window: { startDate: string; endDate: string };
  channels: ChannelRow[];
}

export default function ChannelAnalyticsPage() {
  const { data, isLoading, error, reload } =
    useAnalyticsEndpoint<ChannelsResponse>('channels');
  const [sortBy, setSortBy] = React.useState<'revenue' | 'spend' | 'roas' | 'leads'>(
    'revenue',
  );

  const currency = 'INR';

  const sortedChannels = React.useMemo(() => {
    if (!data) return [];
    const copy = [...data.channels];
    copy.sort((a, b) => {
      if (sortBy === 'spend') return Number(b.totalSpend) - Number(a.totalSpend);
      if (sortBy === 'leads') return b.leads - a.leads;
      if (sortBy === 'roas')
        return Number(b.overallRoas ?? -1) - Number(a.overallRoas ?? -1);
      return Number(b.revenue) - Number(a.revenue);
    });
    return copy;
  }, [data, sortBy]);

  const activeChannels = sortedChannels.filter((c) => !c.insufficientData);

  return (
    <AnalyticsShell
      title="Marketing Channel Analytics"
      description="Compare efficiency, acquisition, and profitability across all 8 channels"
      exportType="channels"
      windowRange={data?.window ?? null}
    >
      {isLoading ? (
        <PageLoading label="Loading channel analytics..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !data ? (
        <EmptyState
          title="No channel data"
          description="Select a workspace to inspect channel performance."
        />
      ) : (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              Channels without stored performance records are flagged as Insufficient Data.
            </p>
            <Select
              aria-label="Sort channels"
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as 'revenue' | 'spend' | 'roas' | 'leads')
              }
              className="w-48"
            >
              <option value="revenue">Sort by Revenue</option>
              <option value="spend">Sort by Spend</option>
              <option value="roas">Sort by ROAS</option>
              <option value="leads">Sort by Leads</option>
            </Select>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Channel</TableHead>
                <TableHead>Spend</TableHead>
                <TableHead>Clicks (CTR)</TableHead>
                <TableHead>Leads (CPL)</TableHead>
                <TableHead>Customers (CAC)</TableHead>
                <TableHead>Revenue</TableHead>
                <TableHead>ROAS</TableHead>
                <TableHead>Contribution (ROI)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedChannels.map((ch) => (
                <TableRow key={ch.channel}>
                  <TableCell>
                    <div className="font-medium">{ch.channel}</div>
                    {ch.insufficientData ? (
                      <Badge variant="outline" className="mt-1 text-[10px]">
                        Insufficient Data
                      </Badge>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        {ch.campaignCount} campaign(s)
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {formatMoney(ch.totalSpend, currency)}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    <div>{ch.clicks.toLocaleString()}</div>
                    <div className="text-xs text-muted-foreground">
                      {ch.overallCtrPct ? `${ch.overallCtrPct}%` : 'N/A'}
                    </div>
                  </TableCell>
                  <TableCell className="tabular-nums">
                    <div>{ch.leads}</div>
                    <div className="text-xs text-muted-foreground">
                      {ch.averageCpl ? formatMoney(ch.averageCpl, currency) : 'N/A'}
                    </div>
                  </TableCell>
                  <TableCell className="tabular-nums">
                    <div>{ch.customers}</div>
                    <div className="text-xs text-muted-foreground">
                      {ch.averageCac ? formatMoney(ch.averageCac, currency) : 'N/A'}
                    </div>
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {formatMoney(ch.revenue, currency)}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {ch.overallRoas ? `${Number(ch.overallRoas).toFixed(2)}x` : 'N/A'}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {ch.marketingContribution !== null ? (
                      <div>
                        <div>{formatMoney(ch.marketingContribution, currency)}</div>
                        <div className="text-xs text-muted-foreground">
                          {ch.marketingRoiPct}% ROI
                        </div>
                      </div>
                    ) : (
                      'N/A'
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {activeChannels.length > 0 && (
            <div className="grid gap-4 md:grid-cols-2">
              <HorizontalBarChart
                title="Channel-wise Marketing Spend"
                items={activeChannels.map((c) => ({
                  label: c.channel,
                  value: Number(c.totalSpend),
                  displayValue: formatMoney(c.totalSpend, currency),
                }))}
              />
              <HorizontalBarChart
                title="Channel-wise Revenue"
                items={activeChannels.map((c) => ({
                  label: c.channel,
                  value: Number(c.revenue),
                  displayValue: formatMoney(c.revenue, currency),
                }))}
                barClassName="bg-emerald-600"
              />
              <HorizontalBarChart
                title="Channel-wise Leads"
                items={activeChannels.map((c) => ({
                  label: c.channel,
                  value: c.leads,
                  displayValue: `${c.leads} leads`,
                }))}
                barClassName="bg-indigo-600"
              />
              <HorizontalBarChart
                title="Channel-wise Customers"
                items={activeChannels.map((c) => ({
                  label: c.channel,
                  value: c.customers,
                  displayValue: `${c.customers} customers`,
                }))}
                barClassName="bg-indigo-500"
              />
              <HorizontalBarChart
                title="Channel-wise ROAS"
                items={activeChannels.map((c) => ({
                  label: c.channel,
                  value: c.overallRoas ? Number(c.overallRoas) : 0,
                  displayValue: c.overallRoas
                    ? `${Number(c.overallRoas).toFixed(2)}x`
                    : 'N/A',
                }))}
                barClassName="bg-amber-600"
              />
              <HorizontalBarChart
                title="Channel-wise CAC"
                items={activeChannels.map((c) => ({
                  label: c.channel,
                  value: c.averageCac ? Number(c.averageCac) : 0,
                  displayValue: c.averageCac
                    ? formatMoney(c.averageCac, currency)
                    : 'N/A',
                }))}
                barClassName="bg-rose-600"
              />
            </div>
          )}
        </div>
      )}
    </AnalyticsShell>
  );
}
