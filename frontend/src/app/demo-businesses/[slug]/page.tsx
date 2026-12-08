'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { PublicShell } from '@/components/layout/public-shell';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { HorizontalBarChart } from '@/components/ui/bar-chart';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
import { api, ApiClientError } from '@/lib/api-client';
import { formatMoney } from '@/lib/utils';
import type { DemoBusinessDetail } from '@/types/api';

export default function DemoBusinessDashboardPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;

  const [profile, setProfile] = React.useState<DemoBusinessDetail | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadProfile = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await api.demoBusinesses.get(slug);
      setProfile(res.profile);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Failed to load demo dashboard',
      );
    } finally {
      setIsLoading(false);
    }
  }, [slug]);

  React.useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  return (
    <PublicShell>
      <div className="space-y-6">
        <Link
          href="/demo-businesses"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Demo Businesses
        </Link>

        {isLoading ? (
          <PageLoading label="Loading demo dashboard..." />
        ) : error || !profile ? (
          <ErrorState message={error || 'Demo business not found'} onRetry={loadProfile} />
        ) : (
          <div className="space-y-6">
            <Alert variant="info" title={profile.disclaimer}>
              Illustrative sample dashboard ({profile.dashboardJson.campaignDuration}).
              All figures are internally consistent assumptions — not live ad platform data
              or real customer metrics.
            </Alert>

            {/* 1. Business Overview */}
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle className="text-2xl">{profile.name}</CardTitle>
                      <Badge>{profile.category}</Badge>
                      <Badge variant="outline">Sample Data</Badge>
                    </div>
                    <CardDescription className="mt-2">
                      {profile.shortDescription}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <dl className="grid gap-4 border-t pt-4 text-sm sm:grid-cols-4">
                  <div>
                    <dt className="text-muted-foreground">Example Offering</dt>
                    <dd className="mt-0.5 font-medium">{profile.exampleProduct}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Illustrative Price</dt>
                    <dd className="mt-0.5 font-medium tabular-nums">
                      {formatMoney(profile.sellingPrice, profile.currency)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Illustrative Cost</dt>
                    <dd className="mt-0.5 font-medium tabular-nums">
                      {formatMoney(profile.variableCost, profile.currency)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Location</dt>
                    <dd className="mt-0.5 font-medium">
                      {profile.dashboardJson.location}
                    </dd>
                  </div>
                </dl>
              </CardContent>
            </Card>

            {/* 2. Marketing Budget & 6. Revenue / Profitability & 7. Marketing ROI */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardContent className="p-4">
                  <p className="text-xs font-medium text-muted-foreground">
                    Marketing Budget
                  </p>
                  <p className="mt-1.5 text-xl font-semibold tabular-nums">
                    {formatMoney(
                      profile.dashboardJson.summary.totalBudget,
                      profile.currency,
                    )}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {profile.dashboardJson.campaignDuration}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-xs font-medium text-muted-foreground">
                    Illustrative Revenue
                  </p>
                  <p className="mt-1.5 text-xl font-semibold tabular-nums">
                    {formatMoney(
                      profile.dashboardJson.summary.revenue,
                      profile.currency,
                    )}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {Number(profile.dashboardJson.summary.customers).toFixed(1)} est.
                    customers
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-xs font-medium text-muted-foreground">
                    Gross Profit & Contribution
                  </p>
                  <p className="mt-1.5 text-xl font-semibold tabular-nums">
                    {formatMoney(
                      profile.dashboardJson.summary.marketingContribution,
                      profile.currency,
                    )}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Gross profit:{' '}
                    {formatMoney(
                      profile.dashboardJson.summary.grossProfit,
                      profile.currency,
                    )}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-xs font-medium text-muted-foreground">
                    Marketing ROI & ROAS
                  </p>
                  <p className="mt-1.5 text-xl font-semibold tabular-nums">
                    {profile.dashboardJson.summary.marketingRoiPct
                      ? `${Number(profile.dashboardJson.summary.marketingRoiPct).toFixed(1)}%`
                      : 'N/A'}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    ROAS:{' '}
                    {profile.dashboardJson.summary.roas
                      ? `${Number(profile.dashboardJson.summary.roas).toFixed(2)}x`
                      : 'N/A'}{' '}
                    • CAC:{' '}
                    {profile.dashboardJson.summary.cac
                      ? formatMoney(profile.dashboardJson.summary.cac, profile.currency)
                      : 'N/A'}
                  </p>
                </CardContent>
              </Card>
            </div>

            {profile.dashboardJson.repeatAssumptionNote && (
              <Alert variant="info">
                {profile.dashboardJson.repeatAssumptionNote}
              </Alert>
            )}

            {/* 5. Lead and Customer Funnel & 8. Budget Allocation */}
            <div className="grid gap-4 md:grid-cols-2">
              <HorizontalBarChart
                title="Lead & Customer Funnel (Illustrative)"
                description="Progression from clicks/visits to leads and customers"
                items={[
                  {
                    label: 'Clicks / Visits',
                    value: Number(profile.dashboardJson.summary.clicks),
                    displayValue: Number(
                      profile.dashboardJson.summary.clicks,
                    ).toLocaleString('en-US', { maximumFractionDigits: 0 }),
                  },
                  {
                    label: 'Leads / Enquiries',
                    value: Number(profile.dashboardJson.summary.leads),
                    displayValue: Number(profile.dashboardJson.summary.leads).toFixed(1),
                  },
                  {
                    label: 'Customers / Admissions / Bookings',
                    value: Number(profile.dashboardJson.summary.customers),
                    displayValue: Number(profile.dashboardJson.summary.customers).toFixed(
                      1,
                    ),
                  },
                ]}
                barClassName="bg-indigo-600"
              />

              <HorizontalBarChart
                title="Budget Allocation by Channel"
                description="Illustrative distribution across active channels"
                items={profile.dashboardJson.channels.map((ch) => ({
                  label: ch.channelName,
                  value: Number(ch.allocatedBudget),
                  displayValue: formatMoney(ch.allocatedBudget, profile.currency),
                }))}
                barClassName="bg-primary"
              />
            </div>

            {/* 3. Campaign Performance */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Illustrative Campaign Performance
                </CardTitle>
                <CardDescription>
                  Sample campaigns representing this fictional business&apos;s channel mix.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Campaign</TableHead>
                      <TableHead>Channel</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Budget</TableHead>
                      <TableHead>Notes</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {profile.dashboardJson.campaigns.map((camp) => (
                      <TableRow key={camp.name}>
                        <TableCell className="font-medium">{camp.name}</TableCell>
                        <TableCell>{camp.channel}</TableCell>
                        <TableCell>
                          <Badge variant="secondary">{camp.status}</Badge>
                        </TableCell>
                        <TableCell className="tabular-nums">
                          {formatMoney(camp.budget, profile.currency)}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {camp.notes}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            {/* 4. Channel-wise Analytics */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Channel-wise Analytics (Sample Data)
                </CardTitle>
                <CardDescription>
                  All channel metrics sum consistently to the totals above.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Channel</TableHead>
                      <TableHead>Spend</TableHead>
                      <TableHead>Clicks / Visits</TableHead>
                      <TableHead>Leads</TableHead>
                      <TableHead>Customers</TableHead>
                      <TableHead>Revenue</TableHead>
                      <TableHead>Contribution</TableHead>
                      <TableHead>ROAS</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {profile.dashboardJson.channels.map((ch) => (
                      <TableRow key={ch.channelCode}>
                        <TableCell className="font-medium">{ch.channelName}</TableCell>
                        <TableCell className="tabular-nums">
                          {formatMoney(ch.allocatedBudget, profile.currency)}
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
                          {formatMoney(ch.revenue, profile.currency)}
                        </TableCell>
                        <TableCell className="tabular-nums">
                          {formatMoney(ch.marketingContribution, profile.currency)}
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
          </div>
        )}
      </div>
    </PublicShell>
  );
}
