'use client';

import * as React from 'react';
import { Stethoscope } from 'lucide-react';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ErrorState } from '@/components/ui/error-state';
import { Select } from '@/components/ui/select';
import { PageLoading } from '@/components/ui/spinner';
import { AIShell } from '@/features/ai/ai-shell';
import { useWorkspace } from '@/features/workspaces/workspace-context';
import { api } from '@/lib/api-client';
import { formatDate, formatMoney } from '@/lib/utils';
import type { Business } from '@/types/api';

interface InsightsResponse {
  context: {
    reportingPeriod: { preset: string; startDate: string; endDate: string };
    dataFreshness: string;
    dataSource: string;
    overview: {
      totalSpend: string;
      revenue: string;
      marketingContribution: string | null;
      averageCac: string | null;
      overallRoas: string | null;
      hasData: boolean;
    };
  };
  deterministicRisks: string[];
  deterministicOpportunities: string[];
}

interface DiagnosisResponse {
  diagnosis: {
    summary: string;
    diagnoses: Array<{
      title: string;
      observation: string;
      supportingMetrics: string;
      possibleExplanation: string;
      confidenceLevel: string;
      suggestedInvestigation: string;
      recommendedNextAction: string;
    }>;
  };
}

export default function AIAnalystOverviewPage() {
  const { activeWorkspace } = useWorkspace();
  const [businesses, setBusinesses] = React.useState<Business[]>([]);
  const [businessId, setBusinessId] = React.useState('');
  const [preset, setPreset] = React.useState('last_30_days');
  const [insights, setInsights] = React.useState<InsightsResponse | null>(null);
  const [diagnosis, setDiagnosis] = React.useState<DiagnosisResponse | null>(null);
  const [diagError, setDiagError] = React.useState<string | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);
  const [isDiagnosing, setIsDiagnosing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!activeWorkspace) return;
    api.businesses.list(activeWorkspace.id).then((r) => setBusinesses(r.businesses));
  }, [activeWorkspace]);

  const loadInsights = React.useCallback(async () => {
    if (!activeWorkspace) return;
    setIsLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ workspaceId: activeWorkspace.id, preset });
      if (businessId) qs.set('businessId', businessId);
      const res = await fetch(`/api/ai/insights?${qs.toString()}`, {
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Failed to load workspace insights');
      setInsights(await res.json());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load insights');
    } finally {
      setIsLoading(false);
    }
  }, [activeWorkspace, businessId, preset]);

  React.useEffect(() => {
    void loadInsights();
  }, [loadInsights]);

  const handleRunDiagnosis = async () => {
    if (!activeWorkspace) return;
    setDiagError(null);
    setIsDiagnosing(true);
    try {
      const res = await fetch('/api/ai/diagnose', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspaceId: activeWorkspace.id,
          businessId: businessId || null,
          preset,
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        throw new Error(body?.error?.message || 'AI diagnosis failed');
      }
      setDiagnosis(body);
    } catch (err) {
      setDiagError(err instanceof Error ? err.message : 'AI diagnosis unavailable');
    } finally {
      setIsDiagnosing(false);
    }
  };

  return (
    <AIShell
      title="AI Marketing Analyst"
      description="Grounded performance insights, risk detection, and advisory campaign diagnosis"
    >
      <div className="grid gap-3 rounded-lg border bg-card p-4 sm:grid-cols-3">
        <Select
          aria-label="Select business context"
          value={businessId}
          onChange={(e) => setBusinessId(e.target.value)}
        >
          <option value="">All Workspace Businesses</option>
          {businesses.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </Select>

        <Select
          aria-label="Select reporting period"
          value={preset}
          onChange={(e) => setPreset(e.target.value)}
        >
          <option value="last_7_days">Last 7 Days</option>
          <option value="last_30_days">Last 30 Days</option>
          <option value="last_90_days">Last 90 Days</option>
          <option value="this_month">This Month</option>
          <option value="this_year">This Year</option>
        </Select>

        <Button
          type="button"
          onClick={handleRunDiagnosis}
          isLoading={isDiagnosing}
          disabled={!activeWorkspace}
          title={!activeWorkspace ? 'Create or select a workspace first' : undefined}
        >
          <Stethoscope className="h-4 w-4" />
          Run AI Campaign Diagnosis
        </Button>
      </div>

      {!activeWorkspace && (
        <Alert variant="info" title="Workspace Required">
          Create or select a workspace first to load grounded insights and run AI campaign diagnosis.
        </Alert>
      )}

      {isLoading ? (
        <PageLoading label="Loading grounded workspace context..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadInsights} />
      ) : (
        insights && (
          <div className="space-y-6">
            <div className="text-xs text-muted-foreground">
              Reporting Period:{' '}
              <strong>
                {insights.context.reportingPeriod.startDate} to{' '}
                {insights.context.reportingPeriod.endDate}
              </strong>{' '}
              • Data Freshness: {formatDate(insights.context.dataFreshness)} • Source:{' '}
              {insights.context.dataSource}
            </div>

            {/* Verified Metric Snapshot */}
            {(() => {
              const selectedBiz = businesses.find((b) => b.id === businessId);
              const currency = selectedBiz?.currency || businesses[0]?.currency || 'USD';
              return (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {[
                {
                  label: 'Reported Spend',
                  value: formatMoney(insights.context.overview.totalSpend, currency),
                },
                {
                  label: 'Reported Revenue',
                  value: formatMoney(insights.context.overview.revenue, currency),
                },
                {
                  label: 'Marketing Contribution',
                  value:
                    insights.context.overview.marketingContribution !== null
                      ? formatMoney(
                          insights.context.overview.marketingContribution,
                          currency,
                        )
                      : 'N/A',
                },
                {
                  label: 'Average CAC',
                  value:
                    insights.context.overview.averageCac !== null
                      ? formatMoney(insights.context.overview.averageCac, currency)
                      : 'N/A',
                },
                {
                  label: 'Overall ROAS',
                  value:
                    insights.context.overview.overallRoas !== null
                      ? `${Number(insights.context.overview.overallRoas).toFixed(2)}x`
                      : 'N/A',
                },
              ].map((k) => (
                <Card key={k.label}>
                  <CardContent className="p-4">
                    <p className="text-xs text-muted-foreground">{k.label}</p>
                    <p className="mt-1 text-lg font-semibold tabular-nums">{k.value}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
              );
            })()}

            {/* Deterministic Grounded Risks & Opportunities */}
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    Observed Marketing Risks (Verified Data)
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  {insights.deterministicRisks.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No budget overruns or declining-ROAS alerts detected in this period.
                    </p>
                  ) : (
                    insights.deterministicRisks.map((r, i) => (
                      <div key={i} className="rounded-md border p-2.5 text-xs">
                        {r}
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    Observed Positive Contributors (Verified Data)
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  {insights.deterministicOpportunities.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No campaigns with positive marketing contribution recorded in this
                      period.
                    </p>
                  ) : (
                    insights.deterministicOpportunities.map((o, i) => (
                      <div key={i} className="rounded-md border p-2.5 text-xs">
                        {o}
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>

            {diagError && <Alert variant="error">{diagError}</Alert>}

            {diagnosis && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">AI Campaign Diagnosis</CardTitle>
                  <CardDescription>{diagnosis.diagnosis.summary}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {diagnosis.diagnosis.diagnoses.map((d, idx) => (
                    <div key={idx} className="rounded-lg border p-4 space-y-2 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold">{d.title}</span>
                        <Badge variant="outline">{d.confidenceLevel}</Badge>
                      </div>
                      <p className="text-xs">
                        <strong>Observed:</strong> {d.observation} ({d.supportingMetrics})
                      </p>
                      <p className="text-xs text-muted-foreground">
                        <strong>Possible Explanation:</strong> {d.possibleExplanation}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        <strong>Suggested Investigation:</strong>{' '}
                        {d.suggestedInvestigation}
                      </p>
                      <p className="text-xs">
                        <strong>Recommended Next Action:</strong>{' '}
                        {d.recommendedNextAction}
                      </p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        )
      )}
    </AIShell>
  );
}
