'use client';

import * as React from 'react';
import Link from 'next/link';
import { GitCompare, Megaphone, Plus, Search } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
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
import { CampaignStatusBadge } from '@/features/campaigns/status-badge';
import { useWorkspace } from '@/features/workspaces/workspace-context';
import { api } from '@/lib/api-client';
import { CAMPAIGN_CHANNELS } from '@/lib/constants';
import { formatMoney } from '@/lib/utils';
import type { Business, Campaign } from '@/types/api';

export default function CampaignsPage() {
  const { activeWorkspace, isLoading: wsLoading } = useWorkspace();
  const [campaigns, setCampaigns] = React.useState<Campaign[]>([]);
  const [businesses, setBusinesses] = React.useState<Business[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const [search, setSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('');
  const [businessFilter, setBusinessFilter] = React.useState('');
  const [channelFilter, setChannelFilter] = React.useState('');
  const [sortBy, setSortBy] = React.useState('createdAt');
  const [page, setPage] = React.useState(1);
  const [totalPages, setTotalPages] = React.useState(1);

  const loadData = React.useCallback(async () => {
    if (!activeWorkspace) return;
    setIsLoading(true);
    setError(null);
    try {
      const [campRes, bizRes] = await Promise.all([
        api.campaigns.list(activeWorkspace.id, {
          search: search || undefined,
          status: statusFilter || undefined,
          businessId: businessFilter || undefined,
          channel: channelFilter || undefined,
          sortBy,
          page,
        }),
        api.businesses.list(activeWorkspace.id),
      ]);
      setCampaigns(campRes.campaigns);
      setTotalPages(campRes.pagination.totalPages);
      setBusinesses(bizRes.businesses);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load campaigns');
    } finally {
      setIsLoading(false);
    }
  }, [
    activeWorkspace,
    search,
    statusFilter,
    businessFilter,
    channelFilter,
    sortBy,
    page,
  ]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Campaigns</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {activeWorkspace
                ? `Managing campaigns in ${activeWorkspace.name}`
                : 'Select a workspace to manage campaigns.'}
            </p>
          </div>
          {activeWorkspace && (
            <div className="flex flex-wrap gap-2">
              <Link href="/campaigns/compare">
                <Button variant="outline">
                  <GitCompare className="h-4 w-4" />
                  Compare
                </Button>
              </Link>
              <Link href="/campaigns/new">
                <Button>
                  <Plus className="h-4 w-4" />
                  New Campaign
                </Button>
              </Link>
            </div>
          )}
        </div>

        {/* Filters */}
        {activeWorkspace && (
          <div className="grid gap-3 rounded-lg border bg-card p-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                aria-label="Search campaigns"
                placeholder="Search campaigns..."
                className="pl-9"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            <Select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Statuses</option>
              <option value="DRAFT">Draft</option>
              <option value="SCHEDULED">Scheduled</option>
              <option value="ACTIVE">Active</option>
              <option value="PAUSED">Paused</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
              <option value="ARCHIVED">Archived</option>
            </Select>

            <Select
              aria-label="Filter by business"
              value={businessFilter}
              onChange={(e) => {
                setBusinessFilter(e.target.value);
                setPage(1);
              }}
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
              value={channelFilter}
              onChange={(e) => {
                setChannelFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Channels</option>
              {CAMPAIGN_CHANNELS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>

            <Select
              aria-label="Sort campaigns"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="createdAt">Newest First</option>
              <option value="startDate">Start Date</option>
              <option value="totalBudget">Total Budget</option>
              <option value="name">Name</option>
            </Select>
          </div>
        )}

        {wsLoading || isLoading ? (
          <PageLoading label="Loading campaigns..." />
        ) : !activeWorkspace ? (
          <EmptyState
            icon={Megaphone}
            title="No workspace selected"
            description="Select or create a workspace first."
          />
        ) : error ? (
          <ErrorState message={error} onRetry={loadData} />
        ) : campaigns.length === 0 ? (
          <EmptyState
            icon={Megaphone}
            title="No campaigns found"
            description="Create your first campaign to track budgets, daily performance, and ROI."
            action={
              <Link href="/campaigns/new">
                <Button>
                  <Plus className="h-4 w-4" />
                  Create Campaign
                </Button>
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Campaign</TableHead>
                  <TableHead>Channel</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Dates</TableHead>
                  <TableHead>Budget</TableHead>
                  <TableHead>Spend / Util.</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {campaigns.map((camp) => (
                  <TableRow key={camp.id}>
                    <TableCell>
                      <Link
                        href={`/campaigns/${camp.id}`}
                        className="font-medium text-foreground hover:text-primary hover:underline"
                      >
                        {camp.name}
                      </Link>
                      <div className="text-xs text-muted-foreground">
                        {camp.business?.name} • {camp.objective}
                      </div>
                    </TableCell>
                    <TableCell>{camp.channel}</TableCell>
                    <TableCell>
                      <CampaignStatusBadge status={camp.status} />
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {camp.startDate} → {camp.endDate}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {formatMoney(camp.totalBudget, camp.currency)}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      <div>
                        {formatMoney(camp.metrics?.actualSpend ?? '0', camp.currency)}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {camp.metrics?.budgetUtilizationPct
                          ? `${camp.metrics.budgetUtilizationPct}%`
                          : 'N/A'}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Link href={`/campaigns/${camp.id}`}>
                        <Button variant="outline" size="sm">
                          Dashboard
                        </Button>
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            {totalPages > 1 && (
              <div className="flex items-center justify-end gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </Button>
                <span className="text-xs text-muted-foreground">
                  Page {page} of {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
