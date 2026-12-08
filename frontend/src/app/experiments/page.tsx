'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Copy, FlaskConical, GitCompare, Plus } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
import { useToast } from '@/components/ui/toast';
import { useWorkspace } from '@/features/workspaces/workspace-context';
import { api, ApiClientError } from '@/lib/api-client';
import type { DemoExperimentItem, Experiment } from '@/types/api';

export default function ExperimentsPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const { activeWorkspace, isLoading: wsLoading } = useWorkspace();

  const [experiments, setExperiments] = React.useState<Experiment[]>([]);
  const [demoData, setDemoData] = React.useState<{
    disclaimer: string;
    experiments: DemoExperimentItem[];
  } | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const loadData = React.useCallback(async () => {
    if (!activeWorkspace) return;
    setIsLoading(true);
    setError(null);
    try {
      const [expRes, demoRes] = await Promise.all([
        api.experiments.list(activeWorkspace.id),
        api.demoExperiments.list(),
      ]);
      setExperiments(expRes.experiments);
      setDemoData(demoRes);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Failed to load experiments',
      );
    } finally {
      setIsLoading(false);
    }
  }, [activeWorkspace]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleDuplicate = async (id: string) => {
    try {
      const res = await api.experiments.duplicate(id);
      showToast('Experiment duplicated');
      router.push(`/experiments/${res.experiment.id}`);
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Failed to duplicate',
        'error',
      );
    }
  };

  return (
    <AppShell>
      <div className="space-y-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Experiment Lab</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Design structured marketing experiments, log variant observations, and
              evaluate statistical uncertainty.
            </p>
          </div>
          {activeWorkspace && (
            <div className="flex flex-wrap gap-2">
              <Link href="/experiments/compare">
                <Button variant="outline">
                  <GitCompare className="h-4 w-4" />
                  Compare Experiments
                </Button>
              </Link>
              <Link href="/experiments/new">
                <Button>
                  <Plus className="h-4 w-4" />
                  New Experiment
                </Button>
              </Link>
            </div>
          )}
        </div>

        {wsLoading || isLoading ? (
          <PageLoading label="Loading Experiment Lab..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadData} />
        ) : !activeWorkspace ? (
          <EmptyState
            icon={FlaskConical}
            title="No workspace selected"
            description="Select or create a workspace to manage experiments."
          />
        ) : experiments.length === 0 ? (
          <EmptyState
            icon={FlaskConical}
            title="No experiments yet"
            description="Create your first A/B test or marketing experiment to compare variants."
            action={
              <Link href="/experiments/new">
                <Button>
                  <Plus className="h-4 w-4" />
                  Create Experiment
                </Button>
              </Link>
            }
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Experiment</TableHead>
                <TableHead>Channel & Type</TableHead>
                <TableHead>Primary Metric</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Dates</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {experiments.map((exp) => (
                <TableRow key={exp.id}>
                  <TableCell>
                    <Link
                      href={`/experiments/${exp.id}`}
                      className="font-medium hover:text-primary hover:underline"
                    >
                      {exp.name}
                    </Link>
                    <div className="text-xs text-muted-foreground">
                      {exp.business?.name} • {exp.objective}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div>{exp.channel}</div>
                    <div className="text-xs text-muted-foreground">
                      {exp.experimentType}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{exp.primaryMetric}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        exp.status === 'RUNNING'
                          ? 'success'
                          : exp.status === 'CANCELLED'
                            ? 'destructive'
                            : 'secondary'
                      }
                    >
                      {exp.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {exp.startDate} → {exp.endDate}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex gap-1.5">
                      <Link href={`/experiments/${exp.id}/results`}>
                        <Button variant="outline" size="sm">
                          Results
                        </Button>
                      </Link>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Duplicate ${exp.name}`}
                        onClick={() => handleDuplicate(exp.id)}
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        {/* Isolated Five Fictional Demo Experiments */}
        {demoData && demoData.experiments.length > 0 && (
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">
                    Illustrative Demo Business Experiments (Isolated)
                  </CardTitle>
                  <CardDescription>
                    Five fictional experiments for the demo businesses — never mixed with
                    workspace data.
                  </CardDescription>
                </div>
                <Badge variant="outline">Fictional Demo</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <Alert variant="info" title={demoData.disclaimer}>
                These results are illustrative examples, not real statistically validated
                customer studies.
              </Alert>

              <div className="grid gap-4 md:grid-cols-2">
                {demoData.experiments.map((d) => (
                  <div key={d.slug} className="rounded-lg border p-4 space-y-2 text-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-semibold">{d.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {d.dashboardJson.businessName} • {d.channel} • {d.experimentType}
                        </div>
                      </div>
                      <Badge variant="secondary">{d.primaryMetric}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{d.hypothesis}</p>
                    <div className="flex flex-wrap justify-between gap-2 border-t pt-2 text-xs">
                      <span>
                        Control: <strong>{d.dashboardJson.comparison.controlRateOrValue}</strong>{' '}
                        vs Treatment:{' '}
                        <strong>{d.dashboardJson.comparison.treatmentRateOrValue}</strong>
                      </span>
                      <span>
                        Lift:{' '}
                        <strong>
                          {d.dashboardJson.comparison.relativeLiftPct ?? 'N/A'}%
                        </strong>{' '}
                        (p={d.dashboardJson.comparison.pValue ?? 'N/A'})
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
