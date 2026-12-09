'use client';

import * as React from 'react';
import { Download, Printer, Share2, Sparkles, Check, X } from 'lucide-react';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { HorizontalBarChart } from '@/components/ui/bar-chart';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { buildSimulationCsv, downloadCsv } from '@/lib/csv';
import { formatMoney } from '@/lib/utils';
import type { ChannelCode, SimulationEngineOutput } from '@/types/api';

interface SimulatorResultsViewProps {
  businessName?: string | null;
  businessCategory: string;
  productName: string;
  currency: string;
  results: SimulationEngineOutput;
  isStale?: boolean;
  isRecalculating?: boolean;
  disableRecalculate?: boolean;
  onRecalculate?: () => void;
  onApplyOptimization?: (
    suggested: Array<{ channelCode: ChannelCode; suggestedBudget: string }>,
  ) => void;
  onSaveAndShare?: () => Promise<void>;
  isSavingShare?: boolean;
  shareUrl?: string | null;
}

export function SimulatorResultsView({
  businessName,
  businessCategory,
  productName,
  currency,
  results,
  isStale = false,
  isRecalculating = false,
  disableRecalculate = false,
  onRecalculate,
  onApplyOptimization,
  onSaveAndShare,
  isSavingShare = false,
  shareUrl,
}: SimulatorResultsViewProps) {
  const [optimizationDismissed, setOptimizationDismissed] = React.useState(false);

  React.useEffect(() => {
    setOptimizationDismissed(false);
  }, [results]);

  const handleDownloadCsv = () => {
    const csv = buildSimulationCsv({
      businessName,
      businessCategory,
      productName,
      currency,
      results,
    });
    const safeName = (businessName || productName || 'simulation')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    downloadCsv(`marketpulse-${safeName}.csv`, csv);
  };

  const kpis = [
    {
      label: 'Total Budget',
      value: formatMoney(results.base.totalBudget, currency),
      sub: `Unallocated: ${formatMoney(results.base.unallocatedBudget, currency)}`,
    },
    {
      label: 'Estimated Spend',
      value: formatMoney(results.base.totalAllocatedSpend, currency),
      sub: `${results.channels.length} active channel(s)`,
    },
    {
      label: 'Estimated Clicks / Visits',
      value: Number(results.base.clicks).toLocaleString('en-US', {
        maximumFractionDigits: 0,
      }),
      sub: `Leads: ${Number(results.base.leads).toFixed(1)}`,
    },
    {
      label: 'Estimated Customers',
      value: Number(results.base.customers).toFixed(1),
      sub: results.base.cac
        ? `Est. CAC: ${formatMoney(results.base.cac, currency)}`
        : 'Est. CAC: N/A',
    },
    {
      label: 'Estimated Revenue',
      value: formatMoney(results.base.revenue, currency),
      sub: 'Gross sales before costs',
    },
    {
      label: 'Estimated Gross Profit',
      value: formatMoney(results.base.grossProfit, currency),
      sub: 'Revenue minus product cost',
    },
    {
      label: 'Marketing Contribution',
      value: formatMoney(results.base.marketingContribution, currency),
      sub: 'Gross profit minus ad spend',
    },
    {
      label: 'Estimated ROAS & ROI',
      value: results.base.roas ? `${Number(results.base.roas).toFixed(2)}x` : 'N/A',
      sub: results.base.marketingRoiPct
        ? `ROI: ${Number(results.base.marketingRoiPct).toFixed(1)}%`
        : 'ROI: N/A',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Print-only Branded Report Header */}
      <div className="hidden border-b pb-3 print:block">
        <div className="flex items-baseline justify-between">
          <div>
            <h2 className="text-lg font-bold text-foreground">
              MarketPulse AI — Investment Simulation Report
            </h2>
            <p className="text-xs text-muted-foreground">
              {businessName ? `${businessName} · ` : ''}
              {businessCategory} · {productName} · Currency: {currency}
            </p>
          </div>
          <p className="text-xs text-muted-foreground">
            Illustrative estimates from user-entered assumptions
          </p>
        </div>
      </div>

      {/* Action Bar */}
      <div className="flex flex-col gap-3 rounded-lg border bg-card p-4 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <div>
          <h2 className="text-lg font-semibold">Simulation Results</h2>
          <p className="text-xs text-muted-foreground">
            Illustrative estimates calculated strictly from your entered assumptions. Not a
            guarantee of actual future performance.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleDownloadCsv}
            disabled={isStale}
          >
            <Download className="h-4 w-4" />
            Download CSV
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => window.print()}
            disabled={isStale}
          >
            <Printer className="h-4 w-4" />
            Print Summary
          </Button>
          {onSaveAndShare && (
            <Button
              type="button"
              size="sm"
              onClick={onSaveAndShare}
              isLoading={isSavingShare}
              disabled={isStale}
            >
              <Share2 className="h-4 w-4" />
              Save & Share
            </Button>
          )}
        </div>
      </div>

      {isStale && (
        <Alert
          variant="info"
          className="border-amber-500/40 bg-amber-500/10 text-foreground"
          title="Simulation inputs changed — results below are outdated"
        >
          <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
            <span>
              Your latest budget, pricing, or channel assumptions are not reflected below yet.
              Recalculate to view updated KPIs, charts, and budget recommendations.
            </span>
            {onRecalculate && (
              <Button
                type="button"
                size="sm"
                onClick={onRecalculate}
                isLoading={isRecalculating}
                disabled={disableRecalculate}
              >
                Update Simulation
              </Button>
            )}
          </div>
        </Alert>
      )}

      {shareUrl && (
        <Alert variant="success" title="Shareable simulation link ready">
          <p className="break-all text-xs">{shareUrl}</p>
        </Alert>
      )}

      <div
        className={
          isStale
            ? 'pointer-events-none select-none space-y-6 opacity-50 print:space-y-4'
            : 'space-y-6 print:space-y-4'
        }
      >
      {/* KPI Grid */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 print:grid-cols-4 print:gap-2.5">
        {kpis.map((kpi) => (
          <Card key={kpi.label} className="print:break-inside-avoid">
            <CardContent className="p-4 print:p-3">
              <p className="text-xs font-medium text-muted-foreground">{kpi.label}</p>
              <p className="mt-1.5 text-xl font-semibold tabular-nums tracking-tight">
                {kpi.value}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{kpi.sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Visualizations */}
      <div className="grid gap-4 md:grid-cols-2 print:grid-cols-2 print:gap-3">
        <HorizontalBarChart
          title="Budget Distribution"
          description="Allocated spend per selected channel"
          items={results.channels.map((ch) => ({
            label: ch.channelName,
            value: Number(ch.allocatedBudget),
            displayValue: formatMoney(ch.allocatedBudget, currency),
          }))}
          barClassName="bg-primary"
        />
        <HorizontalBarChart
          title="Estimated Revenue by Channel"
          description="Projected gross revenue from each channel"
          items={results.channels.map((ch) => ({
            label: ch.channelName,
            value: Number(ch.revenue),
            displayValue: formatMoney(ch.revenue, currency),
          }))}
          barClassName="bg-emerald-600"
        />
        <HorizontalBarChart
          title="Estimated Customer Acquisition"
          description="Projected customers per channel"
          items={results.channels.map((ch) => ({
            label: ch.channelName,
            value: Number(ch.customers),
            displayValue: `${Number(ch.customers).toFixed(1)} customers`,
          }))}
          barClassName="bg-indigo-600"
        />
        <HorizontalBarChart
          title="Channel Efficiency (Estimated ROAS)"
          description="Revenue generated per unit of spend"
          items={results.channels.map((ch) => ({
            label: ch.channelName,
            value: ch.roas ? Number(ch.roas) : 0,
            displayValue: ch.roas ? `${Number(ch.roas).toFixed(2)}x` : 'N/A',
          }))}
          barClassName="bg-amber-600"
        />
      </div>

      {/* Channel Performance Table */}
      <Card className="print:break-inside-avoid">
        <CardHeader className="print:[break-after:avoid] print:px-4 print:py-3">
          <CardTitle className="text-base">Channel-wise Breakdown</CardTitle>
          <CardDescription>
            CPC channels compute clicks as Budget / CPC; traffic-assumption channels (e.g.
            SEO) use entered estimated visits. Fractional leads and customers represent
            expected mathematical estimates, not actual whole individuals.
          </CardDescription>
        </CardHeader>
        <CardContent className="print:px-4 print:pb-3">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Channel</TableHead>
                <TableHead>Spend</TableHead>
                <TableHead>Clicks / Visits</TableHead>
                <TableHead>Expected Leads</TableHead>
                <TableHead>Expected Customers</TableHead>
                <TableHead>Revenue</TableHead>
                <TableHead>Contribution</TableHead>
                <TableHead>ROAS</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {results.channels.map((ch) => (
                <TableRow key={ch.channelCode}>
                  <TableCell>
                    <div className="font-medium">{ch.channelName}</div>
                    <Badge variant="outline" className="mt-1 text-[10px]">
                      {ch.calculationModel === 'CPC' ? 'CPC Model' : 'Traffic Model'}
                    </Badge>
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {formatMoney(ch.allocatedBudget, currency)}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {Number(ch.clicks).toFixed(0)}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {Number(ch.leads).toFixed(1)}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {Number(ch.customers).toFixed(1)}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {formatMoney(ch.revenue, currency)}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {formatMoney(ch.marketingContribution, currency)}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {ch.roas ? `${Number(ch.roas).toFixed(2)}x` : 'N/A'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Scenario Comparison */}
      <Card className="print:break-inside-avoid">
        <CardHeader className="print:[break-after:avoid] print:px-4 print:py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base">
                Hypothetical Scenario Comparison
              </CardTitle>
              <CardDescription>
                Sensitivity analysis using configurable multipliers. These are hypothetical
                scenarios, not guaranteed outcomes.
              </CardDescription>
            </div>
            <Badge variant="secondary">Hypothetical</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 print:space-y-3 print:px-4 print:pb-3">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Scenario</TableHead>
                <TableHead>Clicks</TableHead>
                <TableHead>Expected Leads</TableHead>
                <TableHead>Expected Customers</TableHead>
                <TableHead>Revenue</TableHead>
                <TableHead>Gross Profit</TableHead>
                <TableHead>Contribution</TableHead>
                <TableHead>ROI</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {results.scenarios.map((sc) => (
                <TableRow key={sc.key}>
                  <TableCell className="font-medium">{sc.label}</TableCell>
                  <TableCell className="tabular-nums">
                    {Number(sc.summary.clicks).toFixed(0)}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {Number(sc.summary.leads).toFixed(1)}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {Number(sc.summary.customers).toFixed(1)}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {formatMoney(sc.summary.revenue, currency)}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {formatMoney(sc.summary.grossProfit, currency)}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {formatMoney(sc.summary.marketingContribution, currency)}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {sc.summary.marketingRoiPct
                      ? `${Number(sc.summary.marketingRoiPct).toFixed(1)}%`
                      : 'N/A'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <HorizontalBarChart
            title="Scenario Revenue Comparison"
            items={results.scenarios.map((sc) => ({
              label: sc.label,
              value: Number(sc.summary.revenue),
              displayValue: formatMoney(sc.summary.revenue, currency),
            }))}
            barClassName="bg-primary"
          />
        </CardContent>
      </Card>

      {/* Budget Optimization Assistant */}
      {!isStale && !optimizationDismissed && (
        <Card className="border-primary/30 print:hidden">
          <CardHeader>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" />
                <div>
                  <CardTitle className="text-base">
                    Budget Allocation Assistant
                  </CardTitle>
                  <CardDescription>{results.optimization.disclaimer}</CardDescription>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-foreground">{results.optimization.rationale}</p>

            {results.optimization.canOptimize && (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Channel</TableHead>
                      <TableHead>Current Budget</TableHead>
                      <TableHead>Suggested Budget</TableHead>
                      <TableHead>Change</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {results.optimization.suggestedAllocations.map((row) => (
                      <TableRow key={row.channelCode}>
                        <TableCell className="font-medium">{row.channelName}</TableCell>
                        <TableCell className="tabular-nums">
                          {formatMoney(row.currentBudget, currency)}
                        </TableCell>
                        <TableCell className="tabular-nums font-medium">
                          {formatMoney(row.suggestedBudget, currency)}
                        </TableCell>
                        <TableCell className="tabular-nums">
                          {Number(row.delta) >= 0 ? '+' : ''}
                          {formatMoney(row.delta, currency)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>

                {results.optimization.projectedSummary && (
                  <div className="grid gap-2 rounded-md bg-muted/50 p-3 text-xs text-muted-foreground sm:grid-cols-3">
                    <div>
                      Revenue:{' '}
                      <strong className="text-foreground">
                        {formatMoney(results.base.revenue, currency)}
                      </strong>{' '}
                      →{' '}
                      <strong className="text-foreground">
                        {formatMoney(results.optimization.projectedSummary.revenue, currency)}
                      </strong>
                    </div>
                    <div>
                      Contribution:{' '}
                      <strong className="text-foreground">
                        {formatMoney(results.base.marketingContribution, currency)}
                      </strong>{' '}
                      →{' '}
                      <strong className="text-foreground">
                        {formatMoney(
                          results.optimization.projectedSummary.marketingContribution,
                          currency,
                        )}
                      </strong>
                    </div>
                    <div>
                      ROI:{' '}
                      <strong className="text-foreground">
                        {results.base.marketingRoiPct
                          ? `${Number(results.base.marketingRoiPct).toFixed(2)}%`
                          : 'N/A'}
                      </strong>{' '}
                      →{' '}
                      <strong className="text-foreground">
                        {results.optimization.projectedSummary.marketingRoiPct
                          ? `${Number(
                              results.optimization.projectedSummary.marketingRoiPct,
                            ).toFixed(2)}%`
                          : 'N/A'}
                      </strong>
                    </div>
                  </div>
                )}

                {onApplyOptimization && (
                  <div className="flex flex-wrap justify-end gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setOptimizationDismissed(true)}
                    >
                      <X className="h-4 w-4" />
                      Reject Suggestion
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() =>
                        onApplyOptimization(
                          results.optimization.suggestedAllocations.map((a) => ({
                            channelCode: a.channelCode,
                            suggestedBudget: a.suggestedBudget,
                          })),
                        )
                      }
                    >
                      <Check className="h-4 w-4" />
                      Apply Suggested Allocation
                    </Button>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      )}
      </div>
    </div>
  );
}
