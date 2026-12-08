'use client';

import * as React from 'react';
import Link from 'next/link';
import { Building2, Layers, Plus, ExternalLink } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { PageLoading } from '@/components/ui/spinner';
import { useWorkspace } from '@/features/workspaces/workspace-context';
import { api } from '@/lib/api-client';
import { formatDate } from '@/lib/utils';
import type { Business } from '@/types/api';

export default function BusinessesPage() {
  const { activeWorkspace, isLoading: wsLoading } = useWorkspace();
  const [businesses, setBusinesses] = React.useState<Business[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const loadBusinesses = React.useCallback(async () => {
    if (!activeWorkspace) {
      setBusinesses([]);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const res = await api.businesses.list(activeWorkspace.id);
      setBusinesses(res.businesses);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load businesses');
    } finally {
      setIsLoading(false);
    }
  }, [activeWorkspace]);

  React.useEffect(() => {
    void loadBusinesses();
  }, [loadBusinesses]);

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Businesses</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {activeWorkspace
                ? `Managing businesses in ${activeWorkspace.name}`
                : 'Select or create a workspace to manage businesses.'}
            </p>
          </div>
          {activeWorkspace && (
            <Link href="/businesses/new">
              <Button>
                <Plus className="h-4 w-4" />
                Add Business
              </Button>
            </Link>
          )}
        </div>

        {wsLoading || isLoading ? (
          <PageLoading label="Loading businesses..." />
        ) : !activeWorkspace ? (
          <EmptyState
            icon={Layers}
            title="No workspace selected"
            description="Create a workspace first before adding businesses."
            action={
              <Link href="/workspaces/new">
                <Button>
                  <Plus className="h-4 w-4" />
                  Create Workspace
                </Button>
              </Link>
            }
          />
        ) : error ? (
          <ErrorState message={error} onRetry={loadBusinesses} />
        ) : businesses.length === 0 ? (
          <EmptyState
            icon={Building2}
            title="No businesses in this workspace"
            description="Add your first business to start organizing its products and services."
            action={
              <Link href="/businesses/new">
                <Button>
                  <Plus className="h-4 w-4" />
                  Add Business
                </Button>
              </Link>
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {businesses.map((biz) => (
              <Card key={biz.id} className="flex flex-col justify-between">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <CardTitle className="truncate text-base">{biz.name}</CardTitle>
                      <CardDescription className="mt-1">{biz.industry}</CardDescription>
                    </div>
                    <Badge variant="outline">{biz.currency}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="line-clamp-2 min-h-[40px] text-sm text-muted-foreground">
                    {biz.description || 'No description provided.'}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-xs text-muted-foreground">
                    <span>
                      {biz.country} • {biz._count?.products ?? 0} items
                    </span>
                    <span>Added {formatDate(biz.createdAt)}</span>
                  </div>

                  <Link href={`/businesses/${biz.id}`} className="block">
                    <Button variant="outline" size="sm" className="w-full">
                      View Details
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
