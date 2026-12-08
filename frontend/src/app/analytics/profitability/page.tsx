'use client';

import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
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

interface ProfitabilityCampaignRow {
  campaignId: string;
  campaignName: string;
  businessName: string;
  channel: string;
  productName: string | null;
  classification: 'PROFITABLE' | 'LOSS_MAKING' | 'INSUFFICIENT_COST_DATA';
  totalSpend: string;
  revenue: string;
  cogs: string | null;
  grossProfit: string | null;
  marketingContribution: string | null;
  marketingRoiPct: string | null;
}

interface ProfitabilityResponse {
  window: { startDate: string; endDate: string };
  summary: {
    totalSpend: string;
    revenue: string;
    cogs: string | null;
    grossProfit: string | null;
    marketingContribution: string | null;
    marketingRoiPct: string | null;
    profitabilityAvailable: boolean;
    hasData: boolean;
  };
  profitableCampaigns: ProfitabilityCampaignRow[];
  lossMakingCampaigns: ProfitabilityCampaignRow[];
  insufficientCostCampaigns: ProfitabilityCampaignRow[];
  byChannel: Array<{
    channel: string;
    marketingContribution: string | null;
    profitabilityAvailable: boolean;
  }>;
  financialDefinitionsNote: string;
}

export default function ProfitabilityAnalyticsPage() {
  const { data, isLoading, error, reload } =
    useAnalyticsEndpoint<ProfitabilityResponse>('profitability');

  const currency = 'INR';

  const allRows = data
    ? [
        ...data.profitableCampaigns,
        ...data.lossMakingCampaigns,
        ...data.insufficientCostCampaigns,
      ]
    : [];

  return (
    <AnalyticsShell
      title="Profitability Analytics"
      description="Gross Profit, COGS, Marketing Contribution, and Marketing ROI using stored product costs"
      exportType="profitability"
      windowRange={data?.window ?? null}
    >
      {isLoading ? (
        <PageLoading label="Calculating profitability..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !data || !data.summary.hasData ? (
        <EmptyState
          title="No profitability data in this period"
          description="Link campaigns to products with unit costs and log performance records to evaluate contribution."
        />
      ) : (
        <div className="space-y-6">
          <Alert variant="info">{data.financialDefinitionsNote}</Alert>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            {[
              {
                label: 'Marketing Spend',
                value: formatMoney(data.summary.totalSpend, currency),
              },
              {
                label: 'Reported Revenue',
                value: formatMoney(data.summary.revenue, currency),
              },
              {
                label: 'Cost of Goods Sold',
                value:
                  data.summary.cogs !== null
                    ? formatMoney(data.summary.cogs, currency)
                    : 'N/A',
              },
              {
                label: 'Gross Profit',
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
                  <p className="mt-1 text-lg font-semibold tabular-nums">
                    {kpi.value}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>

          {data.byChannel.some((c) => c.profitabilityAvailable) && (
            <HorizontalBarChart
              title="Channel Marketing Contribution"
              items={data.byChannel
                .filter((c) => c.profitabilityAvailable && c.marketingContribution !== null)
                .map((c) => ({
                  label: c.channel,
                  value: Math.max(0, Number(c.marketingContribution)),
                  displayValue: formatMoney(c.marketingContribution!, currency),
                }))}
              barClassName="bg-emerald-600"
            />
          )}

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Campaign</TableHead>
                <TableHead>Classification</TableHead>
                <TableHead>Spend</TableHead>
                <TableHead>Revenue</TableHead>
                <TableHead>COGS</TableHead>
                <TableHead>Gross Profit</TableHead>
                <TableHead>Contribution</TableHead>
                <TableHead>ROI</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {allRows.map((row) => (
                <TableRow key={row.campaignId}>
                  <TableCell>
                    <div className="font-medium">{row.campaignName}</div>
                    <div className="text-xs text-muted-foreground">
                      {row.channel} • {row.productName || 'No product cost linked'}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        row.classification === 'PROFITABLE'
                          ? 'success'
                          : row.classification === 'LOSS_MAKING'
                            ? 'destructive'
                            : 'outline'
                      }
                    >
                      {row.classification.replace(/_/g, ' ')}
                    </Badge>
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {formatMoney(row.totalSpend, currency)}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {formatMoney(row.revenue, currency)}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {row.cogs !== null ? formatMoney(row.cogs, currency) : 'N/A'}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {row.grossProfit !== null
                      ? formatMoney(row.grossProfit, currency)
                      : 'N/A'}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {row.marketingContribution !== null
                      ? formatMoney(row.marketingContribution, currency)
                      : 'N/A'}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {row.marketingRoiPct !== null ? `${row.marketingRoiPct}%` : 'N/A'}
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
