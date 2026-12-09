'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Download, Printer, RotateCcw } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import {
  type DatePreset,
  useAnalyticsFilters,
} from '@/features/analytics/analytics-context';
import { useWorkspace } from '@/features/workspaces/workspace-context';
import { api } from '@/lib/api-client';
import {
  CAMPAIGN_CHANNELS,
  CAMPAIGN_OBJECTIVES,
  CAMPAIGN_TYPES,
} from '@/lib/constants';
import { cn } from '@/lib/utils';
import type { Business, Campaign } from '@/types/api';

const ANALYTICS_TABS = [
  { href: '/analytics/overview', label: 'Overview' },
  { href: '/analytics/channels', label: 'Channels' },
  { href: '/analytics/funnel', label: 'Funnel' },
  { href: '/analytics/revenue', label: 'Revenue' },
  { href: '/analytics/profitability', label: 'Profitability' },
  { href: '/analytics/campaigns', label: 'Campaigns & Acquisition' },
  { href: '/analytics/businesses', label: 'Businesses' },
];

export function AnalyticsShell({
  title,
  description,
  exportType,
  windowRange,
  children,
}: {
  title: string;
  description: string;
  exportType:
    | 'overview'
    | 'channels'
    | 'campaigns'
    | 'funnel'
    | 'revenue'
    | 'profitability'
    | 'businesses';
  windowRange?: { startDate: string; endDate: string } | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { activeWorkspace } = useWorkspace();
  const { filters, setFilter, resetFilters, buildQuery } = useAnalyticsFilters();
  const [businesses, setBusinesses] = React.useState<Business[]>([]);
  const [campaigns, setCampaigns] = React.useState<Campaign[]>([]);

  React.useEffect(() => {
    if (!activeWorkspace) return;
    Promise.all([
      api.businesses.list(activeWorkspace.id),
      api.campaigns.list(activeWorkspace.id, { pageSize: 50 }),
    ])
      .then(([bRes, cRes]) => {
        setBusinesses(bRes.businesses);
        setCampaigns(cRes.campaigns);
      })
      .catch(() => {});
  }, [activeWorkspace]);

  const exportUrl = activeWorkspace
    ? `/api/analytics/export?${buildQuery(activeWorkspace.id, { type: exportType })}`
    : '#';

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between print:hidden">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {description}
              {windowRange && (
                <span className="ml-2 font-medium text-foreground">
                  ({windowRange.startDate} to {windowRange.endDate})
                </span>
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => window.print()}
            >
              <Printer className="h-4 w-4" />
              Print
            </Button>
            {activeWorkspace && (
              <a href={exportUrl} download>
                <Button type="button" variant="outline" size="sm">
                  <Download className="h-4 w-4" />
                  Export CSV
                </Button>
              </a>
            )}
          </div>
        </div>

        {/* Sub-navigation tabs */}
        <div className="flex flex-wrap gap-1.5 border-b pb-3 print:hidden">
          {ANALYTICS_TABS.map((tab) => {
            const active = pathname === tab.href;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm',
                  active
                    ? 'bg-primary text-primary-foreground shadow-soft'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                )}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>

        {/* Global Filter Bar */}
        <div className="space-y-3 rounded-lg border bg-card p-4 print:hidden">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Select
              aria-label="Date range preset"
              value={filters.preset}
              onChange={(e) => setFilter('preset', e.target.value as DatePreset)}
            >
              <option value="today">Today</option>
              <option value="yesterday">Yesterday</option>
              <option value="last_7_days">Last 7 Days</option>
              <option value="last_30_days">Last 30 Days</option>
              <option value="last_90_days">Last 90 Days</option>
              <option value="this_month">This Month</option>
              <option value="previous_month">Previous Month</option>
              <option value="this_quarter">This Quarter</option>
              <option value="this_year">This Year</option>
              <option value="custom">Custom Date Range</option>
            </Select>

            <Select
              aria-label="Filter by business"
              value={filters.businessId}
              onChange={(e) => setFilter('businessId', e.target.value)}
            >
              <option value="">All Businesses</option>
              {businesses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>

            <Select
              aria-label="Filter by channel"
              value={filters.channel}
              onChange={(e) => setFilter('channel', e.target.value)}
            >
              <option value="">All Channels</option>
              {CAMPAIGN_CHANNELS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>

            <Select
              aria-label="Filter by campaign"
              value={filters.campaignId}
              onChange={(e) => setFilter('campaignId', e.target.value)}
            >
              <option value="">All Campaigns</option>
              {campaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Select
              aria-label="Filter by objective"
              value={filters.objective}
              onChange={(e) => setFilter('objective', e.target.value)}
            >
              <option value="">All Objectives</option>
              {CAMPAIGN_OBJECTIVES.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </Select>

            <Select
              aria-label="Filter by status"
              value={filters.status}
              onChange={(e) => setFilter('status', e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="PAUSED">Paused</option>
              <option value="COMPLETED">Completed</option>
              <option value="DRAFT">Draft</option>
              <option value="SCHEDULED">Scheduled</option>
              <option value="ARCHIVED">Archived</option>
            </Select>

            <Select
              aria-label="Filter by campaign type"
              value={filters.campaignType}
              onChange={(e) => setFilter('campaignType', e.target.value)}
            >
              <option value="">All Campaign Types</option>
              {CAMPAIGN_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={resetFilters}
              className="h-10"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Filters
            </Button>
          </div>

          {filters.preset === 'custom' && (
            <div className="grid gap-3 pt-1 sm:grid-cols-2">
              <Input
                aria-label="Custom start date"
                type="date"
                value={filters.startDate}
                onChange={(e) => setFilter('startDate', e.target.value)}
              />
              <Input
                aria-label="Custom end date"
                type="date"
                value={filters.endDate}
                onChange={(e) => setFilter('endDate', e.target.value)}
              />
            </div>
          )}
        </div>

        {children}
      </div>
    </AppShell>
  );
}
