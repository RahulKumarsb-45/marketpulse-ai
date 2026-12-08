'use client';

import * as React from 'react';
import { useAnalyticsFilters } from '@/features/analytics/analytics-context';
import { useWorkspace } from '@/features/workspaces/workspace-context';

export function useAnalyticsEndpoint<T>(
  endpoint: string,
  extra?: Record<string, string>,
) {
  const { activeWorkspace } = useWorkspace();
  const { filters, buildQuery } = useAnalyticsFilters();
  const [data, setData] = React.useState<T | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const extraKey = JSON.stringify(extra || {});

  const reload = React.useCallback(async () => {
    if (!activeWorkspace) {
      setData(null);
      return;
    }
    if (filters.preset === 'custom' && (!filters.startDate || !filters.endDate)) {
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const qs = buildQuery(activeWorkspace.id, extra);
      const res = await fetch(`/api/analytics/${endpoint}?${qs}`, {
        credentials: 'include',
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error?.message || 'Failed to load analytics');
      }
      const json = (await res.json()) as T;
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load analytics');
    } finally {
      setIsLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeWorkspace, endpoint, buildQuery, filters, extraKey]);

  React.useEffect(() => {
    void reload();
  }, [reload]);

  return { data, isLoading, error, reload };
}
