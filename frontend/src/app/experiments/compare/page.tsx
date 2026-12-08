'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowLeft, GitCompare } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { PageLoading } from '@/components/ui/spinner';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useWorkspace } from '@/features/workspaces/workspace-context';
import { api } from '@/lib/api-client';
import { formatMoney } from '@/lib/utils';
import type { Experiment, VariantPairwiseComparison } from '@/types/api';

interface ComparedExperimentRow {
  experiment: Experiment;
  totalSpend: string;
  totalRevenue: string;
  totalVisitors: number;
  primaryComparison: VariantPairwiseComparison | null;
  isObservationalComparison: boolean;
}

export default function CompareExperimentsPage() {
  const { activeWorkspace } = useWorkspace();
  const [allExperiments, setAllExperiments] = React.useState<Experiment[]>([]);
  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);
  const [compared, setCompared] = React.useState<ComparedExperimentRow[]>([]);
  const [warning, setWarning] = React.useState<string | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);

  React.useEffect(() => {
    if (!activeWorkspace) return;
    api.experiments.list(activeWorkspace.id).then((res) => {
      setAllExperiments(res.experiments);
      setSelectedIds(res.experiments.slice(0, 3).map((e) => e.id));
    });
  }, [activeWorkspace]);

  React.useEffect(() => {
    if (!activeWorkspace || selectedIds.length === 0) {
      setCompared([]);
      return;
    }
    setIsLoading(true);
    api.experiments
      .compare(activeWorkspace.id, selectedIds)
      .then((res) => {
        setCompared(res.experiments);
        setWarning(res.compatibilityWarning);
      })
      .finally(() => setIsLoading(false));
  }, [activeWorkspace, selectedIds]);

  return (
    <AppShell>
      <div className="space-y-6">
        <Link
          href="/experiments"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Experiment Lab
        </Link>

        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Experiment Comparison
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Compare lift, uncertainty, sample size, and revenue across workspace
            experiments.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Select Experiments</CardTitle>
            <CardDescription>
              Incompatible primary metrics or methodologies are flagged automatically.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {allExperiments.map((e) => {
              const selected = selectedIds.includes(e.id);
              return (
                <button
                  key={e.id}
                  type="button"
                  onClick={() =>
                    setSelectedIds((prev) =>
                      selected ? prev.filter((id) => id !== e.id) : [...prev, e.id],
                    )
                  }
                  className={
                    selected
                      ? 'rounded-full border border-primary bg-primary/10 px-3 py-1 text-xs font-medium text-primary'
                      : 'rounded-full border border-input bg-background px-3 py-1 text-xs font-medium text-muted-foreground hover:bg-accent'
                  }
                >
                  {selected ? '✓ ' : '+ '}
                  {e.name}
                </button>
              );
            })}
          </CardContent>
        </Card>

        {warning && (
          <Alert variant="info" title="Methodology Compatibility Notice">
            {warning}
          </Alert>
        )}

        {isLoading ? (
          <PageLoading label="Comparing experiments..." />
        ) : compared.length === 0 ? (
          <EmptyState
            icon={GitCompare}
            title="Select experiments to compare"
            description="Choose experiments above to inspect their relative lift, p-values, and revenue."
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Experiment</TableHead>
                <TableHead>Primary Metric</TableHead>
                <TableHead>Visitors</TableHead>
                <TableHead>Abs. / Rel. Lift</TableHead>
                <TableHead>P-Value / Status</TableHead>
                <TableHead>Spend</TableHead>
                <TableHead>Revenue</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {compared.map((row) => {
                const currency = row.experiment.business?.currency || 'INR';
                return (
                  <TableRow key={row.experiment.id}>
                    <TableCell>
                      <Link
                        href={`/experiments/${row.experiment.id}/results`}
                        className="font-medium hover:underline"
                      >
                        {row.experiment.name}
                      </Link>
                      <div className="text-xs text-muted-foreground">
                        {row.experiment.business?.name} • {row.experiment.channel}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{row.experiment.primaryMetric}</Badge>
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {row.totalVisitors.toLocaleString()}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {row.primaryComparison
                        ? `${row.primaryComparison.absoluteDifference ?? 'N/A'} (${row.primaryComparison.relativeLiftPct ?? 'N/A'}%)`
                        : 'N/A'}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {row.primaryComparison?.pValue ?? 'N/A'}
                      <div className="text-xs text-muted-foreground">
                        {row.primaryComparison?.status.replace(/_/g, ' ') ?? 'N/A'}
                      </div>
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {formatMoney(row.totalSpend, currency)}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {formatMoney(row.totalRevenue, currency)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>
    </AppShell>
  );
}
