'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowLeft, Download, GitCompare } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Alert } from '@/components/ui/alert';
import { HorizontalBarChart } from '@/components/ui/bar-chart';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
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
import { useWorkspace } from '@/features/workspaces/workspace-context';
import { api } from '@/lib/api-client';
import { downloadCsv } from '@/lib/csv';
import { formatMoney } from '@/lib/utils';
import type { Campaign, CampaignMetricsSummary } from '@/types/api';

type ComparedCampaign = Campaign & {
  metrics: CampaignMetricsSummary;
  recordCount: number;
};

export default function CompareCampaignsPage() {
  const { activeWorkspace } = useWorkspace();
  const [allCampaigns, setAllCampaigns] = React.useState<Campaign[]>([]);
  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);
  const [startDate, setStartDate] = React.useState('');
  const [endDate, setEndDate] = React.useState('');
  const [sortMetric, setSortMetric] = React.useState<'roas' | 'revenue' | 'spend' | 'cac'>(
    'roas',
  );
  const [compared, setCompared] = React.useState<ComparedCampaign[]>([]);
  const [warning, setWarning] = React.useState<string | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);

  React.useEffect(() => {
    if (!activeWorkspace) return;
    api.campaigns.list(activeWorkspace.id, { pageSize: 50 }).then((res) => {
      setAllCampaigns(res.campaigns);
      setSelectedIds(res.campaigns.slice(0, 3).map((c) => c.id));
    });
  }, [activeWorkspace]);

  const runCompare = React.useCallback(async () => {
    if (!activeWorkspace || selectedIds.length === 0) {
      setCompared([]);
      return;
    }
    setIsLoading(true);
    try {
      const res = await api.campaigns.compare({
        workspaceId: activeWorkspace.id,
        campaignIds: selectedIds,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      });
      setCompared(res.campaigns);
      setWarning(res.periodCompatibilityWarning);
    } finally {
      setIsLoading(false);
    }
  }, [activeWorkspace, selectedIds, startDate, endDate]);

  React.useEffect(() => {
    void runCompare();
  }, [runCompare]);

  const sortedCompared = React.useMemo(() => {
    const copy = [...compared];
    copy.sort((a, b) => {
      if (sortMetric === 'revenue') {
        return Number(b.metrics.revenue) - Number(a.metrics.revenue);
      }
      if (sortMetric === 'spend') {
        return Number(b.metrics.actualSpend) - Number(a.metrics.actualSpend);
      }
      if (sortMetric === 'cac') {
        return Number(a.metrics.cac ?? 9e12) - Number(b.metrics.cac ?? 9e12);
      }
      return Number(b.metrics.roas ?? -1) - Number(a.metrics.roas ?? -1);
    });
    return copy;
  }, [compared, sortMetric]);

  const handleExportComparison = () => {
    const headers = [
      'Campaign',
      'Channel',
      'Objective',
      'Total Budget',
      'Actual Spend',
      'Clicks',
      'Leads',
      'Customers',
      'Revenue',
      'CTR (%)',
      'CPC',
      'CPL',
      'CAC',
      'ROAS',
      'Marketing ROI (%)',
    ];
    const rows = sortedCompared.map((c) => [
      c.name,
      c.channel,
      c.objective,
      c.metrics.totalBudget,
      c.metrics.actualSpend,
      String(c.metrics.clicks),
      String(c.metrics.leads),
      String(c.metrics.customers),
      c.metrics.revenue,
      c.metrics.ctrPct ?? 'N/A',
      c.metrics.cpc ?? 'N/A',
      c.metrics.cpl ?? 'N/A',
      c.metrics.cac ?? 'N/A',
      c.metrics.roas ?? 'N/A',
      c.metrics.marketingRoiPct ?? 'N/A',
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    downloadCsv('campaign-comparison.csv', csv);
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <Link
          href="/campaigns"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Campaigns
        </Link>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              Campaign Comparison
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Compare acquisition efficiency, ROAS, and profitability across workspace
              campaigns.
            </p>
          </div>
          {sortedCompared.length > 0 && (
            <Button variant="outline" size="sm" onClick={handleExportComparison}>
              <Download className="h-4 w-4" />
              Export Comparison CSV
            </Button>
          )}
        </div>

        {/* Controls */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Select Campaigns & Reporting Window</CardTitle>
            <CardDescription>
              Select campaigns to compare and optionally align reporting dates.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {allCampaigns.map((c) => {
                const selected = selectedIds.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() =>
                      setSelectedIds((prev) =>
                        selected ? prev.filter((id) => id !== c.id) : [...prev, c.id],
                      )
                    }
                    className={
                      selected
                        ? 'rounded-full border border-primary bg-primary/10 px-3 py-1 text-xs font-medium text-primary'
                        : 'rounded-full border border-input bg-background px-3 py-1 text-xs font-medium text-muted-foreground hover:bg-accent'
                    }
                  >
                    {selected ? '✓ ' : '+ '}
                    {c.name} ({c.channel})
                  </button>
                );
              })}
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <Input
                aria-label="Comparison start date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
              <Input
                aria-label="Comparison end date"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
              <Select
                aria-label="Sort by metric"
                value={sortMetric}
                onChange={(e) =>
                  setSortMetric(
                    e.target.value as 'roas' | 'revenue' | 'spend' | 'cac',
                  )
                }
              >
                <option value="roas">Sort by ROAS (Highest)</option>
                <option value="cac">Sort by CAC (Lowest)</option>
                <option value="revenue">Sort by Revenue</option>
                <option value="spend">Sort by Actual Spend</option>
              </Select>
            </div>
          </CardContent>
        </Card>

        {warning && (
          <Alert variant="info" title="Reporting Period Notice">
            {warning}
          </Alert>
        )}

        {isLoading ? (
          <PageLoading label="Comparing campaigns..." />
        ) : sortedCompared.length === 0 ? (
          <EmptyState
            icon={GitCompare}
            title="Select campaigns to compare"
            description="Choose one or more campaigns above to compare performance and efficiency."
          />
        ) : (
          <div className="space-y-6">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Campaign</TableHead>
                  <TableHead>Spend / Budget</TableHead>
                  <TableHead>Clicks (CTR)</TableHead>
                  <TableHead>Leads (CPL)</TableHead>
                  <TableHead>Customers (CAC)</TableHead>
                  <TableHead>Revenue</TableHead>
                  <TableHead>ROAS</TableHead>
                  <TableHead>ROI</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedCompared.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell>
                      <Link
                        href={`/campaigns/${c.id}`}
                        className="font-medium hover:text-primary hover:underline"
                      >
                        {c.name}
                      </Link>
                      <div className="text-xs text-muted-foreground">
                        {c.channel} • {c.recordCount} daily record(s)
                      </div>
                    </TableCell>
                    <TableCell className="tabular-nums">
                      <div>{formatMoney(c.metrics.actualSpend, c.currency)}</div>
                      <div className="text-xs text-muted-foreground">
                        of {formatMoney(c.metrics.totalBudget, c.currency)}
                      </div>
                    </TableCell>
                    <TableCell className="tabular-nums">
                      <div>{c.metrics.clicks.toLocaleString()}</div>
                      <div className="text-xs text-muted-foreground">
                        {c.metrics.ctrPct ? `${c.metrics.ctrPct}% CTR` : 'N/A'}
                      </div>
                    </TableCell>
                    <TableCell className="tabular-nums">
                      <div>{c.metrics.leads}</div>
                      <div className="text-xs text-muted-foreground">
                        {c.metrics.cpl
                          ? formatMoney(c.metrics.cpl, c.currency)
                          : 'N/A'}
                      </div>
                    </TableCell>
                    <TableCell className="tabular-nums">
                      <div>{c.metrics.customers}</div>
                      <div className="text-xs text-muted-foreground">
                        {c.metrics.cac
                          ? formatMoney(c.metrics.cac, c.currency)
                          : 'N/A'}
                      </div>
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {formatMoney(c.metrics.revenue, c.currency)}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {c.metrics.roas ? `${Number(c.metrics.roas).toFixed(2)}x` : 'N/A'}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {c.metrics.marketingRoiPct
                        ? `${c.metrics.marketingRoiPct}%`
                        : 'Unavailable'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            <div className="grid gap-4 md:grid-cols-2">
              <HorizontalBarChart
                title="ROAS Comparison"
                items={sortedCompared.map((c) => ({
                  label: `${c.name} (${c.channel})`,
                  value: c.metrics.roas ? Number(c.metrics.roas) : 0,
                  displayValue: c.metrics.roas
                    ? `${Number(c.metrics.roas).toFixed(2)}x`
                    : 'N/A',
                }))}
                barClassName="bg-primary"
              />
              <HorizontalBarChart
                title="Revenue Comparison"
                items={sortedCompared.map((c) => ({
                  label: `${c.name} (${c.channel})`,
                  value: Number(c.metrics.revenue),
                  displayValue: formatMoney(c.metrics.revenue, c.currency),
                }))}
                barClassName="bg-emerald-600"
              />
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
