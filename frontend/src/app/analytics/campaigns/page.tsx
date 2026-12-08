'use client';

import Link from 'next/link';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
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
import { formatMoney } from '@/lib/utils';

interface RankedCampaign {
  campaignId: string;
  campaignName: string;
  channel: string;
  totalBudget: string;
  totalSpend: string;
  revenue: string;
  marketingContribution: string | null;
  averageCac: string | null;
  overallConversionRatePct: string | null;
  budgetExceeded: boolean;
  decliningPerformance: boolean;
  insufficientData: boolean;
}

interface CampaignIntelligenceResponse {
  window: { startDate: string; endDate: string };
  campaigns: RankedCampaign[];
  rankings: {
    topByRevenue: RankedCampaign[];
    topByContribution: RankedCampaign[];
    lowestCac: RankedCampaign[];
    highestConversionRate: RankedCampaign[];
    exceedingBudget: RankedCampaign[];
    decliningPerformance: RankedCampaign[];
    insufficientData: RankedCampaign[];
  };
}

interface AcquisitionResponse {
  summary: {
    totalLeads: number;
    qualifiedLeads: number;
    totalCustomers: number;
    cpl: string | null;
    cac: string | null;
    leadQualificationRatePct: string | null;
    leadToCustomerRatePct: string | null;
  };
  limitationNote: string;
}

export default function CampaignIntelligencePage() {
  const { data, isLoading, error, reload } =
    useAnalyticsEndpoint<CampaignIntelligenceResponse>('campaigns');
  const { data: acqData } =
    useAnalyticsEndpoint<AcquisitionResponse>('customer-acquisition');

  const currency = 'INR';

  return (
    <AnalyticsShell
      title="Campaign Performance & Customer Acquisition Intelligence"
      description="Metric-specific campaign rankings and customer acquisition efficiency"
      exportType="campaigns"
      windowRange={data?.window ?? null}
    >
      {isLoading ? (
        <PageLoading label="Analyzing campaigns..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !data || data.campaigns.length === 0 ? (
        <EmptyState
          title="No campaigns match these filters"
          description="Create campaigns or reset filters to view campaign intelligence."
        />
      ) : (
        <div className="space-y-6">
          {acqData && (
            <>
              <Alert variant="info">{acqData.limitationNote}</Alert>
              <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {[
                  { label: 'Total Leads', value: acqData.summary.totalLeads },
                  { label: 'Qualified Leads', value: acqData.summary.qualifiedLeads },
                  { label: 'Total Customers', value: acqData.summary.totalCustomers },
                  {
                    label: 'Average CPL',
                    value: acqData.summary.cpl
                      ? formatMoney(acqData.summary.cpl, currency)
                      : 'N/A',
                  },
                  {
                    label: 'Average CAC',
                    value: acqData.summary.cac
                      ? formatMoney(acqData.summary.cac, currency)
                      : 'N/A',
                  },
                  {
                    label: 'Lead Qualification',
                    value: acqData.summary.leadQualificationRatePct
                      ? `${acqData.summary.leadQualificationRatePct}%`
                      : 'N/A',
                  },
                ].map((k) => (
                  <Card key={k.label}>
                    <CardContent className="p-4">
                      <p className="text-xs font-medium text-muted-foreground">
                        {k.label}
                      </p>
                      <p className="mt-1 text-lg font-semibold tabular-nums">
                        {k.value}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </>
          )}

          {/* Separate Metric Rankings */}
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Top Campaigns by Revenue</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {data.rankings.topByRevenue.map((c) => (
                  <div key={c.campaignId} className="flex justify-between">
                    <Link
                      href={`/campaigns/${c.campaignId}`}
                      className="font-medium hover:underline"
                    >
                      {c.campaignName}
                    </Link>
                    <span className="tabular-nums">
                      {formatMoney(c.revenue, currency)}
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Top Campaigns by Marketing Contribution
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {data.rankings.topByContribution.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No campaigns with linked product cost.
                  </p>
                ) : (
                  data.rankings.topByContribution.map((c) => (
                    <div key={c.campaignId} className="flex justify-between">
                      <Link
                        href={`/campaigns/${c.campaignId}`}
                        className="font-medium hover:underline"
                      >
                        {c.campaignName}
                      </Link>
                      <span className="tabular-nums">
                        {formatMoney(c.marketingContribution!, currency)}
                      </span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Lowest CAC Campaigns</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {data.rankings.lowestCac.map((c) => (
                  <div key={c.campaignId} className="flex justify-between">
                    <span>{c.campaignName}</span>
                    <span className="tabular-nums">
                      {formatMoney(c.averageCac!, currency)}
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Alerts: Budget, Declining & Insufficient Data
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                <div>
                  <strong>Exceeding Budget:</strong>{' '}
                  {data.rankings.exceedingBudget.length}
                </div>
                <div>
                  <strong>Declining Performance:</strong>{' '}
                  {data.rankings.decliningPerformance.length}
                </div>
                <div>
                  <strong>Insufficient Data:</strong>{' '}
                  {data.rankings.insufficientData.length}
                </div>
              </CardContent>
            </Card>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Campaign</TableHead>
                <TableHead>Channel</TableHead>
                <TableHead>Spend / Budget</TableHead>
                <TableHead>Revenue</TableHead>
                <TableHead>Contribution</TableHead>
                <TableHead>CAC</TableHead>
                <TableHead>Conv. Rate</TableHead>
                <TableHead>Flags</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.campaigns.map((c) => (
                <TableRow key={c.campaignId}>
                  <TableCell className="font-medium">
                    <Link href={`/campaigns/${c.campaignId}`} className="hover:underline">
                      {c.campaignName}
                    </Link>
                  </TableCell>
                  <TableCell>{c.channel}</TableCell>
                  <TableCell className="tabular-nums">
                    {formatMoney(c.totalSpend, currency)} /{' '}
                    {formatMoney(c.totalBudget, currency)}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {formatMoney(c.revenue, currency)}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {c.marketingContribution !== null
                      ? formatMoney(c.marketingContribution, currency)
                      : 'N/A'}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {c.averageCac ? formatMoney(c.averageCac, currency) : 'N/A'}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {c.overallConversionRatePct
                      ? `${c.overallConversionRatePct}%`
                      : 'N/A'}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {c.budgetExceeded && (
                        <Badge variant="destructive">Over Budget</Badge>
                      )}
                      {c.decliningPerformance && (
                        <Badge variant="secondary">Declining</Badge>
                      )}
                      {c.insufficientData && (
                        <Badge variant="outline">No Data</Badge>
                      )}
                    </div>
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
