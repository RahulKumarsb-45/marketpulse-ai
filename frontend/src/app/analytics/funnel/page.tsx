'use client';

import { Alert } from '@/components/ui/alert';
import { HorizontalBarChart } from '@/components/ui/bar-chart';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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

interface FunnelResponse {
  window: { startDate: string; endDate: string };
  overall: {
    stages: Array<{
      stage: string;
      count: number;
      conversionFromPreviousPct: string | null;
      dropOffCount: number | null;
      dropOffPct: string | null;
    }>;
    rates: {
      impressionToClickPct: string | null;
      clickToLeadPct: string | null;
      leadQualificationPct: string | null;
      qualifiedLeadToCustomerPct: string | null;
      clickToCustomerPct: string | null;
      overallImpressionToCustomerPct: string | null;
    };
  };
  byChannel: Array<{
    channel: string;
    rates: {
      impressionToClickPct: string | null;
      clickToLeadPct: string | null;
      clickToCustomerPct: string | null;
    };
  }>;
  stageDefinitionsNote: string;
}

export default function FunnelAnalyticsPage() {
  const { data, isLoading, error, reload } =
    useAnalyticsEndpoint<FunnelResponse>('funnel');

  return (
    <AnalyticsShell
      title="Marketing Funnel Analytics"
      description="Stage-by-stage conversion rates and drop-offs across your marketing funnel"
      exportType="funnel"
      windowRange={data?.window ?? null}
    >
      {isLoading ? (
        <PageLoading label="Loading funnel analytics..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !data || data.overall.stages[0].count === 0 ? (
        <EmptyState
          title="No funnel data in this period"
          description="Log campaign impressions, clicks, leads, and customers to view funnel conversion stages."
        />
      ) : (
        <div className="space-y-6">
          <Alert variant="info">{data.stageDefinitionsNote}</Alert>

          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              {
                label: 'Impr. → Click',
                value: data.overall.rates.impressionToClickPct,
              },
              { label: 'Click → Lead', value: data.overall.rates.clickToLeadPct },
              {
                label: 'Lead Qualification',
                value: data.overall.rates.leadQualificationPct,
              },
              {
                label: 'Qual. Lead → Cust.',
                value: data.overall.rates.qualifiedLeadToCustomerPct,
              },
              {
                label: 'Click → Customer',
                value: data.overall.rates.clickToCustomerPct,
              },
              {
                label: 'Overall Impr. → Cust.',
                value: data.overall.rates.overallImpressionToCustomerPct,
              },
            ].map((r) => (
              <Card key={r.label}>
                <CardContent className="p-4">
                  <p className="text-xs font-medium text-muted-foreground">{r.label}</p>
                  <p className="mt-1 text-lg font-semibold tabular-nums">
                    {r.value !== null ? `${r.value}%` : 'N/A'}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>

          <HorizontalBarChart
            title="Overall Marketing Funnel"
            items={data.overall.stages.map((s) => ({
              label: s.stage,
              value: s.count,
              displayValue: s.count.toLocaleString(),
            }))}
            barClassName="bg-indigo-600"
          />

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Stage</TableHead>
                <TableHead>Count</TableHead>
                <TableHead>Conversion from Previous</TableHead>
                <TableHead>Drop-off Count</TableHead>
                <TableHead>Drop-off (%)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.overall.stages.map((s) => (
                <TableRow key={s.stage}>
                  <TableCell className="font-medium">{s.stage}</TableCell>
                  <TableCell className="tabular-nums">
                    {s.count.toLocaleString()}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {s.conversionFromPreviousPct !== null
                      ? `${s.conversionFromPreviousPct}%`
                      : 'N/A'}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {s.dropOffCount !== null ? s.dropOffCount.toLocaleString() : 'N/A'}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {s.dropOffPct !== null ? `${s.dropOffPct}%` : 'N/A'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {data.byChannel.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Channel-wise Funnel Rates</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Channel</TableHead>
                      <TableHead>Impr. → Click</TableHead>
                      <TableHead>Click → Lead</TableHead>
                      <TableHead>Click → Customer</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.byChannel.map((ch) => (
                      <TableRow key={ch.channel}>
                        <TableCell className="font-medium">{ch.channel}</TableCell>
                        <TableCell className="tabular-nums">
                          {ch.rates.impressionToClickPct
                            ? `${ch.rates.impressionToClickPct}%`
                            : 'N/A'}
                        </TableCell>
                        <TableCell className="tabular-nums">
                          {ch.rates.clickToLeadPct
                            ? `${ch.rates.clickToLeadPct}%`
                            : 'N/A'}
                        </TableCell>
                        <TableCell className="tabular-nums">
                          {ch.rates.clickToCustomerPct
                            ? `${ch.rates.clickToCustomerPct}%`
                            : 'N/A'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </AnalyticsShell>
  );
}
