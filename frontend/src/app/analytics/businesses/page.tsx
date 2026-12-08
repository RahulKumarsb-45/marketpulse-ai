'use client';

import * as React from 'react';
import Link from 'next/link';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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

interface WorkspaceBusinessesResponse {
  window: { startDate: string; endDate: string };
  businesses: Array<{
    businessId: string;
    businessName: string;
    currency: string;
    campaignCount: number;
    totalSpend: string;
    leads: number;
    customers: number;
    revenue: string;
    grossProfit: string | null;
    marketingContribution: string | null;
    overallRoas: string | null;
    marketingRoiPct: string | null;
  }>;
}

interface DemoAnalyticsResponse {
  disclaimer: string;
  businesses: Array<{
    slug: string;
    name: string;
    category: string;
    exampleProduct: string;
    currency: string;
    disclaimer: string;
    summary: {
      totalAllocatedSpend: string;
      leads: string;
      customers: string;
      revenue: string;
      grossProfit: string;
      marketingContribution: string;
      cac: string | null;
      roas: string | null;
      marketingRoiPct: string | null;
    };
  }>;
}

export default function BusinessAnalyticsPage() {
  const { data, isLoading, error, reload } =
    useAnalyticsEndpoint<WorkspaceBusinessesResponse>('businesses');
  const [demoData, setDemoData] = React.useState<DemoAnalyticsResponse | null>(null);

  React.useEffect(() => {
    fetch('/api/analytics/demo-businesses')
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json) setDemoData(json);
      })
      .catch(() => {});
  }, []);

  return (
    <AnalyticsShell
      title="Business-Level Analytics"
      description="Compare real workspace businesses separately from fictional demo business profiles"
      exportType="businesses"
      windowRange={data?.window ?? null}
    >
      {isLoading ? (
        <PageLoading label="Loading business analytics..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <div className="space-y-8">
          {/* Real Workspace Businesses */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Workspace Businesses</CardTitle>
              <CardDescription>
                Aggregated strictly from stored campaign performance in your active
                workspace.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!data || data.businesses.length === 0 ? (
                <EmptyState
                  title="No workspace business analytics"
                  description="Create campaigns and log performance records for your businesses."
                />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Business</TableHead>
                      <TableHead>Campaigns</TableHead>
                      <TableHead>Spend</TableHead>
                      <TableHead>Leads</TableHead>
                      <TableHead>Customers</TableHead>
                      <TableHead>Revenue</TableHead>
                      <TableHead>ROAS</TableHead>
                      <TableHead>Contribution</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.businesses.map((b) => (
                      <TableRow key={b.businessId}>
                        <TableCell className="font-medium">
                          {b.businessName}
                        </TableCell>
                        <TableCell>{b.campaignCount}</TableCell>
                        <TableCell className="tabular-nums">
                          {formatMoney(b.totalSpend, b.currency)}
                        </TableCell>
                        <TableCell className="tabular-nums">{b.leads}</TableCell>
                        <TableCell className="tabular-nums">{b.customers}</TableCell>
                        <TableCell className="tabular-nums">
                          {formatMoney(b.revenue, b.currency)}
                        </TableCell>
                        <TableCell className="tabular-nums">
                          {b.overallRoas
                            ? `${Number(b.overallRoas).toFixed(2)}x`
                            : 'N/A'}
                        </TableCell>
                        <TableCell className="tabular-nums">
                          {b.marketingContribution !== null
                            ? formatMoney(b.marketingContribution, b.currency)
                            : 'N/A'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          {/* Isolated Five Fictional Demo Businesses */}
          {demoData && (
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-base">
                      Fictional Demo Business Analytics (Isolated)
                    </CardTitle>
                    <CardDescription>
                      Five illustrative business profiles stored separately from real
                      workspace data.
                    </CardDescription>
                  </div>
                  <Badge variant="outline">DEMO DATA — FICTIONAL BUSINESS</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <Alert variant="info" title={demoData.disclaimer}>
                  These five businesses are fictional examples and are never mixed into
                  your workspace totals.
                </Alert>

                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Demo Business</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Spend</TableHead>
                      <TableHead>Leads</TableHead>
                      <TableHead>Customers</TableHead>
                      <TableHead>Revenue</TableHead>
                      <TableHead>Contribution</TableHead>
                      <TableHead>ROAS / ROI</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {demoData.businesses.map((d) => (
                      <TableRow key={d.slug}>
                        <TableCell>
                          <Link
                            href={`/demo-businesses/${d.slug}`}
                            className="font-medium text-primary hover:underline"
                          >
                            {d.name}
                          </Link>
                        </TableCell>
                        <TableCell>{d.category}</TableCell>
                        <TableCell className="tabular-nums">
                          {formatMoney(d.summary.totalAllocatedSpend, d.currency)}
                        </TableCell>
                        <TableCell className="tabular-nums">
                          {Number(d.summary.leads).toFixed(1)}
                        </TableCell>
                        <TableCell className="tabular-nums">
                          {Number(d.summary.customers).toFixed(1)}
                        </TableCell>
                        <TableCell className="tabular-nums">
                          {formatMoney(d.summary.revenue, d.currency)}
                        </TableCell>
                        <TableCell className="tabular-nums">
                          {formatMoney(d.summary.marketingContribution, d.currency)}
                        </TableCell>
                        <TableCell className="tabular-nums">
                          {d.summary.roas
                            ? `${Number(d.summary.roas).toFixed(2)}x`
                            : 'N/A'}{' '}
                          ({d.summary.marketingRoiPct ?? 'N/A'}%)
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
