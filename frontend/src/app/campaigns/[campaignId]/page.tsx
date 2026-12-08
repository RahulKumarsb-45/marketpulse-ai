'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  Archive,
  ArrowLeft,
  BarChart3,
  Download,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { HorizontalBarChart } from '@/components/ui/bar-chart';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { PageLoading } from '@/components/ui/spinner';
import { useToast } from '@/components/ui/toast';
import { CampaignStatusBadge } from '@/features/campaigns/status-badge';
import { api, ApiClientError } from '@/lib/api-client';
import { formatDate, formatMoney } from '@/lib/utils';
import type {
  Campaign,
  CampaignActivityItem,
  CampaignMetricsSummary,
  CampaignPerformanceRecord,
  CampaignStatus,
} from '@/types/api';

export default function CampaignDashboardPage() {
  const params = useParams<{ campaignId: string }>();
  const campaignId = params.campaignId;
  const router = useRouter();
  const { showToast } = useToast();

  const [campaign, setCampaign] = React.useState<Campaign | null>(null);
  const [metrics, setMetrics] = React.useState<CampaignMetricsSummary | null>(null);
  const [allowedStatuses, setAllowedStatuses] = React.useState<CampaignStatus[]>([]);
  const [performance, setPerformance] = React.useState<CampaignPerformanceRecord[]>([]);
  const [missingDates, setMissingDates] = React.useState<string[]>([]);
  const [activities, setActivities] = React.useState<CampaignActivityItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [isTransitioning, setIsTransitioning] = React.useState(false);
  const [confirmDelete, setConfirmDelete] = React.useState(false);
  const [isDeleting, setIsDeleting] = React.useState(false);

  const loadData = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await api.campaigns.get(campaignId);
      setCampaign(res.campaign);
      setMetrics(res.metrics);
      setAllowedStatuses(res.allowedNextStatuses);
      setPerformance(res.performance);
      setMissingDates(res.missingDates);
      setActivities(res.activities);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Failed to load campaign dashboard',
      );
    } finally {
      setIsLoading(false);
    }
  }, [campaignId]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleStatusChange = async (nextStatus: CampaignStatus) => {
    setIsTransitioning(true);
    try {
      await api.campaigns.transitionStatus(campaignId, nextStatus);
      showToast(`Campaign status updated to ${nextStatus}`);
      await loadData();
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Failed to update status',
        'error',
      );
    } finally {
      setIsTransitioning(false);
    }
  };

  const handleArchive = async () => {
    setIsTransitioning(true);
    try {
      await api.campaigns.archive(campaignId);
      showToast('Campaign archived');
      await loadData();
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Failed to archive campaign',
        'error',
      );
    } finally {
      setIsTransitioning(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await api.campaigns.delete(campaignId);
      showToast('Campaign deleted');
      router.push('/campaigns');
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Cannot delete campaign',
        'error',
      );
      setConfirmDelete(false);
    } finally {
      setIsDeleting(false);
    }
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

        {isLoading ? (
          <PageLoading label="Loading campaign dashboard..." />
        ) : error || !campaign || !metrics ? (
          <ErrorState message={error || 'Campaign not found'} onRetry={loadData} />
        ) : (
          <>
            {/* Overview & Actions */}
            <Card>
              <CardHeader>
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle className="text-2xl">{campaign.name}</CardTitle>
                      <CampaignStatusBadge status={campaign.status} />
                      <Badge variant="outline">{campaign.channel}</Badge>
                    </div>
                    <CardDescription>
                      {campaign.business?.name} • {campaign.objective} •{' '}
                      {campaign.campaignType}
                    </CardDescription>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Link href={`/campaigns/${campaign.id}/performance`}>
                      <Button size="sm">
                        <Plus className="h-4 w-4" />
                        Log Performance
                      </Button>
                    </Link>
                    <a
                      href={`/api/campaigns/${campaign.id}/performance/export`}
                      download
                    >
                      <Button variant="outline" size="sm">
                        <Download className="h-4 w-4" />
                        Export CSV
                      </Button>
                    </a>
                    <Link href={`/campaigns/${campaign.id}/edit`}>
                      <Button variant="outline" size="sm">
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                    </Link>
                    {allowedStatuses.includes('ARCHIVED') && (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={isTransitioning}
                        onClick={handleArchive}
                      >
                        <Archive className="h-3.5 w-3.5" />
                        Archive
                      </Button>
                    )}
                    {performance.length === 0 && (
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => setConfirmDelete(true)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <dl className="grid gap-4 border-t pt-4 text-sm sm:grid-cols-4">
                  <div>
                    <dt className="text-muted-foreground">Schedule</dt>
                    <dd className="mt-0.5 font-medium">
                      {campaign.startDate} → {campaign.endDate}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Product / Service</dt>
                    <dd className="mt-0.5 font-medium">
                      {campaign.product?.name || 'Not linked (ROI unavailable)'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Target Audience</dt>
                    <dd className="mt-0.5 font-medium">
                      {campaign.targetAudience || 'Not specified'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Target Location</dt>
                    <dd className="mt-0.5 font-medium">
                      {campaign.targetLocation || 'Not specified'}
                    </dd>
                  </div>
                </dl>

                {allowedStatuses.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 border-t pt-4">
                    <span className="text-xs font-medium text-muted-foreground">
                      Transition Status:
                    </span>
                    {allowedStatuses
                      .filter((s) => s !== 'ARCHIVED')
                      .map((nextStatus) => (
                        <Button
                          key={nextStatus}
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isTransitioning}
                          onClick={() => handleStatusChange(nextStatus)}
                        >
                          Mark {nextStatus}
                        </Button>
                      ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {metrics.budgetExceeded && (
              <Alert variant="error" title="Budget Exceeded">
                Actual reported spend ({formatMoney(metrics.actualSpend, campaign.currency)})
                exceeds the allocated campaign budget (
                {formatMoney(metrics.totalBudget, campaign.currency)}).
              </Alert>
            )}

            {missingDates.length > 0 && campaign.status === 'ACTIVE' && (
              <Alert variant="info" title="Missing Daily Performance Reports">
                {missingDates.length} date(s) within the active campaign window do not yet
                have reported metrics (e.g., {missingDates.slice(0, 5).join(', ')}
                {missingDates.length > 5 ? '...' : ''}).
              </Alert>
            )}

            {/* Budget & Performance Summary KPIs */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardContent className="p-4">
                  <p className="text-xs font-medium text-muted-foreground">
                    Total Budget
                  </p>
                  <p className="mt-1 text-xl font-semibold tabular-nums">
                    {formatMoney(metrics.totalBudget, campaign.currency)}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Remaining: {formatMoney(metrics.remainingBudget, campaign.currency)}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-xs font-medium text-muted-foreground">
                    Actual Spend (Reported)
                  </p>
                  <p className="mt-1 text-xl font-semibold tabular-nums">
                    {formatMoney(metrics.actualSpend, campaign.currency)}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Utilization:{' '}
                    {metrics.budgetUtilizationPct
                      ? `${metrics.budgetUtilizationPct}%`
                      : 'N/A'}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-xs font-medium text-muted-foreground">
                    Impressions & Clicks
                  </p>
                  <p className="mt-1 text-xl font-semibold tabular-nums">
                    {metrics.clicks.toLocaleString()} clicks
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {metrics.impressions.toLocaleString()} impr. • CTR:{' '}
                    {metrics.ctrPct ? `${metrics.ctrPct}%` : 'N/A'}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-xs font-medium text-muted-foreground">
                    Leads & Customers
                  </p>
                  <p className="mt-1 text-xl font-semibold tabular-nums">
                    {metrics.customers.toLocaleString()} customers
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {metrics.leads} leads ({metrics.qualifiedLeads} qualified) •{' '}
                    {metrics.conversions} conv.
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Efficiency & Profitability KPIs */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardContent className="p-4">
                  <p className="text-xs font-medium text-muted-foreground">
                    Reported Revenue
                  </p>
                  <p className="mt-1 text-xl font-semibold tabular-nums">
                    {formatMoney(metrics.revenue, campaign.currency)}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    ROAS: {metrics.roas ? `${Number(metrics.roas).toFixed(2)}x` : 'N/A'}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-xs font-medium text-muted-foreground">
                    CPC & CPM
                  </p>
                  <p className="mt-1 text-xl font-semibold tabular-nums">
                    {metrics.cpc ? formatMoney(metrics.cpc, campaign.currency) : 'N/A'}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    CPM:{' '}
                    {metrics.cpm ? formatMoney(metrics.cpm, campaign.currency) : 'N/A'}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-xs font-medium text-muted-foreground">
                    CPL & CAC
                  </p>
                  <p className="mt-1 text-xl font-semibold tabular-nums">
                    {metrics.cac ? formatMoney(metrics.cac, campaign.currency) : 'N/A'}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    CPL:{' '}
                    {metrics.cpl ? formatMoney(metrics.cpl, campaign.currency) : 'N/A'} •
                    Conv. Rate:{' '}
                    {metrics.conversionRatePct ? `${metrics.conversionRatePct}%` : 'N/A'}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-xs font-medium text-muted-foreground">
                    Gross Profit & ROI
                  </p>
                  <p className="mt-1 text-xl font-semibold tabular-nums">
                    {metrics.profitabilityAvailable && metrics.marketingRoiPct
                      ? `${metrics.marketingRoiPct}% ROI`
                      : 'Unavailable'}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {metrics.profitabilityAvailable && metrics.grossProfit !== null
                      ? `Gross Profit: ${formatMoney(metrics.grossProfit, campaign.currency)}`
                      : 'Link a product with unit cost to compute profit & ROI'}
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Visual Analytics */}
            {performance.length === 0 ? (
              <EmptyState
                icon={BarChart3}
                title="No performance records reported yet"
                description="Add daily performance metrics manually or import a CSV to populate trend charts."
                action={
                  <Link href={`/campaigns/${campaign.id}/performance`}>
                    <Button size="sm">
                      <Plus className="h-4 w-4" />
                      Add Performance Data
                    </Button>
                  </Link>
                }
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                <HorizontalBarChart
                  title="Daily Spend Trend (Reported)"
                  items={performance.map((p) => ({
                    label: p.reportDate,
                    value: Number(p.actualSpend),
                    displayValue: formatMoney(p.actualSpend, campaign.currency),
                  }))}
                  barClassName="bg-primary"
                />
                <HorizontalBarChart
                  title="Daily Revenue Trend (Reported)"
                  items={performance.map((p) => ({
                    label: p.reportDate,
                    value: Number(p.revenue),
                    displayValue: formatMoney(p.revenue, campaign.currency),
                  }))}
                  barClassName="bg-emerald-600"
                />
                <HorizontalBarChart
                  title="Daily Leads Trend (Reported)"
                  items={performance.map((p) => ({
                    label: p.reportDate,
                    value: p.leads,
                    displayValue: `${p.leads} leads`,
                  }))}
                  barClassName="bg-indigo-600"
                />
                <HorizontalBarChart
                  title="Budget Utilization"
                  items={[
                    {
                      label: 'Reported Spend',
                      value: Number(metrics.actualSpend),
                      displayValue: formatMoney(metrics.actualSpend, campaign.currency),
                    },
                    {
                      label: 'Total Budget',
                      value: Number(metrics.totalBudget),
                      displayValue: formatMoney(metrics.totalBudget, campaign.currency),
                    },
                  ]}
                  barClassName="bg-amber-600"
                />
              </div>
            )}

            {/* Activity & Audit Timeline */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Activity & Audit History</CardTitle>
                <CardDescription>
                  Chronological record of lifecycle, budget, and performance changes.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {activities.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No activity recorded.</p>
                ) : (
                  <div className="space-y-3">
                    {activities.map((act) => (
                      <div
                        key={act.id}
                        className="flex flex-col justify-between gap-1 border-b pb-3 text-sm last:border-b-0 last:pb-0 sm:flex-row sm:items-center"
                      >
                        <div>
                          <Badge variant="outline" className="mr-2 text-[10px]">
                            {act.eventType}
                          </Badge>
                          <span>{act.summary}</span>
                        </div>
                        <span className="shrink-0 text-xs text-muted-foreground">
                          {act.actor?.name || 'System'} • {formatDate(act.createdAt)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={handleDelete}
        title="Delete campaign?"
        description="This permanently deletes this campaign. Campaigns with historical performance records must be archived instead."
        confirmLabel="Delete Campaign"
        isLoading={isDeleting}
      />
    </AppShell>
  );
}
