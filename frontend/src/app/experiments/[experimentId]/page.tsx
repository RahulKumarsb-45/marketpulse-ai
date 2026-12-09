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
import { Dialog } from '@/components/ui/dialog';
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

interface ObservationFormInput {
  impressions: string;
  clicks: string;
  visitors: string;
  leads: string;
  customers: string;
  conversions: string;
  revenue: string;
  spend: string;
}

interface ObservationValidationResult {
  isValid: boolean;
  error: string | null;
  ctr: string;
  convRate: string;
}

function validateAndPreviewObservation(
  input: ObservationFormInput,
): ObservationValidationResult {
  const parseCount = (raw: string) => {
    const trimmed = raw.trim();
    if (trimmed === '') return 0;
    return Number(trimmed);
  };

  const impressions = parseCount(input.impressions);
  const clicks = parseCount(input.clicks);
  const visitors = parseCount(input.visitors);
  const leads = parseCount(input.leads);
  const customers = parseCount(input.customers);
  const conversions = parseCount(input.conversions);
  const revenue = parseCount(input.revenue);
  const spend = parseCount(input.spend);

  const countFields = [impressions, clicks, visitors, leads, customers, conversions];
  if (countFields.some((v) => !Number.isFinite(v) || v < 0)) {
    return {
      isValid: false,
      error: 'Observation metrics cannot be negative.',
      ctr: 'Invalid',
      convRate: 'Invalid',
    };
  }
  if (countFields.some((v) => !Number.isInteger(v))) {
    return {
      isValid: false,
      error: 'Count metrics must be whole numbers.',
      ctr: 'Invalid',
      convRate: 'Invalid',
    };
  }
  if (!Number.isFinite(revenue) || revenue < 0 || !Number.isFinite(spend) || spend < 0) {
    return {
      isValid: false,
      error: 'Revenue and spend must be non-negative numbers.',
      ctr: 'Invalid',
      convRate: 'Invalid',
    };
  }

  const eligiblePopulation =
    visitors > 0 ? visitors : clicks > 0 ? clicks : impressions;

  const clicksInvalid = clicks > impressions;
  const conversionsInvalid = conversions > eligiblePopulation;

  const ctr = clicksInvalid
    ? 'Invalid'
    : impressions > 0
      ? `${((clicks / impressions) * 100).toFixed(2)}%`
      : 'N/A';

  const convRate = conversionsInvalid
    ? 'Invalid'
    : visitors > 0
      ? `${((conversions / visitors) * 100).toFixed(2)}%`
      : 'N/A';

  if (clicksInvalid) {
    return {
      isValid: false,
      error: 'Clicks cannot exceed impressions.',
      ctr,
      convRate,
    };
  }

  if (conversionsInvalid) {
    return {
      isValid: false,
      error: `Conversions (${conversions}) cannot exceed eligible population (${eligiblePopulation}).`,
      ctr,
      convRate,
    };
  }

  return {
    isValid: true,
    error: null,
    ctr,
    convRate,
  };
}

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
  const [varDesc, setVarDesc] = React.useState('');
  const [varChannel, setVarChannel] = React.useState<string>(CAMPAIGN_CHANNELS[0]);
  const [varBudget, setVarBudget] = React.useState('0');
  const [isAddingVar, setIsAddingVar] = React.useState(false);

  // Edit Variant
  const [editingVariant, setEditingVariant] = React.useState<ExperimentVariant | null>(null);
  const [editVarName, setEditVarName] = React.useState('');
  const [editVarDesc, setEditVarDesc] = React.useState('');
  const [editVarChannel, setEditVarChannel] = React.useState<string>(CAMPAIGN_CHANNELS[0]);
  const [editVarBudget, setEditVarBudget] = React.useState('0');
  const [editVarError, setEditVarError] = React.useState<string | null>(null);
  const [isSavingVar, setIsSavingVar] = React.useState(false);

  // Confirmation Dialogs
  const [confirmRemoveVar, setConfirmRemoveVar] = React.useState<ExperimentVariant | null>(null);
  const [confirmStatus, setConfirmStatus] = React.useState<ExperimentStatus | null>(null);

  // Edit / Delete Observation
  const [editingObs, setEditingObs] = React.useState<ExperimentObservation | null>(null);
  const [editObsVariantId, setEditObsVariantId] = React.useState('');
  const [editObsDate, setEditObsDate] = React.useState('');
  const [editObsImpr, setEditObsImpr] = React.useState('0');
  const [editObsClicks, setEditObsClicks] = React.useState('0');
  const [editObsVisitors, setEditObsVisitors] = React.useState('0');
  const [editObsLeads, setEditObsLeads] = React.useState('0');
  const [editObsCustomers, setEditObsCustomers] = React.useState('0');
  const [editObsConversions, setEditObsConversions] = React.useState('0');
  const [editObsRevenue, setEditObsRevenue] = React.useState('0');
  const [editObsSpend, setEditObsSpend] = React.useState('0');
  const [editObsError, setEditObsError] = React.useState<string | null>(null);
  const [isSavingObs, setIsSavingObs] = React.useState(false);
  const [confirmDeleteObs, setConfirmDeleteObs] =
    React.useState<ExperimentObservation | null>(null);
  const [isDeletingObs, setIsDeletingObs] = React.useState(false);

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
  const [ssConfidence, setSsConfidence] = React.useState('95');
  const [powerPct, setPowerPct] = React.useState('80');
  const [dailyTraffic, setDailyTraffic] = React.useState('500');
  const [ssError, setSsError] = React.useState<string | null>(null);
  const [sampleResult, setSampleResult] =
    React.useState<SampleSizeCalculationResult | null>(null);

  const createObsValidation = React.useMemo(
    () =>
      validateAndPreviewObservation({
        impressions: obsImpr,
        clicks: obsClicks,
        visitors: obsVisitors,
        leads: obsLeads,
        customers: obsCustomers,
        conversions: obsConversions,
        revenue: obsRevenue,
        spend: obsSpend,
      }),
    [
      obsImpr,
      obsClicks,
      obsVisitors,
      obsLeads,
      obsCustomers,
      obsConversions,
      obsRevenue,
      obsSpend,
    ],
  );

  const editObsValidation = React.useMemo(
    () =>
      validateAndPreviewObservation({
        impressions: editObsImpr,
        clicks: editObsClicks,
        visitors: editObsVisitors,
        leads: editObsLeads,
        customers: editObsCustomers,
        conversions: editObsConversions,
        revenue: editObsRevenue,
        spend: editObsSpend,
      }),
    [
      editObsImpr,
      editObsClicks,
      editObsVisitors,
      editObsLeads,
      editObsCustomers,
      editObsConversions,
      editObsRevenue,
      editObsSpend,
    ],
  );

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
      setSsConfidence(String(res.experiment.confidenceLevel));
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
      setConfirmStatus(null);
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
        description: varDesc.trim() || null,
        creativeDescription: varDesc.trim() || null,
        channel: varChannel,
        budgetAllocation: varBudget,
      });
      setVarName('');
      setVarDesc('');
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

  const openEditVariant = (v: ExperimentVariant) => {
    setEditingVariant(v);
    setEditVarName(v.name);
    setEditVarDesc(v.creativeDescription || v.description || '');
    setEditVarChannel(v.channel);
    setEditVarBudget(v.budgetAllocation);
    setEditVarError(null);
  };

  const handleSaveVariantEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVariant) return;
    setEditVarError(null);
    if (!editVarName.trim()) {
      setEditVarError('Variant name is required.');
      return;
    }
    setIsSavingVar(true);
    try {
      const isLockedAfterStart =
        experiment?.status === 'RUNNING' || experiment?.status === 'PAUSED';
      await api.experiments.updateVariant(experimentId, editingVariant.id, {
        name: editVarName.trim(),
        description: editVarDesc.trim() || null,
        creativeDescription: editVarDesc.trim() || null,
        budgetAllocation: editVarBudget,
        ...(!isLockedAfterStart ? { channel: editVarChannel } : {}),
      });
      setEditingVariant(null);
      showToast('Variant updated');
      await loadData();
    } catch (err) {
      setEditVarError(
        err instanceof ApiClientError ? err.message : 'Failed to update variant',
      );
    } finally {
      setIsSavingVar(false);
    }
  };

  const handleRemoveVariant = async (variantId: string) => {
    try {
      await api.experiments.removeVariant(experimentId, variantId);
      setConfirmRemoveVar(null);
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

    const impr = Number(obsImpr);
    const clicks = Number(obsClicks);
    const visitors = Number(obsVisitors);
    const leads = Number(obsLeads);
    const customers = Number(obsCustomers);
    const conversions = Number(obsConversions);
    const rev = Number(obsRevenue);
    const spend = Number(obsSpend);

    const intFields = [impr, clicks, visitors, leads, customers, conversions];
    if (intFields.some((n) => !Number.isInteger(n) || n < 0)) {
      setObsError('All count fields (impressions, clicks, visitors, leads, customers, conversions) must be non-negative whole numbers.');
      return;
    }
    if (!Number.isFinite(rev) || rev < 0 || !Number.isFinite(spend) || spend < 0) {
      setObsError('Revenue and spend must be non-negative numbers.');
      return;
    }
    if (clicks > impr) {
      setObsError('Clicks cannot exceed impressions.');
      return;
    }
    const eligiblePop = visitors > 0 ? visitors : clicks > 0 ? clicks : impr;
    if (conversions > eligiblePop) {
      setObsError('Conversions cannot exceed the eligible population (visitors, clicks, or impressions).');
      return;
    }

    setIsAddingObs(true);
    try {
      await api.experiments.addObservation(experimentId, {
        variantId: obsVariantId,
        reportDate: obsDate,
        source: 'MANUAL',
        impressions: impr,
        reach: impr,
        clicks,
        visitors,
        leads,
        qualifiedLeads: leads,
        customers,
        conversions,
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

  const openEditObservation = (obs: ExperimentObservation) => {
    setEditingObs(obs);
    setEditObsVariantId(obs.variantId);
    setEditObsDate(obs.reportDate.slice(0, 10));
    setEditObsImpr(String(obs.impressions));
    setEditObsClicks(String(obs.clicks));
    setEditObsVisitors(String(obs.visitors));
    setEditObsLeads(String(obs.leads));
    setEditObsCustomers(String(obs.customers));
    setEditObsConversions(String(obs.conversions));
    setEditObsRevenue(String(obs.revenue));
    setEditObsSpend(String(obs.spend));
    setEditObsError(null);
  };

  const handleSaveObservationEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingObs) return;
    setEditObsError(null);

    const impr = Number(editObsImpr);
    const clicks = Number(editObsClicks);
    const visitors = Number(editObsVisitors);
    const leads = Number(editObsLeads);
    const customers = Number(editObsCustomers);
    const conversions = Number(editObsConversions);
    const rev = Number(editObsRevenue);
    const spend = Number(editObsSpend);

    const intFields = [impr, clicks, visitors, leads, customers, conversions];
    if (intFields.some((n) => !Number.isInteger(n) || n < 0)) {
      setEditObsError(
        'All count fields (impressions, clicks, visitors, leads, customers, conversions) must be non-negative whole numbers.',
      );
      return;
    }
    if (!Number.isFinite(rev) || rev < 0 || !Number.isFinite(spend) || spend < 0) {
      setEditObsError('Revenue and spend must be non-negative numbers.');
      return;
    }
    if (clicks > impr) {
      setEditObsError('Clicks cannot exceed impressions.');
      return;
    }
    const eligiblePop = visitors > 0 ? visitors : clicks > 0 ? clicks : impr;
    if (conversions > eligiblePop) {
      setEditObsError(
        'Conversions cannot exceed the eligible population (visitors, clicks, or impressions).',
      );
      return;
    }

    setIsSavingObs(true);
    try {
      await api.experiments.updateObservation(experimentId, editingObs.id, {
        variantId: editObsVariantId,
        reportDate: editObsDate,
        impressions: impr,
        reach: impr,
        clicks,
        visitors,
        leads,
        qualifiedLeads: leads,
        customers,
        conversions,
        revenue: editObsRevenue,
        spend: editObsSpend,
      });
      setEditingObs(null);
      showToast('Observation updated');
      await loadData();
    } catch (err) {
      setEditObsError(
        err instanceof ApiClientError ? err.message : 'Failed to update observation',
      );
    } finally {
      setIsSavingObs(false);
    }
  };

  const handleDeleteObservation = async (observationId: string) => {
    setIsDeletingObs(true);
    try {
      await api.experiments.deleteObservation(experimentId, observationId);
      setConfirmDeleteObs(null);
      showToast('Observation deleted');
      await loadData();
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Failed to delete observation',
        'error',
      );
    } finally {
      setIsDeletingObs(false);
    }
  };

  const handleCalculateSampleSize = async () => {
    setSsError(null);
    const b = Number(baselineRate);
    const m = Number(mdePct);
    const p = Number(powerPct);
    const d = Number(dailyTraffic);
    if (!Number.isFinite(b) || b <= 0 || b >= 100) {
      setSsError('Baseline rate must be strictly between 0% and 100%.');
      return;
    }
    if (!Number.isFinite(m) || m <= 0) {
      setSsError('Relative MDE must be greater than 0%.');
      return;
    }
    if (b * (1 + m / 100) >= 100) {
      setSsError('Target rate (baseline × (1 + MDE)) must be strictly less than 100%.');
      return;
    }
    if (!Number.isFinite(p) || p < 70 || p > 95) {
      setSsError('Statistical power must be between 70% and 95%.');
      return;
    }
    if (!Number.isFinite(d) || d < 0) {
      setSsError('Daily traffic must be 0 or greater.');
      return;
    }
    try {
      const res = await api.experiments.sampleSize(experimentId, {
        baselineRatePct: baselineRate,
        minimumDetectableEffectPct: mdePct,
        confidenceLevel: ssConfidence,
        powerPct,
        dailyTrafficRate: dailyTraffic,
      });
      setSampleResult(res.sampleSize);
    } catch (err) {
      setSsError(
        err instanceof ApiClientError ? err.message : 'Calculation failed',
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
                        variant={s === 'CANCELLED' || s === 'ARCHIVED' ? 'destructive' : 'outline'}
                        size="sm"
                        onClick={() =>
                          s === 'CANCELLED' || s === 'ARCHIVED'
                            ? setConfirmStatus(s)
                            : void handleStatusChange(s)
                        }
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
                        <TableCell>
                          <div className="font-medium">{v.name}</div>
                          {(v.creativeDescription || v.description) && (
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {v.creativeDescription || v.description}
                            </p>
                          )}
                        </TableCell>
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
                          <div className="inline-flex items-center justify-end gap-1">
                            {experiment.status !== 'COMPLETED' &&
                              experiment.status !== 'CANCELLED' &&
                              experiment.status !== 'ARCHIVED' && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  aria-label={`Edit ${v.name}`}
                                  onClick={() => openEditVariant(v)}
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </Button>
                              )}
                            {(experiment.status === 'DRAFT' ||
                              experiment.status === 'SCHEDULED') &&
                              variants.length > 2 && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  aria-label={`Remove ${v.name}`}
                                  className="text-destructive"
                                  onClick={() => setConfirmRemoveVar(v)}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>

                {experiment.status !== 'COMPLETED' &&
                  experiment.status !== 'CANCELLED' &&
                  experiment.status !== 'ARCHIVED' && (
                    <form
                      onSubmit={handleAddVariant}
                      className="grid gap-3 border-t pt-4 sm:grid-cols-5"
                    >
                      <Input
                        placeholder="New Variant Name (e.g., Variant C)"
                        value={varName}
                        onChange={(e) => setVarName(e.target.value)}
                      />
                      <Input
                        placeholder="Creative / Treatment Difference"
                        value={varDesc}
                        onChange={(e) => setVarDesc(e.target.value)}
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
                  )}
              </CardContent>
            </Card>

            {/* Sample Size Calculator */}
            {(() => {
              const pm = experiment.primaryMetric;
              const isCtr = pm === 'CTR';
              const isClickToLead = pm === 'CLICK_TO_LEAD_RATE';
              const isLeadToCust = pm === 'LEAD_TO_CUSTOMER_RATE';
              const baselineLabel = isCtr
                ? 'Baseline CTR (%)'
                : isClickToLead
                  ? 'Baseline Click-to-Lead Rate (%)'
                  : isLeadToCust
                    ? 'Baseline Lead-to-Customer Rate (%)'
                    : 'Baseline Conversion Rate (%)';
              const dailyLabel = isCtr
                ? 'Daily Impressions'
                : isClickToLead
                  ? 'Daily Clicks'
                  : isLeadToCust
                    ? 'Daily Leads'
                    : 'Daily Visitors';
              const metricFormula = isCtr
                ? 'CTR = (Clicks / Impressions) × 100'
                : 'Conversion Rate = (Conversions / Visitors) × 100';
              const baseNum = Number(baselineRate) || 0;
              const mdeNum = Number(mdePct) || 0;
              const absChangePp = (baseNum * mdeNum) / 100;
              const targetRate = baseNum + absChangePp;

              return (
                <Card>
                  <CardHeader>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Calculator className="h-4 w-4 text-primary" />
                        <CardTitle className="text-base">
                          Context-Aware Sample Size Calculator
                        </CardTitle>
                      </div>
                      <Badge variant="outline">{pm}</Badge>
                    </div>
                    <CardDescription>
                      Formula: {metricFormula}. Estimates required sample size per variant
                      and total across {variants.length} variants.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {ssError && <Alert variant="error">{ssError}</Alert>}
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
                      <FormField id="ss-base" label={baselineLabel}>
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
                      <FormField id="ss-mde" label="Relative MDE (%)">
                        <Input
                          id="ss-mde"
                          type="number"
                          min="0.1"
                          step="1"
                          value={mdePct}
                          onChange={(e) => setMdePct(e.target.value)}
                        />
                      </FormField>
                      <FormField id="ss-conf" label="Confidence Level">
                        <Select
                          id="ss-conf"
                          value={ssConfidence}
                          onChange={(e) => setSsConfidence(e.target.value)}
                        >
                          <option value="90">90% (α = 0.10)</option>
                          <option value="95">95% (α = 0.05)</option>
                          <option value="99">99% (α = 0.01)</option>
                        </Select>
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
                      <FormField id="ss-traffic" label={dailyLabel}>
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

                    <p className="text-xs text-muted-foreground">
                      Relative MDE of +{mdeNum.toFixed(1)}% on a {baseNum.toFixed(2)}%
                      baseline equals an absolute change of +{absChangePp.toFixed(2)}{' '}
                      percentage points (target rate: {targetRate.toFixed(2)}%).
                    </p>

                    {sampleResult && (
                      <div className="space-y-2 rounded-md border bg-muted/40 p-4 text-sm">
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
                              Total Required ({variants.length} variants)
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
              );
            })()}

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
                  {(createObsValidation.error || obsError) && (
                    <Alert variant="error">{createObsValidation.error || obsError}</Alert>
                  )}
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

                  {/* Calculated Metrics Preview before saving */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
                    <span>
                      Calculated Preview (before saving):{' '}
                      <strong className="text-foreground">
                        CTR {createObsValidation.ctr}
                      </strong>{' '}
                      ·{' '}
                      <strong className="text-foreground">
                        Conversion Rate {createObsValidation.convRate}
                      </strong>
                    </span>
                    <span>
                      Clicks ≤ Impressions and Conversions ≤ Eligible Population enforced
                    </span>
                  </div>

                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      isLoading={isAddingObs}
                      disabled={!createObsValidation.isValid}
                    >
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
                          <TableHead className="text-right">Actions</TableHead>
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
                              <TableCell className="text-right">
                                <div className="inline-flex items-center justify-end gap-1">
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    aria-label={`Edit observation ${vName} ${o.reportDate}`}
                                    onClick={() => openEditObservation(o)}
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    aria-label={`Delete observation ${vName} ${o.reportDate}`}
                                    className="text-destructive"
                                    onClick={() => setConfirmDeleteObs(o)}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                              </TableCell>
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

      {/* Edit Variant Dialog */}
      <Dialog
        open={Boolean(editingVariant)}
        onClose={() => setEditingVariant(null)}
        title={`Edit ${editingVariant?.isControl ? 'Control' : 'Treatment'} Variant`}
        description="Update variant name, creative difference, or budget allocation. Role and channel lock once running."
      >
        <form onSubmit={handleSaveVariantEdit} className="space-y-4">
          {editVarError && <Alert variant="error">{editVarError}</Alert>}
          <FormField id="edit-var-name" label="Variant Name" required>
            <Input
              id="edit-var-name"
              value={editVarName}
              onChange={(e) => setEditVarName(e.target.value)}
            />
          </FormField>
          <FormField
            id="edit-var-desc"
            label="Creative / Treatment Difference"
            hint="e.g., Static Saree Product Image vs Short Saree Video Reel"
          >
            <Input
              id="edit-var-desc"
              value={editVarDesc}
              onChange={(e) => setEditVarDesc(e.target.value)}
            />
          </FormField>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField id="edit-var-channel" label="Channel">
              <Select
                id="edit-var-channel"
                value={editVarChannel}
                disabled={experiment?.status === 'RUNNING' || experiment?.status === 'PAUSED'}
                onChange={(e) => setEditVarChannel(e.target.value)}
              >
                {CAMPAIGN_CHANNELS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField id="edit-var-budget" label="Budget Allocation">
              <Input
                id="edit-var-budget"
                type="number"
                min="0"
                step="0.01"
                value={editVarBudget}
                onChange={(e) => setEditVarBudget(e.target.value)}
              />
            </FormField>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setEditingVariant(null)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isSavingVar}>
              Save Variant
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Confirm Remove Variant Dialog */}
      <Dialog
        open={Boolean(confirmRemoveVar)}
        onClose={() => setConfirmRemoveVar(null)}
        title="Remove Variant?"
        description={`Remove "${confirmRemoveVar?.name}" from this experiment? This action cannot be undone.`}
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={() => setConfirmRemoveVar(null)}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={() => confirmRemoveVar && void handleRemoveVariant(confirmRemoveVar.id)}
          >
            Remove Variant
          </Button>
        </div>
      </Dialog>

      {/* Confirm Destructive Status Transition Dialog */}
      <Dialog
        open={Boolean(confirmStatus)}
        onClose={() => setConfirmStatus(null)}
        title={`Mark Experiment as ${confirmStatus}?`}
        description="Cancelled and archived experiments cannot be reactivated or have variants edited."
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={() => setConfirmStatus(null)}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={() => confirmStatus && void handleStatusChange(confirmStatus)}
          >
            Confirm {confirmStatus}
          </Button>
        </div>
      </Dialog>

      {/* Edit Observation Dialog */}
      <Dialog
        open={Boolean(editingObs)}
        onClose={() => setEditingObs(null)}
        title="Edit Daily Variant Observation"
        description="Update observation date, variant, counts, revenue, or spend. Validation and duplicate checks apply."
        className="max-w-2xl"
      >
        <form onSubmit={handleSaveObservationEdit} className="space-y-4">
          {(editObsValidation.error || editObsError) && (
            <Alert variant="error">{editObsValidation.error || editObsError}</Alert>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField id="edit-obs-var" label="Variant" required>
              <Select
                id="edit-obs-var"
                value={editObsVariantId}
                onChange={(e) => setEditObsVariantId(e.target.value)}
              >
                {variants.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField id="edit-obs-date" label="Date" required>
              <Input
                id="edit-obs-date"
                type="date"
                value={editObsDate}
                onChange={(e) => setEditObsDate(e.target.value)}
              />
            </FormField>
          </div>
          <div className="grid gap-3 sm:grid-cols-4">
            <FormField id="edit-obs-impr" label="Impressions">
              <Input
                id="edit-obs-impr"
                type="number"
                min="0"
                value={editObsImpr}
                onChange={(e) => setEditObsImpr(e.target.value)}
              />
            </FormField>
            <FormField id="edit-obs-clicks" label="Clicks">
              <Input
                id="edit-obs-clicks"
                type="number"
                min="0"
                value={editObsClicks}
                onChange={(e) => setEditObsClicks(e.target.value)}
              />
            </FormField>
            <FormField id="edit-obs-visitors" label="Visitors">
              <Input
                id="edit-obs-visitors"
                type="number"
                min="0"
                value={editObsVisitors}
                onChange={(e) => setEditObsVisitors(e.target.value)}
              />
            </FormField>
            <FormField id="edit-obs-leads" label="Leads">
              <Input
                id="edit-obs-leads"
                type="number"
                min="0"
                value={editObsLeads}
                onChange={(e) => setEditObsLeads(e.target.value)}
              />
            </FormField>
          </div>
          <div className="grid gap-3 sm:grid-cols-4">
            <FormField id="edit-obs-cust" label="Customers">
              <Input
                id="edit-obs-cust"
                type="number"
                min="0"
                value={editObsCustomers}
                onChange={(e) => setEditObsCustomers(e.target.value)}
              />
            </FormField>
            <FormField id="edit-obs-conv" label="Conversions">
              <Input
                id="edit-obs-conv"
                type="number"
                min="0"
                value={editObsConversions}
                onChange={(e) => setEditObsConversions(e.target.value)}
              />
            </FormField>
            <FormField id="edit-obs-rev" label="Revenue">
              <Input
                id="edit-obs-rev"
                type="number"
                min="0"
                step="0.01"
                value={editObsRevenue}
                onChange={(e) => setEditObsRevenue(e.target.value)}
              />
            </FormField>
            <FormField id="edit-obs-spend" label="Spend">
              <Input
                id="edit-obs-spend"
                type="number"
                min="0"
                step="0.01"
                value={editObsSpend}
                onChange={(e) => setEditObsSpend(e.target.value)}
              />
            </FormField>
          </div>
          <div className="rounded-md border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
            Calculated Preview:{' '}
            <strong className="text-foreground">CTR {editObsValidation.ctr}</strong> ·{' '}
            <strong className="text-foreground">
              Conversion Rate {editObsValidation.convRate}
            </strong>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setEditingObs(null)}>
              Cancel
            </Button>
            <Button
              type="submit"
              isLoading={isSavingObs}
              disabled={!editObsValidation.isValid}
            >
              Save Observation Changes
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Confirm Delete Observation Dialog */}
      <Dialog
        open={Boolean(confirmDeleteObs)}
        onClose={() => setConfirmDeleteObs(null)}
        title="Delete Observation?"
        description={`Delete the observation logged on ${confirmDeleteObs?.reportDate.slice(0, 10)}? Statistical results will recalculate immediately.`}
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setConfirmDeleteObs(null)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            isLoading={isDeletingObs}
            onClick={() =>
              confirmDeleteObs && void handleDeleteObservation(confirmDeleteObs.id)
            }
          >
            Delete Observation
          </Button>
        </div>
      </Dialog>
    </AppShell>
  );
}
