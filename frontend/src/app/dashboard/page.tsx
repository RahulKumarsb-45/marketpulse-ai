'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Bot,
  Building2,
  Calculator,
  CheckCircle2,
  Circle,
  DollarSign,
  FlaskConical,
  Lightbulb,
  Megaphone,
  Package,
  Percent,
  Plus,
  RefreshCw,
  Sparkles,
  Target,
  TrendingUp,
  Users,
} from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Badge } from '@/components/ui/badge';
import { HorizontalBarChart } from '@/components/ui/bar-chart';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Input } from '@/components/ui/input';
import { KpiCard } from '@/components/ui/kpi-card';
import { Select } from '@/components/ui/select';
import { PageLoading } from '@/components/ui/spinner';
import { TrendChart, type TrendPoint } from '@/components/ui/trend-chart';
import { useAuth } from '@/features/auth/auth-context';
import { useWorkspace } from '@/features/workspaces/workspace-context';
import { api } from '@/lib/api-client';
import { cn, formatDate, formatMoney } from '@/lib/utils';
import type { Business } from '@/types/api';

type DatePreset =
  | 'last_7_days'
  | 'last_30_days'
  | 'last_90_days'
  | 'this_month'
  | 'previous_month'
  | 'custom';

interface OverviewSummary {
  totalSpend: string;
  revenue: string;
  conversions: number;
  averageCac: string | null;
  overallRoas: string | null;
  overallConversionRatePct: string | null;
  hasData: boolean;
  currency?: string;
  mixedCurrencies?: boolean;
}

interface OverviewData {
  window: { startDate: string; endDate: string };
  summary: OverviewSummary;
  previousSummary: OverviewSummary;
  periodComparison: {
    revenueGrowthPct: number | null;
    spendGrowthPct: number | null;
    leadsGrowthPct: number | null;
    customersGrowthPct: number | null;
  };
}

interface ChannelRow {
  channel: string;
  campaignCount: number;
  insufficientData: boolean;
  totalSpend: string;
  revenue: string;
  conversions: number;
  overallRoas: string | null;
  marketingContribution: string | null;
  hasData: boolean;
}

interface CampaignRow {
  campaignId: string;
  campaignName: string;
  channel: string;
  status: string;
  totalSpend: string;
  revenue: string;
  overallRoas: string | null;
  conversions: number;
  budgetExceeded: boolean;
  decliningPerformance: boolean;
  insufficientData: boolean;
}

interface AiStatusData {
  enabled: boolean;
  configured: boolean;
  provider: string;
  model: string;
  dailyLimit: number;
  usedToday: number;
}

interface AiInsightsData {
  deterministicRisks: string[];
  deterministicOpportunities: string[];
}

interface AiRecommendationItem {
  id: string;
  category: string;
  title: string;
  description: string;
  confidenceLevel: string;
  requiredAction: string;
  status: string;
}

interface ActivityItem {
  id: string;
  title: string;
  description: string;
  entityType: string;
  href: string;
  createdAt: string;
}

const DATE_PRESETS: Array<{ value: DatePreset; label: string }> = [
  { value: 'last_7_days', label: 'Last 7 days' },
  { value: 'last_30_days', label: 'Last 30 days' },
  { value: 'last_90_days', label: 'Last 90 days' },
  { value: 'this_month', label: 'This month' },
  { value: 'previous_month', label: 'Previous month' },
  { value: 'custom', label: 'Custom date range' },
];

const CHANNEL_LABELS: Record<string, string> = {
  INSTAGRAM_ADS: 'Instagram Ads',
  FACEBOOK_ADS: 'Facebook Ads',
  GOOGLE_SEARCH_ADS: 'Google Search Ads',
  GOOGLE_DISPLAY_ADS: 'Google Display Ads',
  YOUTUBE_ADS: 'YouTube Ads',
  INFLUENCER_MARKETING: 'Influencer Marketing',
  SEO: 'Organic Search (SEO)',
  WHATSAPP_MARKETING: 'WhatsApp Marketing',
};

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function calcPctDelta(currentVal: number | null, prevVal: number | null): number | null {
  if (
    currentVal === null ||
    prevVal === null ||
    !Number.isFinite(currentVal) ||
    !Number.isFinite(prevVal) ||
    prevVal <= 0
  ) {
    return null;
  }
  return ((currentVal - prevVal) / prevVal) * 100;
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { credentials: 'include' });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error?.message || 'Failed to load dashboard data');
  }
  return data as T;
}

