'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, BarChart3, Calculator, Pencil, Plus, Trash2 } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ErrorState } from '@/components/ui/error-state';
import { FormField } from '@/components/ui/form-field';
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
import { useToast } from '@/components/ui/toast';
import { api, ApiClientError } from '@/lib/api-client';
import { CAMPAIGN_CHANNELS } from '@/lib/constants';
import { formatDate, formatMoney } from '@/lib/utils';
import type {
  Experiment,
  ExperimentObservation,
  ExperimentStatus,
  ExperimentVariant,
  SampleSizeCalculationResult,
} from '@/types/api';

export default function ExperimentDetailPage() {
  const params = useParams<{ experimentId: string }>();
  const experimentId = params.experimentId;
  const { showToast } = useToast();

  const [experiment, setExperiment] = React.useState<Experiment | null>(null);
  const [allowedStatuses, setAllowedStatuses] = React.useState<ExperimentStatus[]>([]);
  const [variants, setVariants] = React.useState<ExperimentVariant[]>([]);
  const [observations, setObservations] = React.useState<ExperimentObservation[]>([]);
  const [activities, setActivities] = React.useState<
    Array<{ id: string; eventType: string; summary: string; createdAt: string; actor?: { name: string } | null }>
  >([]);
  const [observationalWarning, setObservationalWarning] = React.useState<string | null>(
    null,
  );
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  // Add Variant
  const [varName, setVarName] = React.useState('');
  const [varChannel, setVarChannel] = React.useState<string>(CAMPAIGN_CHANNELS[0]);
  const [varBudget, setVarBudget] = React.useState('0');
  const [isAddingVar, setIsAddingVar] = React.useState(false);

  // Add Observation
  const [obsVariantId, setObsVariantId] = React.useState('');
  const [obsDate, setObsDate] = React.useState(new Date().toISOString().slice(0, 10));
  const [obsImpr, setObsImpr] = React.useState('1000');
  const [obsClicks, setObsClicks] = React.useState('50');
  const [obsVisitors, setObsVisitors] = React.useState('500');
  const [obsLeads, setObsLeads] = React.useState('25');
  const [obsCustomers, setObsCustomers] = React.useState('5');
  const [obsConversions, setObsConversions] = React.useState('25');
  const [obsRevenue, setObsRevenue] = React.useState('5000');
  const [obsSpend, setObsSpend] = React.useState('1000');
  const [obsError, setObsError] = React.useState<string | null>(null);
  const [isAddingObs, setIsAddingObs] = React.useState(false);

  // Sample Size Calculator
  const [baselineRate, setBaselineRate] = React.useState('5');
  const [mdePct, setMdePct] = React.useState('20');
  const [powerPct, setPowerPct] = React.useState('80');
  const [dailyTraffic, setDailyTraffic] = React.useState('500');
  const [sampleResult, setSampleResult] =
    React.useState<SampleSizeCalculationResult | null>(null);

  const loadData = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await api.experiments.get(experimentId);
      setExperiment(res.experiment);
      setAllowedStatuses(res.allowedNextStatuses);
      setVariants(res.variants);
      setObservations(res.observations);
      setActivities(res.activities);
      setObservationalWarning(res.observationalWarning);
      setVarChannel(res.experiment.channel);
      if (!obsVariantId && res.variants[0]) {
        setObsVariantId(res.variants[0].id);
      }
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Failed to load experiment',
      );
    } finally {
      setIsLoading(false);
    }
  }, [experimentId, obsVariantId]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleStatusChange = async (status: ExperimentStatus) => {
    try {
      await api.experiments.transitionStatus(experimentId, status);
      showToast(`Experiment status updated to ${status}`);
      await loadData();
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Status update failed',
        'error',
      );
    }
  };

  const handleAddVariant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!varName.trim()) return;
    setIsAddingVar(true);
    try {
      await api.experiments.addVariant(experimentId, {
        name: varName.trim(),
        isControl: false,
        channel: varChannel,
        budgetAllocation: varBudget,
      });
      setVarName('');
      showToast('Variant added');
      await loadData();
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Failed to add variant',
        'error',
      );
    } finally {
      setIsAddingVar(false);
    }
  };

  const handleRemoveVariant = async (variantId: string) => {
    try {
      await api.experiments.removeVariant(experimentId, variantId);
      showToast('Variant removed');
      await loadData();
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Cannot remove variant',
        'error',
      );
    }
  };

  const handleAddObservation = async (e: React.FormEvent) => {
    e.preventDefault();
    setObsError(null);
    setIsAddingObs(true);
    try {
      await api.experiments.addObservation(experimentId, {
        variantId: obsVariantId,
        reportDate: obsDate,
        source: 'MANUAL',
        impressions: Number(obsImpr),
        reach: Number(obsImpr),
        clicks: Number(obsClicks),
        visitors: Number(obsVisitors),
        leads: Number(obsLeads),
        qualifiedLeads: Number(obsLeads),
        customers: Number(obsCustomers),
        conversions: Number(obsConversions),
        revenue: obsRevenue,
        spend: obsSpend,
      });
      showToast('Observation recorded');
      await loadData();
    } catch (err) {
      setObsError(
        err instanceof ApiClientError ? err.message : 'Failed to record observation',
      );
    } finally {
      setIsAddingObs(false);
    }
  };

  const handleCalculateSampleSize = async () => {
    try {
      const res = await api.experiments.sampleSize(experimentId, {
        baselineRatePct: baselineRate,
        minimumDetectableEffectPct: mdePct,
        powerPct,
        dailyTrafficRate: dailyTraffic,
      });
      setSampleResult(res.sampleSize);
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Calculation failed',
        'error',
      );
    }
  };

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

        {isLoading ? (
          <PageLoading label="Loading experiment..." />
        ) : error || !experiment ? (
          <ErrorState message={error || 'Experiment not found'} onRetry={loadData} />
        ) : (
          <>
            <Card>
              <CardHeader>
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle className="text-2xl">{experiment.name}</CardTitle>
                      <Badge>{experiment.status}</Badge>
                      <Badge variant="outline">{experiment.primaryMetric}</Badge>
                    </div>
                    <CardDescription className="mt-1">
                      {experiment.business?.name} • {experiment.product?.name} •{' '}
                      {experiment.channel} • {experiment.experimentType}
                    </CardDescription>
                    <p className="mt-2 text-sm text-foreground">
                      <strong>Hypothesis:</strong> {experiment.hypothesis}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Link href={`/experiments/${experiment.id}/results`}>
                      <Button size="sm">
                        <BarChart3 className="h-4 w-4" />
                        View Results & Decisions
                      </Button>
                    </Link>
                    <Link href={`/experiments/${experiment.id}/edit`}>
                      <Button variant="outline" size="sm">
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                    </Link>
                  </div>
                </div>
              </CardHeader>
              {allowedStatuses.length > 0 && (
                <CardContent className="border-t pt-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      Lifecycle:
                    </span>
                    {allowedStatuses.map((s) => (
                      <Button
                        key={s}
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleStatusChange(s)}
                      >
                        Mark {s}
                      </Button>
                    ))}
                  </div>
                </CardContent>
              )}
            </Card>

            {observationalWarning && (
              <Alert variant="info" title="Observational Comparison Notice">
                {observationalWarning}
              </Alert>
            )}

            {/* Variants */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Experiment Variants</CardTitle>
                <CardDescription>
                  Variants can only be removed while the experiment is Draft or Scheduled.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Variant</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Channel</TableHead>
                      <TableHead>Budget</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {variants.map((v) => (
                      <TableRow key={v.id}>
                        <TableCell className="font-medium">{v.name}</TableCell>
                        <TableCell>
                          <Badge variant={v.isControl ? 'default' : 'secondary'}>
                            {v.isControl ? 'Control' : 'Treatment'}
                          </Badge>
                        </TableCell>
                        <TableCell>{v.channel}</TableCell>
                        <TableCell className="tabular-nums">
                          {formatMoney(
                            v.budgetAllocation,
                            experiment.business?.currency || 'INR',
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          {(experiment.status === 'DRAFT' ||
                            experiment.status === 'SCHEDULED') &&
                            variants.length > 2 && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-destructive"
                                onClick={() => handleRemoveVariant(v.id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>

                <form
                  onSubmit={handleAddVariant}
                  className="grid gap-3 border-t pt-4 sm:grid-cols-4"
                >
                  <Input
                    placeholder="New Variant Name (e.g., Variant C)"
                    value={varName}
                    onChange={(e) => setVarName(e.target.value)}
                  />
                  <Select
                    aria-label="Variant channel"
                    value={varChannel}
                    onChange={(e) => setVarChannel(e.target.value)}
                  >
                    {CAMPAIGN_CHANNELS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </Select>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="Budget"
                    value={varBudget}
                    onChange={(e) => setVarBudget(e.target.value)}
                  />
                  <Button type="submit" variant="outline" isLoading={isAddingVar}>
                    <Plus className="h-4 w-4" />
                    Add Variant
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Sample Size Calculator */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Calculator className="h-4 w-4 text-primary" />
                  <CardTitle className="text-base">Sample Size Calculator</CardTitle>
                </div>
                <CardDescription>
                  Estimate required sample size per variant from your baseline assumptions
                  (default power: 80%).
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-5">
                  <FormField id="ss-base" label="Baseline Rate (%)">
                    <Input
                      id="ss-base"
                      type="number"
                      min="0.1"
                      max="99"
                      step="0.1"
                      value={baselineRate}
                      onChange={(e) => setBaselineRate(e.target.value)}
                    />
                  </FormField>
                  <FormField id="ss-mde" label="Rel. MDE (%)">
                    <Input
                      id="ss-mde"
                      type="number"
                      min="1"
                      step="1"
                      value={mdePct}
                      onChange={(e) => setMdePct(e.target.value)}
                    />
                  </FormField>
                  <FormField id="ss-pow" label="Power (%)">
                    <Input
                      id="ss-pow"
                      type="number"
                      min="70"
                      max="95"
                      value={powerPct}
                      onChange={(e) => setPowerPct(e.target.value)}
                    />
                  </FormField>
                  <FormField id="ss-traffic" label="Daily Visitors">
                    <Input
                      id="ss-traffic"
                      type="number"
                      min="0"
                      value={dailyTraffic}
                      onChange={(e) => setDailyTraffic(e.target.value)}
                    />
                  </FormField>
                  <div className="flex items-end">
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full"
                      onClick={handleCalculateSampleSize}
                    >
                      Calculate Sample Size
                    </Button>
                  </div>
                </div>

                {sampleResult && (
                  <div className="rounded-md border bg-muted/40 p-4 text-sm space-y-2">
                    <div className="grid gap-3 sm:grid-cols-4">
                      <div>
                        <span className="text-xs text-muted-foreground">
                          Required / Variant
                        </span>
                        <div className="font-semibold tabular-nums">
                          {sampleResult.requiredPerVariant.toLocaleString()}
                        </div>
                      </div>
                      <div>
                        <span className="text-xs text-muted-foreground">
                          Total Required
                        </span>
                        <div className="font-semibold tabular-nums">
                          {sampleResult.totalRequired.toLocaleString()}
                        </div>
                      </div>
                      <div>
                        <span className="text-xs text-muted-foreground">
                          Remaining Sample
                        </span>
                        <div className="font-semibold tabular-nums">
                          {sampleResult.remainingSampleSize.toLocaleString()}
                        </div>
                      </div>
                      <div>
                        <span className="text-xs text-muted-foreground">
                          Est. Days Remaining
                        </span>
                        <div className="font-semibold tabular-nums">
                          {sampleResult.estimatedDaysRemaining ?? 'N/A'}
                        </div>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {sampleResult.assumptionsNote}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Log Variant Observation */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Record Daily Variant Observation
                </CardTitle>
                <CardDescription>
                  Duplicate observations for the same variant, date, and source are
                  prevented.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAddObservation} className="space-y-4">
                  {obsError && <Alert variant="error">{obsError}</Alert>}
                  <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
                    <FormField id="obs-var" label="Variant" required>
                      <Select
                        id="obs-var"
                        value={obsVariantId}
                        onChange={(e) => setObsVariantId(e.target.value)}
                      >
                        {variants.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.name}
                          </option>
                        ))}
                      </Select>
                    </FormField>
                    <FormField id="obs-date" label="Date" required>
                      <Input
                        id="obs-date"
                        type="date"
                        value={obsDate}
                        onChange={(e) => setObsDate(e.target.value)}
                      />
                    </FormField>
                    <FormField id="obs-impr" label="Impressions">
                      <Input
                        id="obs-impr"
                        type="number"
                        min="0"
                        value={obsImpr}
                        onChange={(e) => setObsImpr(e.target.value)}
                      />
                    </FormField>
                    <FormField id="obs-clicks" label="Clicks">
                      <Input
                        id="obs-clicks"
                        type="number"
                        min="0"
                        value={obsClicks}
                        onChange={(e) => setObsClicks(e.target.value)}
                      />
                    </FormField>
                    <FormField id="obs-visitors" label="Visitors">
                      <Input
                        id="obs-visitors"
                        type="number"
                        min="0"
                        value={obsVisitors}
                        onChange={(e) => setObsVisitors(e.target.value)}
                      />
                    </FormField>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
                    <FormField id="obs-leads" label="Leads">
                      <Input
                        id="obs-leads"
                        type="number"
                        min="0"
                        value={obsLeads}
                        onChange={(e) => setObsLeads(e.target.value)}
                      />
                    </FormField>
                    <FormField id="obs-cust" label="Customers">
                      <Input
                        id="obs-cust"
                        type="number"
                        min="0"
                        value={obsCustomers}
                        onChange={(e) => setObsCustomers(e.target.value)}
                      />
                    </FormField>
                    <FormField id="obs-conv" label="Conversions">
                      <Input
                        id="obs-conv"
                        type="number"
                        min="0"
                        value={obsConversions}
                        onChange={(e) => setObsConversions(e.target.value)}
                      />
                    </FormField>
                    <FormField id="obs-rev" label="Revenue">
                      <Input
                        id="obs-rev"
                        type="number"
                        min="0"
                        step="0.01"
                        value={obsRevenue}
                        onChange={(e) => setObsRevenue(e.target.value)}
                      />
                    </FormField>
                    <FormField id="obs-spend" label="Spend">
                      <Input
                        id="obs-spend"
                        type="number"
                        min="0"
                        step="0.01"
                        value={obsSpend}
                        onChange={(e) => setObsSpend(e.target.value)}
                      />
                    </FormField>
                  </div>

                  <div className="flex justify-end">
                    <Button type="submit" isLoading={isAddingObs}>
                      <Plus className="h-4 w-4" />
                      Save Observation
                    </Button>
                  </div>
                </form>

                {observations.length > 0 && (
                  <div className="mt-6">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Date</TableHead>
                          <TableHead>Variant</TableHead>
                          <TableHead>Visitors</TableHead>
                          <TableHead>Clicks</TableHead>
                          <TableHead>Conversions</TableHead>
                          <TableHead>Revenue</TableHead>
                          <TableHead>Spend</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {observations.map((o) => {
                          const vName =
                            variants.find((v) => v.id === o.variantId)?.name ?? '';
                          return (
                            <TableRow key={o.id}>
                              <TableCell>{o.reportDate}</TableCell>
                              <TableCell>{vName}</TableCell>
                              <TableCell>{o.visitors}</TableCell>
                              <TableCell>{o.clicks}</TableCell>
                              <TableCell>{o.conversions}</TableCell>
                              <TableCell>{o.revenue}</TableCell>
                              <TableCell>{o.spend}</TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Activity History */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Experiment Activity History</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {activities.map((a) => (
                  <div key={a.id} className="flex justify-between border-b pb-2 last:border-b-0">
                    <span>
                      <Badge variant="outline" className="mr-2 text-[10px]">
                        {a.eventType}
                      </Badge>
                      {a.summary}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {formatDate(a.createdAt)}
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </AppShell>
  );
}
