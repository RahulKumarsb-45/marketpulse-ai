'use client';

import * as React from 'react';

export type DatePreset =
  | 'today'
  | 'yesterday'
  | 'last_7_days'
  | 'last_30_days'
  | 'last_90_days'
  | 'this_month'
  | 'previous_month'
  | 'this_quarter'
  | 'this_year'
  | 'custom';

export interface AnalyticsFiltersState {
  preset: DatePreset;
  startDate: string;
  endDate: string;
  businessId: string;
  campaignId: string;
  channel: string;
  objective: string;
  status: string;
  campaignType: string;
}

const DEFAULT_FILTERS: AnalyticsFiltersState = {
  preset: 'last_30_days',
  startDate: '',
  endDate: '',
  businessId: '',
  campaignId: '',
  channel: '',
  objective: '',
  status: '',
  campaignType: '',
};

interface AnalyticsFilterContextValue {
  filters: AnalyticsFiltersState;
  setFilter: <K extends keyof AnalyticsFiltersState>(
    key: K,
    value: AnalyticsFiltersState[K],
  ) => void;
  resetFilters: () => void;
  buildQuery: (workspaceId: string, extra?: Record<string, string>) => string;
}

const AnalyticsFilterContext = React.createContext<AnalyticsFilterContextValue | null>(
  null,
);

export function AnalyticsFilterProvider({ children }: { children: React.ReactNode }) {
  const [filters, setFilters] = React.useState<AnalyticsFiltersState>(DEFAULT_FILTERS);

  const setFilter = React.useCallback(
    <K extends keyof AnalyticsFiltersState>(key: K, value: AnalyticsFiltersState[K]) => {
      setFilters((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const resetFilters = React.useCallback(() => {
    setFilters(DEFAULT_FILTERS);
  }, []);

  const buildQuery = React.useCallback(
    (workspaceId: string, extra?: Record<string, string>) => {
      const qs = new URLSearchParams({ workspaceId, preset: filters.preset });
      if (filters.preset === 'custom' && filters.startDate && filters.endDate) {
        qs.set('startDate', filters.startDate);
        qs.set('endDate', filters.endDate);
      }
      if (filters.businessId) qs.set('businessId', filters.businessId);
      if (filters.campaignId) qs.set('campaignId', filters.campaignId);
      if (filters.channel) qs.set('channel', filters.channel);
      if (filters.objective) qs.set('objective', filters.objective);
      if (filters.status) qs.set('status', filters.status);
      if (filters.campaignType) qs.set('campaignType', filters.campaignType);
      if (extra) {
        for (const [k, v] of Object.entries(extra)) {
          if (v) qs.set(k, v);
        }
      }
      return qs.toString();
    },
    [filters],
  );

  return (
    <AnalyticsFilterContext.Provider
      value={{ filters, setFilter, resetFilters, buildQuery }}
    >
      {children}
    </AnalyticsFilterContext.Provider>
  );
}

export function useAnalyticsFilters() {
  const ctx = React.useContext(AnalyticsFilterContext);
  if (!ctx) {
    throw new Error('useAnalyticsFilters must be used inside AnalyticsFilterProvider');
  }
  return ctx;
}