function getStatusBadgeVariant(
  status: string,
): 'success' | 'warning' | 'destructive' | 'secondary' | 'outline' {
  switch (status) {
    case 'ACTIVE':
      return 'success';
    case 'PAUSED':
    case 'SCHEDULED':
      return 'warning';
    case 'CANCELLED':
      return 'destructive';
    case 'COMPLETED':
      return 'secondary';
    default:
      return 'outline';
  }
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { workspaces, activeWorkspace, selectWorkspace, isLoading: wsLoading } = useWorkspace();

  const [businesses, setBusinesses] = React.useState<Business[]>([]);
  const [selectedBusinessId, setSelectedBusinessId] = React.useState<string>('ALL');
  const [preset, setPreset] = React.useState<DatePreset>('last_30_days');
  const [customStartDate, setCustomStartDate] = React.useState<string>('');
  const [customEndDate, setCustomEndDate] = React.useState<string>('');

  const [overview, setOverview] = React.useState<OverviewData | null>(null);
  const [trends, setTrends] = React.useState<TrendPoint[]>([]);
  const [channels, setChannels] = React.useState<ChannelRow[]>([]);
  const [campaigns, setCampaigns] = React.useState<CampaignRow[]>([]);
  const [aiStatus, setAiStatus] = React.useState<AiStatusData | null>(null);
  const [aiInsights, setAiInsights] = React.useState<AiInsightsData | null>(null);
  const [recommendations, setRecommendations] = React.useState<AiRecommendationItem[]>([]);
  const [activities, setActivities] = React.useState<ActivityItem[]>([]);

  const [campaignStatusFilter, setCampaignStatusFilter] = React.useState<string>('ALL');
  const [campaignChannelFilter, setCampaignChannelFilter] = React.useState<string>('ALL');

  const [loading, setLoading] = React.useState(false);
  const [refreshing, setRefreshing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = React.useState<Date | null>(null);

  const loadDashboard = React.useCallback(
    async (isManualRefresh = false) => {
      if (!activeWorkspace) {
        setBusinesses([]);
        setOverview(null);
        setTrends([]);
        setChannels([]);
        setCampaigns([]);
        setActivities([]);
        return;
      }

      if (preset === 'custom' && (!customStartDate || !customEndDate)) {
        return;
      }

      if (isManualRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const bizRes = await api.businesses.list(activeWorkspace.id);
        setBusinesses(bizRes.businesses);

        const validBusinessId =
          selectedBusinessId !== 'ALL' &&
          bizRes.businesses.some((b) => b.id === selectedBusinessId)
            ? selectedBusinessId
            : 'ALL';
        if (validBusinessId !== selectedBusinessId) {
          setSelectedBusinessId('ALL');
        }

        const qs = new URLSearchParams({
          workspaceId: activeWorkspace.id,
          preset,
        });
        if (validBusinessId !== 'ALL') {
          qs.set('businessId', validBusinessId);
        }
        if (preset === 'custom' && customStartDate && customEndDate) {
          qs.set('startDate', customStartDate);
          qs.set('endDate', customEndDate);
        }

        const queryStr = qs.toString();

        const [
          overviewRes,
          trendsRes,
          channelsRes,
          campaignsRes,
          activityRes,
          aiStatusRes,
          aiInsightsRes,
          aiRecsRes,
        ] = await Promise.all([
          fetchJson<OverviewData>(`/api/analytics/overview?${queryStr}`),
          fetchJson<{ series: TrendPoint[] }>(`/api/analytics/trends?${queryStr}&granularity=daily`),
          fetchJson<{ channels: ChannelRow[] }>(`/api/analytics/channels?${queryStr}`),
          fetchJson<{ campaigns: CampaignRow[] }>(`/api/analytics/campaigns?${queryStr}`),
          api.workspaces.activity(activeWorkspace.id).catch(() => ({ activities: [] })),
          fetchJson<AiStatusData>(`/api/ai/status?workspaceId=${activeWorkspace.id}`).catch(() => null),
          fetchJson<AiInsightsData>(`/api/ai/insights?${queryStr}`).catch(() => null),
          fetchJson<{ recommendations: AiRecommendationItem[] }>(
            `/api/ai/recommendations?workspaceId=${activeWorkspace.id}`,
          ).catch(() => ({ recommendations: [] })),
        ]);

        setOverview(overviewRes);
        setTrends(trendsRes.series || []);
        setChannels(channelsRes.channels || []);
        setCampaigns(campaignsRes.campaigns || []);
        setActivities(activityRes.activities || []);
        setAiStatus(aiStatusRes);
        setAiInsights(aiInsightsRes);
        setRecommendations(aiRecsRes.recommendations || []);
        setLastUpdated(new Date());
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load dashboard data.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [activeWorkspace, selectedBusinessId, preset, customStartDate, customEndDate],
  );

  React.useEffect(() => {
    void loadDashboard(false);
  }, [loadDashboard]);

  const activeBusiness = React.useMemo(
    () => businesses.find((b) => b.id === selectedBusinessId) ?? null,
    [businesses, selectedBusinessId],
  );

  const currency =
    activeBusiness?.currency ||
    overview?.summary.currency ||
    businesses[0]?.currency ||
    'USD';

  const summary = overview?.summary;
  const prevSummary = overview?.previousSummary;

  const roasChangePct = summary && prevSummary
    ? calcPctDelta(
        summary.overallRoas !== null ? Number(summary.overallRoas) : null,
        prevSummary.overallRoas !== null ? Number(prevSummary.overallRoas) : null,
      )
    : null;

  const cacChangePct = summary && prevSummary
    ? calcPctDelta(
        summary.averageCac !== null ? Number(summary.averageCac) : null,
        prevSummary.averageCac !== null ? Number(prevSummary.averageCac) : null,
      )
    : null;

  const convRateChangePct = summary && prevSummary
    ? calcPctDelta(
        summary.overallConversionRatePct !== null
          ? Number(summary.overallConversionRatePct)
          : null,
        prevSummary.overallConversionRatePct !== null
          ? Number(prevSummary.overallConversionRatePct)
          : null,
      )
    : null;

  const conversionsChangePct = summary && prevSummary
    ? calcPctDelta(
        summary.hasData ? summary.conversions : null,
        prevSummary.hasData ? prevSummary.conversions : null,
      )
    : null;

  const filteredCampaigns = React.useMemo(() => {
    return campaigns.filter((c) => {
      if (campaignStatusFilter !== 'ALL' && c.status !== campaignStatusFilter) return false;
      if (campaignChannelFilter !== 'ALL' && c.channel !== campaignChannelFilter) return false;
      return true;
    });
  }, [campaigns, campaignStatusFilter, campaignChannelFilter]);

  const activeCampaignCount = React.useMemo(
    () => campaigns.filter((c) => c.status === 'ACTIVE').length,
    [campaigns],
  );

  const activeChannels = React.useMemo(
    () => channels.filter((ch) => ch.campaignCount > 0 || ch.hasData),
    [channels],
  );

  const totalProductsCount = React.useMemo(
    () => businesses.reduce((sum, b) => sum + (b._count?.products ?? 0), 0),
    [businesses],
  );

  const checklistSteps = [
    {
      label: 'Create or select a workspace',
      done: Boolean(activeWorkspace),
      href: '/workspaces',
    },
    {
      label: 'Add your first business profile',
      done: businesses.length > 0,
      href: '/businesses',
    },
    {
      label: 'Add products or services',
      done: totalProductsCount > 0,
      href: '/businesses',
    },
    {
      label: 'Create your first marketing campaign',
      done: campaigns.length > 0,
      href: '/campaigns/new',
    },
    {
      label: 'Record daily campaign performance',
      done: Boolean(summary?.hasData),
      href: campaigns[0] ? `/campaigns/${campaigns[0].campaignId}/performance` : '/campaigns',
    },
    {
      label: 'Explore Analytics & AI Insights',
      done: Boolean(summary?.hasData) && Boolean(aiStatus?.configured),
      href: '/ai-analyst/overview',
    },
  ];

  const greeting = getGreeting();

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Dashboard Header */}
        <div className="flex flex-col gap-4 rounded-xl border bg-card p-5 shadow-card lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {greeting}, {user?.name || 'Welcome to MarketPulse AI'}
              </h1>
              {activeWorkspace && (
                <Badge variant="outline" className="font-medium">
                  {activeWorkspace.name}
                </Badge>
              )}
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Here&apos;s what&apos;s happening with your marketing performance.
            </p>
            {lastUpdated && (
              <p className="mt-1.5 text-xs text-muted-foreground tabular-nums">
                Last updated: {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                {overview?.window
                  ? ` · Reporting window: ${formatDate(overview.window.startDate)} – ${formatDate(overview.window.endDate)}`
                  : ''}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {workspaces.length > 1 && (
              <Select
                aria-label="Select workspace"
                value={activeWorkspace?.id ?? ''}
                onChange={(e) => selectWorkspace(e.target.value)}
                className="w-full sm:w-44"
              >
                {workspaces.map((ws) => (
                  <option key={ws.id} value={ws.id}>
                    {ws.name}
                  </option>
                ))}
              </Select>
            )}

            <Select
              aria-label="Select business"
              value={selectedBusinessId}
              onChange={(e) => setSelectedBusinessId(e.target.value)}
              disabled={businesses.length === 0}
              className="w-full sm:w-44"
            >
              <option value="ALL">All Businesses</option>
              {businesses.map((biz) => (
                <option key={biz.id} value={biz.id}>
                  {biz.name}
                </option>
              ))}
            </Select>

            <Select
              aria-label="Select date range"
              value={preset}
              onChange={(e) => setPreset(e.target.value as DatePreset)}
              className="w-full sm:w-40"
            >
              {DATE_PRESETS.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </Select>

            <Button
              variant="outline"
              size="sm"
              onClick={() => void loadDashboard(true)}
              disabled={loading || refreshing || !activeWorkspace}
              aria-label="Refresh dashboard"
            >
              <RefreshCw className={cn('h-4 w-4', refreshing && 'animate-spin')} />
              Refresh
            </Button>
          </div>
        </div>

        {preset === 'custom' && (
          <Card>
            <CardContent className="flex flex-wrap items-end gap-3 p-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Start Date
                </label>
                <Input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  End Date
                </label>
                <Input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                />
              </div>
              <Button
                size="sm"
                onClick={() => void loadDashboard(true)}
                disabled={!customStartDate || !customEndDate}
              >
                Apply Range
              </Button>
            </CardContent>
          </Card>
        )}

        {wsLoading || (loading && !overview) ? (
          <PageLoading label="Loading marketing intelligence..." />
        ) : !activeWorkspace ? (
          <EmptyState
            icon={Building2}
            title="Select or create a workspace to begin"
            description="Workspaces isolate your businesses, campaigns, analytics, and Gemini AI insights."
            action={
              <Link href="/workspaces">
                <Button>
                  <Plus className="h-4 w-4" />
                  Go to Workspaces
                </Button>
              </Link>
            }
          />
        ) : error ? (
          <ErrorState message={error} onRetry={() => void loadDashboard(true)} />
        ) : (
          <>
            {/* Empty State / First-Time Onboarding */}
            {businesses.length === 0 && (
              <Card className="border-primary/30 bg-primary/5">
                <CardContent className="flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
                  <div className="space-y-1.5">
                    <Badge variant="default">Getting Started</Badge>
                    <h2 className="text-lg font-semibold text-foreground">
                      Start by adding your first business
                    </h2>
                    <p className="max-w-2xl text-sm text-muted-foreground">
                      Add a business profile to unlock campaign tracking, real-time analytics, and grounded Gemini AI recommendations. Or explore our interactive simulator and demo profiles anytime.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    <Link href="/businesses">
                      <Button>
                        <Plus className="h-4 w-4" />
                        Add Your First Business
                      </Button>
                    </Link>
                    <Link href="/simulator">
                      <Button variant="outline">Try Simulator</Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* 6 KPI Cards */}
            <section aria-label="Key performance indicators">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
                <KpiCard
                  label="Total Marketing Spend"
                  value={summary?.hasData ? formatMoney(summary.totalSpend, currency) : '--'}
                  changePct={overview?.periodComparison.spendGrowthPct ?? null}
                  tooltip="Total recorded ad spend across campaigns in the selected reporting window."
                  icon={DollarSign}
                />
                <KpiCard
                  label="Total Revenue"
                  value={summary?.hasData ? formatMoney(summary.revenue, currency) : '--'}
                  changePct={overview?.periodComparison.revenueGrowthPct ?? null}
                  tooltip="Total attributed revenue generated from recorded campaign performance."
                  icon={TrendingUp}
                />
                <KpiCard
                  label="ROAS"
                  value={
                    summary?.overallRoas !== null && summary?.overallRoas !== undefined
                      ? `${Number(summary.overallRoas).toFixed(2)}x`
                      : '--'
                  }
                  changePct={roasChangePct}
                  tooltip="Return on Ad Spend (Total Revenue / Total Marketing Spend)."
                  icon={BarChart3}
                />
                <KpiCard
                  label="CAC"
                  value={
                    summary?.averageCac !== null && summary?.averageCac !== undefined
                      ? formatMoney(summary.averageCac, currency)
                      : '--'
                  }
                  changePct={cacChangePct}
                  invertTrendColor
                  tooltip="Customer Acquisition Cost (Total Marketing Spend / Total Customers). Lower is better."
                  icon={Users}
                />
                <KpiCard
                  label="Conversion Rate"
                  value={
                    summary?.overallConversionRatePct !== null &&
                    summary?.overallConversionRatePct !== undefined
                      ? `${Number(summary.overallConversionRatePct).toFixed(2)}%`
                      : '--'
                  }
                  changePct={convRateChangePct}
                  tooltip="Percentage of recorded clicks that resulted in conversions."
                  icon={Percent}
                />
                <KpiCard
                  label="Total Conversions"
                  value={summary?.hasData ? summary.conversions.toLocaleString() : '--'}
                  changePct={conversionsChangePct}
                  tooltip="Total conversions recorded across campaigns in the selected period."
                  icon={Target}
                />
              </div>
              {summary?.mixedCurrencies && (
                <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">
                  Note: Multiple currencies exist in this workspace. Select a specific business above for exact single-currency totals.
                </p>
              )}
            </section>

            {/* Revenue & Marketing Performance Trend + Quick Actions */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <Card className="lg:col-span-2">
                <CardHeader className="flex flex-row items-center justify-between gap-2">
                  <div>
                    <CardTitle>Revenue &amp; Marketing Performance</CardTitle>
                    <CardDescription>
                      Daily revenue, spend, and optional conversions across the selected period
                    </CardDescription>
                  </div>
                  <Link href="/analytics/overview">
                    <Button variant="ghost" size="sm">
                      Full Analytics
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </CardHeader>
                <CardContent>
                  <TrendChart series={trends} currency={currency} />
                </CardContent>
              </Card>

              {/* Quick Actions */}
              <Card>
                <CardHeader>
                  <CardTitle>Quick Actions</CardTitle>
                  <CardDescription>Jump directly to key workflows</CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-1 gap-2.5">
                  <Link
                    href="/businesses"
                    className="flex items-center justify-between rounded-lg border bg-surface/50 px-3.5 py-2.5 text-sm font-medium transition-colors hover:border-primary/40 hover:bg-accent"
                  >
                    <span className="flex items-center gap-2.5">
                      <Building2 className="h-4 w-4 text-primary" />
                      Add Business
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                  </Link>
                  <Link
                    href="/businesses"
                    className="flex items-center justify-between rounded-lg border bg-surface/50 px-3.5 py-2.5 text-sm font-medium transition-colors hover:border-primary/40 hover:bg-accent"
                  >
                    <span className="flex items-center gap-2.5">
                      <Package className="h-4 w-4 text-primary" />
                      Add Product
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                  </Link>
                  <Link
                    href="/campaigns/new"
                    className="flex items-center justify-between rounded-lg border bg-surface/50 px-3.5 py-2.5 text-sm font-medium transition-colors hover:border-primary/40 hover:bg-accent"
                  >
                    <span className="flex items-center gap-2.5">
                      <Megaphone className="h-4 w-4 text-primary" />
                      Create Campaign
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                  </Link>
                  <Link
                    href="/simulator"
                    className="flex items-center justify-between rounded-lg border bg-surface/50 px-3.5 py-2.5 text-sm font-medium transition-colors hover:border-primary/40 hover:bg-accent"
                  >
                    <span className="flex items-center gap-2.5">
                      <Calculator className="h-4 w-4 text-primary" />
                      Run Investment Simulation
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                  </Link>
                  <Link
                    href="/experiments/new"
                    className="flex items-center justify-between rounded-lg border bg-surface/50 px-3.5 py-2.5 text-sm font-medium transition-colors hover:border-primary/40 hover:bg-accent"
                  >
                    <span className="flex items-center gap-2.5">
                      <FlaskConical className="h-4 w-4 text-primary" />
                      Create A/B Experiment
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                  </Link>
                  <Link
                    href="/ai-analyst/overview"
                    className="flex items-center justify-between rounded-lg border border-primary/30 bg-primary/5 px-3.5 py-2.5 text-sm font-medium text-primary transition-colors hover:bg-primary/10"
                  >
                    <span className="flex items-center gap-2.5">
                      <Sparkles className="h-4 w-4" />
                      Open AI Marketing Analyst
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </CardContent>
              </Card>
            </div>

            {/* Campaign Performance + Channel Breakdown */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <Card className="lg:col-span-2">
                <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <CardTitle>Campaign Performance</CardTitle>
                      <Badge variant="secondary">{activeCampaignCount} active</Badge>
                    </div>
                    <CardDescription>
                      Click any campaign to inspect budget, daily metrics, and audit history
                    </CardDescription>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Select
                      aria-label="Filter campaigns by status"
                      value={campaignStatusFilter}
                      onChange={(e) => setCampaignStatusFilter(e.target.value)}
                      className="w-32"
                    >
                      <option value="ALL">All Statuses</option>
                      <option value="ACTIVE">Active</option>
                      <option value="DRAFT">Draft</option>
                      <option value="PAUSED">Paused</option>
                      <option value="COMPLETED">Completed</option>
                    </Select>
                    <Select
                      aria-label="Filter campaigns by channel"
                      value={campaignChannelFilter}
                      onChange={(e) => setCampaignChannelFilter(e.target.value)}
                      className="w-36"
                    >
                      <option value="ALL">All Channels</option>
                      {Object.entries(CHANNEL_LABELS).map(([val, label]) => (
                        <option key={val} value={val}>
                          {label}
                        </option>
                      ))}
                    </Select>
                    <Link href="/campaigns">
                      <Button variant="ghost" size="sm">
                        View all campaigns
                      </Button>
                    </Link>
                  </div>
                </CardHeader>
                <CardContent>
                  {filteredCampaigns.length === 0 ? (
                    <EmptyState
                      icon={Megaphone}
                      title="No campaigns match your filters"
                      description="Create a campaign or adjust your status and channel filters."
                      action={
                        <Link href="/campaigns/new">
                          <Button size="sm">
                            <Plus className="h-4 w-4" />
                            Create Campaign
                          </Button>
                        </Link>
                      }
                    />
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead>
                          <tr className="border-b text-xs uppercase tracking-wider text-muted-foreground">
                            <th className="pb-2.5 pr-4 font-medium">Campaign</th>
                            <th className="pb-2.5 pr-4 font-medium">Channel</th>
                            <th className="pb-2.5 pr-4 font-medium">Status</th>
                            <th className="pb-2.5 pr-4 text-right font-medium">Spend</th>
                            <th className="pb-2.5 pr-4 text-right font-medium">Revenue</th>
                            <th className="pb-2.5 pr-4 text-right font-medium">ROAS</th>
                            <th className="pb-2.5 pr-4 text-right font-medium">Conv.</th>
                            <th className="pb-2.5 font-medium">Signal</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y">
                          {filteredCampaigns.slice(0, 6).map((c) => (
                            <tr key={c.campaignId} className="transition-colors hover:bg-muted/40">
                              <td className="py-3 pr-4 font-medium">
                                <Link
                                  href={`/campaigns/${c.campaignId}`}
                                  className="text-foreground hover:text-primary hover:underline"
                                >
                                  {c.campaignName}
                                </Link>
                              </td>
                              <td className="py-3 pr-4 text-muted-foreground">
                                {CHANNEL_LABELS[c.channel] || c.channel}
                              </td>
                              <td className="py-3 pr-4">
                                <Badge variant={getStatusBadgeVariant(c.status)}>
                                  {c.status}
                                </Badge>
                              </td>
                              <td className="py-3 pr-4 text-right tabular-nums">
                                {formatMoney(c.totalSpend, currency)}
                              </td>
                              <td className="py-3 pr-4 text-right tabular-nums">
                                {formatMoney(c.revenue, currency)}
                              </td>
                              <td className="py-3 pr-4 text-right tabular-nums">
                                {c.overallRoas !== null ? `${Number(c.overallRoas).toFixed(2)}x` : '--'}
                              </td>
                              <td className="py-3 pr-4 text-right tabular-nums">
                                {c.conversions.toLocaleString()}
                              </td>
                              <td className="py-3">
                                {c.budgetExceeded ? (
                                  <Badge variant="destructive">Over Budget</Badge>
                                ) : c.decliningPerformance ? (
                                  <Badge variant="warning">Declining</Badge>
                                ) : c.insufficientData ? (
                                  <Badge variant="outline">Low Data</Badge>
                                ) : (
                                  <Badge variant="success">Healthy</Badge>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Marketing Channel Breakdown */}
              <div className="space-y-4">
                {activeChannels.length === 0 ? (
                  <Card>
                    <CardHeader>
                      <CardTitle>Marketing Channels</CardTitle>
                      <CardDescription>Spend and revenue by channel</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <EmptyState
                        icon={BarChart3}
                        title="No channel data yet"
                        description="Active campaigns with recorded performance will appear here."
                      />
                    </CardContent>
                  </Card>
                ) : (
                  <HorizontalBarChart
                    title="Channel Revenue Breakdown"
                    description="Only channels with recorded campaigns are shown"
                    items={activeChannels.map((ch) => ({
                      label: CHANNEL_LABELS[ch.channel] || ch.channel,
                      value: Number(ch.revenue) || 0,
                      displayValue: formatMoney(ch.revenue, currency),
                      sublabel: `Spend: ${formatMoney(ch.totalSpend, currency)} · Conv: ${ch.conversions} · ROAS: ${
                        ch.overallRoas !== null ? `${Number(ch.overallRoas).toFixed(2)}x` : '--'
                      }`,
                    }))}
                  />
                )}
              </div>
            </div>

            {/* AI Marketing Insights + Recent Activity */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* Gemini AI Marketing Insights */}
              <Card>
                <CardHeader className="flex flex-row items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Bot className="h-4 w-4 text-primary" />
                      <CardTitle>AI Marketing Insights</CardTitle>
                    </div>
                    <CardDescription>
                      Grounded observations &amp; recommendations powered by Google Gemini
                    </CardDescription>
                  </div>
                  <Badge variant={aiStatus?.configured && aiStatus?.enabled ? 'success' : 'outline'}>
                    {aiStatus?.configured && aiStatus?.enabled
                      ? `Gemini Ready (${aiStatus.usedToday}/${aiStatus.dailyLimit})`
                      : aiStatus?.enabled
                        ? 'Key Missing'
                        : 'AI Disabled'}
                  </Badge>
                </CardHeader>
                <CardContent className="space-y-4">
                  {aiInsights &&
                  (aiInsights.deterministicRisks.length > 0 ||
                    aiInsights.deterministicOpportunities.length > 0) ? (
                    <div className="space-y-3">
                      {aiInsights.deterministicRisks.slice(0, 2).map((risk, idx) => (
                        <div
                          key={`risk-${idx}`}
                          className="flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm"
                        >
                          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                          <span>{risk}</span>
                        </div>
                      ))}
                      {aiInsights.deterministicOpportunities.slice(0, 2).map((opp, idx) => (
                        <div
                          key={`opp-${idx}`}
                          className="flex items-start gap-2.5 rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm"
                        >
                          <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                          <span>{opp}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Record campaign performance data to unlock automated risk detection and growth opportunities.
                    </p>
                  )}

                  {recommendations.length > 0 && (
                    <div className="space-y-2 border-t pt-3">
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Recent Recommendations
                      </p>
                      {recommendations.slice(0, 2).map((rec) => (
                        <div key={rec.id} className="rounded-lg border bg-surface/40 p-3">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-medium">{rec.title}</p>
                            <Badge variant="outline">{rec.confidenceLevel}</Badge>
                          </div>
                          <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                            {rec.description}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2 pt-1">
                    <Link href="/ai-analyst/overview">
                      <Button size="sm">
                        <Sparkles className="h-4 w-4" />
                        Open AI Marketing Analyst
                      </Button>
                    </Link>
                    <Link href="/ai-analyst/chat">
                      <Button variant="outline" size="sm">
                        Ask AI Analyst
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>

              {/* Recent Activity */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Activity className="h-4 w-4 text-primary" />
                      <CardTitle>Recent Activity</CardTitle>
                    </div>
                    <CardDescription>
                      Real workspace, campaign, and experiment events
                    </CardDescription>
                  </div>
                </CardHeader>
                <CardContent>
                  {activities.length === 0 ? (
                    <EmptyState
                      icon={Activity}
                      title="No recent activity yet"
                      description="Creating businesses, campaigns, or experiments will appear in this timeline."
                    />
                  ) : (
                    <ul className="divide-y">
                      {activities.slice(0, 6).map((act) => (
                        <li key={act.id} className="flex items-start justify-between gap-3 py-2.5">
                          <div className="min-w-0">
                            <Link
                              href={act.href}
                              className="text-sm font-medium text-foreground hover:text-primary hover:underline"
                            >
                              {act.title}
                            </Link>
                            <p className="truncate text-xs text-muted-foreground">
                              {act.description}
                            </p>
                          </div>
                          <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                            {formatDate(act.createdAt)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Business Overview & Getting Started Checklist */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <Card className="lg:col-span-2">
                <CardHeader className="flex flex-row items-center justify-between gap-2">
                  <div>
                    <CardTitle>Business Overview</CardTitle>
                    <CardDescription>
                      Active businesses in {activeWorkspace.name}
                    </CardDescription>
                  </div>
                  <Link href="/businesses">
                    <Button variant="ghost" size="sm">
                      Manage Businesses
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </CardHeader>
                <CardContent>
                  {businesses.length === 0 ? (
                    <EmptyState
                      icon={Building2}
                      title="No businesses added yet"
                      description="Create your first business profile to organize products and campaigns."
                      action={
                        <Link href="/businesses">
                          <Button size="sm">Add Business</Button>
                        </Link>
                      }
                    />
                  ) : (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {businesses.map((biz) => (
                        <Link
                          key={biz.id}
                          href="/businesses"
                          className="rounded-lg border bg-surface/40 p-3.5 transition-colors hover:border-primary/40 hover:bg-accent/50"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate font-semibold text-foreground">{biz.name}</p>
                            <Badge variant="outline">{biz.currency}</Badge>
                          </div>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {biz.industry} · {biz.country}
                          </p>
                          <p className="mt-2 text-xs text-muted-foreground tabular-nums">
                            {biz._count?.products ?? 0} products/services
                          </p>
                        </Link>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Getting Started Checklist</CardTitle>
                  <CardDescription>
                    {checklistSteps.filter((s) => s.done).length} of {checklistSteps.length} completed
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2.5">
                    {checklistSteps.map((step) => (
                      <li key={step.label}>
                        <Link
                          href={step.href}
                          className="flex items-center gap-2.5 rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-accent"
                        >
                          {step.done ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                          ) : (
                            <Circle className="h-4 w-4 shrink-0 text-muted-foreground" />
                          )}
                          <span
                            className={cn(
                              step.done
                                ? 'text-muted-foreground line-through'
                                : 'font-medium text-foreground',
                            )}
                          >
                            {step.label}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
