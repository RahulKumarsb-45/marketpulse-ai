'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { HorizontalBarChart } from '@/components/ui/bar-chart';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { FormField } from '@/components/ui/form-field';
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
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/toast';
import { api, ApiClientError } from '@/lib/api-client';
import { formatDate, formatMoney } from '@/lib/utils';
import type {
  Experiment,
  ExperimentDecisionItem,
  ExperimentDecisionType,
  VariantMetricsSummary,
  VariantPairwiseComparison,
} from '@/types/api';

export default function ExperimentResultsPage() {
  const params = useParams<{ experimentId: string }>();
  const experimentId = params.experimentId;
  const { showToast } = useToast();

  const [experiment, setExperiment] = React.useState<Experiment | null>(null);
  const [variantSummaries, setVariantSummaries] = React.useState<VariantMetricsSummary[]>(
    [],
  );
  const [comparisons, setComparisons] = React.useState<VariantPairwiseComparison[]>([]);
  const [observationalWarning, setObservationalWarning] = React.useState<string | null>(
    null,
  );
  const [decisions, setDecisions] = React.useState<ExperimentDecisionItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [decisionType, setDecisionType] =
    React.useState<ExperimentDecisionType>('CONTINUE_TESTING');
  const [explanation, setExplanation] = React.useState('');
  const [businessConsiderations, setBusinessConsiderations] = React.useState('');
  const [decisionError, setDecisionError] = React.useState<string | null>(null);
  const [isSavingDecision, setIsSavingDecision] = React.useState(false);

  const loadData = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await api.experiments.get(experimentId);
      setExperiment(res.experiment);
      setVariantSummaries(res.variantSummaries);
      setComparisons(res.comparisons);
      setObservationalWarning(res.observationalWarning);
      setDecisions(res.decisions);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Failed to load results',
      );
    } finally {
      setIsLoading(false);
    }
  }, [experimentId]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleRecordDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    setDecisionError(null);
    setIsSavingDecision(true);
    try {
      await api.experiments.recordDecision(experimentId, {
        decision: decisionType,
        explanation,
        businessConsiderations: businessConsiderations || null,
      });
      setExplanation('');
      setBusinessConsiderations('');
      showToast('Experiment decision recorded');
      await loadData();
    } catch (err) {
      setDecisionError(
        err instanceof ApiClientError
          ? err.details?.[0]?.message || err.message
          : 'Failed to save decision',
      );
    } finally {
      setIsSavingDecision(false);
    }
  };

  const currency = experiment?.business?.currency || 'INR';

  return (
    <AppShell>
      <div className="space-y-6">
        <Link
          href={`/experiments/${experimentId}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Experiment Setup
        </Link>

        {isLoading ? (
          <PageLoading label="Computing statistical results..." />
        ) : error || !experiment ? (
          <ErrorState message={error || 'Experiment not found'} onRetry={loadData} />
        ) : (
          <>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-semibold tracking-tight">
                  {experiment.name} — Results
                </h1>
                <Badge>{experiment.status}</Badge>
                <Badge variant="outline">{experiment.primaryMetric}</Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                {experiment.business?.name} • {experiment.product?.name} • Confidence
                Level: {experiment.confidenceLevel}% (α ={' '}
                {((100 - experiment.confidenceLevel) / 100).toFixed(2)})
              </p>
            </div>

            {observationalWarning && (
              <Alert variant="info" title="Observational Comparison Warning">
                {observationalWarning}
              </Alert>
            )}

            {/* Variant Performance Table */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Variant Performance</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Variant</TableHead>
                      <TableHead>Impr.</TableHead>
                      <TableHead>Visitors</TableHead>
                      <TableHead>Clicks (CTR)</TableHead>
                      <TableHead>Leads</TableHead>
                      <TableHead>Customers</TableHead>
                      <TableHead>Conversions (Rate)</TableHead>
                      <TableHead>Revenue</TableHead>
                      <TableHead>Spend (ROAS)</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {variantSummaries.map((v) => (
                      <TableRow key={v.variantId}>
                        <TableCell>
                          <div className="font-medium">{v.variantName}</div>
                          <Badge variant={v.isControl ? 'default' : 'secondary'}>
                            {v.isControl ? 'Control' : 'Treatment'}
                          </Badge>
                        </TableCell>
                        <TableCell className="tabular-nums">
                          {v.impressions.toLocaleString()}
                        </TableCell>
                        <TableCell className="tabular-nums">
                          {v.visitors.toLocaleString()}
                        </TableCell>
                        <TableCell className="tabular-nums">
                          {v.clicks} ({v.ctrPct ? `${v.ctrPct}%` : 'N/A'})
                        </TableCell>
                        <TableCell className="tabular-nums">{v.leads}</TableCell>
                        <TableCell className="tabular-nums">{v.customers}</TableCell>
                        <TableCell className="tabular-nums">
                          {v.conversions} (
                          {v.conversionRatePct ? `${v.conversionRatePct}%` : 'N/A'})
                        </TableCell>
                        <TableCell className="tabular-nums">
                          {formatMoney(v.revenue, currency)}
                        </TableCell>
                        <TableCell className="tabular-nums">
                          {formatMoney(v.spend, currency)} (
                          {v.roas ? `${Number(v.roas).toFixed(2)}x` : 'N/A'})
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            {/* Statistical Analysis */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Statistical Analysis & Uncertainty
                </CardTitle>
                <CardDescription>
                  Statistical significance evaluates whether an observed difference is
                  unlikely under the null hypothesis, not whether the change is
                  operationally or financially worthwhile.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {comparisons.length === 0 ? (
                  <EmptyState
                    title="No variant comparisons available"
                    description="Ensure at least two variants exist and log observations."
                  />
                ) : (
                  comparisons.map((c) => (
                    <div
                      key={c.treatmentVariantId}
                      className="rounded-lg border p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-semibold">
                          {c.treatmentVariantName} vs {c.controlVariantName}
                        </div>
                        <Badge
                          variant={
                            c.status === 'STATISTICALLY_SIGNIFICANT'
                              ? 'success'
                              : c.status === 'NOT_SIGNIFICANT'
                                ? 'secondary'
                                : 'outline'
                          }
                        >
                          {c.status.replace(/_/g, ' ')}
                        </Badge>
                      </div>

                      <div className="grid gap-3 text-sm sm:grid-cols-4">
                        <div>
                          <span className="text-xs text-muted-foreground">
                            Sample Sizes (Ctrl / Trt)
                          </span>
                          <div className="font-medium tabular-nums">
                            {c.controlSampleSize.toLocaleString()} /{' '}
                            {c.treatmentSampleSize.toLocaleString()}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            {c.status === 'INSUFFICIENT_DATA'
                              ? 'Insufficient sample size'
                              : 'Sufficient for z-test'}
                          </div>
                        </div>
                        <div>
                          <span className="text-xs text-muted-foreground">
                            Absolute & Relative Lift
                          </span>
                          <div className="font-medium tabular-nums">
                            {c.absoluteDifference ?? 'N/A'} ({c.relativeLiftPct ?? 'N/A'}%)
                          </div>
                        </div>
                        <div>
                          <span className="text-xs text-muted-foreground">
                            {c.confidenceLevel}% Confidence Interval
                          </span>
                          <div className="font-medium tabular-nums">
                            {c.confidenceIntervalLower !== null
                              ? `[${c.confidenceIntervalLower}%, ${c.confidenceIntervalUpper}%]`
                              : 'N/A'}
                          </div>
                        </div>
                        <div>
                          <span className="text-xs text-muted-foreground">
                            Z-Stat & P-Value
                          </span>
                          <div className="font-medium tabular-nums">
                            {c.pValue !== null
                              ? `z=${c.testStatistic}, p=${c.pValue}`
                              : 'N/A'}
                          </div>
                        </div>
                      </div>

                      {(() => {
                        const ctrlSum = variantSummaries.find(
                          (v) => v.variantId === c.controlVariantId,
                        );
                        const trtSum = variantSummaries.find(
                          (v) => v.variantId === c.treatmentVariantId,
                        );
                        if (!ctrlSum || !trtSum) return null;
                        const revDelta = Number(trtSum.revenue) - Number(ctrlSum.revenue);
                        const spendDelta = Number(trtSum.spend) - Number(ctrlSum.spend);
                        return (
                          <div className="rounded-md bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                            <strong className="text-foreground">Practical Business Impact:</strong>{' '}
                            Revenue delta{' '}
                            <span className="font-medium text-foreground">
                              {revDelta >= 0 ? '+' : ''}
                              {formatMoney(revDelta.toFixed(2), currency)}
                            </span>{' '}
                            · Spend delta{' '}
                            <span className="font-medium text-foreground">
                              {spendDelta >= 0 ? '+' : ''}
                              {formatMoney(spendDelta.toFixed(2), currency)}
                            </span>
                            {c.status === 'INSUFFICIENT_DATA'
                              ? ' — Do not declare a winner yet; sample size is insufficient.'
                              : ''}
                          </div>
                        );
                      })()}

                      <p className="text-xs text-muted-foreground">{c.explanation}</p>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            {/* Visualizations */}
            <div className="grid gap-4 md:grid-cols-2">
              <HorizontalBarChart
                title="Variant Primary Metric Comparison"
                items={variantSummaries.map((v) => ({
                  label: v.variantName,
                  value: v.primaryMetricValue ? Number(v.primaryMetricValue) : 0,
                  displayValue: v.primaryMetricValue ?? 'N/A',
                }))}
                barClassName="bg-primary"
              />
              <HorizontalBarChart
                title="Variant Revenue Comparison"
                items={variantSummaries.map((v) => ({
                  label: v.variantName,
                  value: Number(v.revenue),
                  displayValue: formatMoney(v.revenue, currency),
                }))}
                barClassName="bg-emerald-600"
              />
            </div>

            {/* Decision Management */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Experiment Decision Management
                </CardTitle>
                <CardDescription>
                  Record an evidence-based decision. Decisions never automatically alter
                  live campaign budgets.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <form onSubmit={handleRecordDecision} className="space-y-3">
                  {decisionError && <Alert variant="error">{decisionError}</Alert>}
                  <FormField id="dec-type" label="Decision" required>
                    <Select
                      id="dec-type"
                      value={decisionType}
                      onChange={(e) =>
                        setDecisionType(e.target.value as ExperimentDecisionType)
                      }
                    >
                      <option value="ADOPT_TREATMENT">Adopt Treatment</option>
                      <option value="KEEP_CONTROL">Keep Control</option>
                      <option value="CONTINUE_TESTING">Continue Testing</option>
                      <option value="INCONCLUSIVE">Inconclusive</option>
                      <option value="REJECT_BOTH">Reject Both Variants</option>
                    </Select>
                  </FormField>

                  <FormField
                    id="dec-expl"
                    label="Decision Explanation"
                    required
                  >
                    <Textarea
                      id="dec-expl"
                      placeholder="Explain statistical evidence, effect size, and limitations..."
                      value={explanation}
                      onChange={(e) => setExplanation(e.target.value)}
                    />
                  </FormField>

                  <FormField
                    id="dec-biz"
                    label="Business & Operational Considerations (Optional)"
                  >
                    <Textarea
                      id="dec-biz"
                      placeholder="Budget impact, contribution margin, operational feasibility..."
                      value={businessConsiderations}
                      onChange={(e) => setBusinessConsiderations(e.target.value)}
                    />
                  </FormField>

                  <div className="flex justify-end">
                    <Button type="submit" isLoading={isSavingDecision}>
                      Record Decision
                    </Button>
                  </div>
                </form>

                {decisions.length > 0 && (
                  <div className="space-y-2 border-t pt-4">
                    <h4 className="text-sm font-semibold">Decision History</h4>
                    {decisions.map((d) => (
                      <div key={d.id} className="rounded-md border p-3 text-sm space-y-1">
                        <div className="flex items-center justify-between">
                          <Badge>{d.decision}</Badge>
                          <span className="text-xs text-muted-foreground">
                            {d.actor?.name || 'User'} • {formatDate(d.decidedAt)}
                          </span>
                        </div>
                        <p>{d.explanation}</p>
                        {d.businessConsiderations && (
                          <p className="text-xs text-muted-foreground">
                            Business Notes: {d.businessConsiderations}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </AppShell>
  );
}
