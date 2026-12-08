'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ErrorState } from '@/components/ui/error-state';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { PageLoading } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/toast';
import { api, ApiClientError } from '@/lib/api-client';
import { EXPERIMENT_PRIMARY_METRICS } from '@/lib/constants';
import type { Experiment } from '@/types/api';

export default function EditExperimentPage() {
  const params = useParams<{ experimentId: string }>();
  const experimentId = params.experimentId;
  const router = useRouter();
  const { showToast } = useToast();

  const [experiment, setExperiment] = React.useState<Experiment | null>(null);
  const [name, setName] = React.useState('');
  const [hypothesis, setHypothesis] = React.useState('');
  const [primaryMetric, setPrimaryMetric] = React.useState('CONVERSION_RATE');
  const [confidenceLevel, setConfidenceLevel] = React.useState('95');
  const [amendmentReason, setAmendmentReason] = React.useState('');
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);

  React.useEffect(() => {
    api.experiments
      .get(experimentId)
      .then((res) => {
        setExperiment(res.experiment);
        setName(res.experiment.name);
        setHypothesis(res.experiment.hypothesis);
        setPrimaryMetric(res.experiment.primaryMetric);
        setConfidenceLevel(String(res.experiment.confidenceLevel));
      })
      .catch((err) => {
        setError(err instanceof ApiClientError ? err.message : 'Failed to load');
      })
      .finally(() => setIsLoading(false));
  }, [experimentId]);

  const hasStarted =
    experiment &&
    experiment.status !== 'DRAFT' &&
    experiment.status !== 'SCHEDULED';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSaving(true);
    try {
      await api.experiments.update(experimentId, {
        name,
        hypothesis,
        primaryMetric,
        confidenceLevel: Number(confidenceLevel),
        ...(amendmentReason ? { amendmentReason } : {}),
      });
      showToast('Experiment updated');
      router.push(`/experiments/${experimentId}`);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to update');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-2xl space-y-6">
        <Link
          href={`/experiments/${experimentId}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Experiment
        </Link>

        {isLoading ? (
          <PageLoading label="Loading experiment..." />
        ) : !experiment ? (
          <ErrorState message={error || 'Experiment not found'} />
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Edit Experiment</CardTitle>
              <CardDescription>
                {hasStarted
                  ? 'This experiment has already started. Changing hypothesis, primary metric, or confidence level requires a recorded amendment reason.'
                  : 'Update experiment design before activation.'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && <Alert variant="error">{error}</Alert>}

                <FormField id="edit-exp-name" label="Experiment Name" required>
                  <Input
                    id="edit-exp-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </FormField>

                <FormField id="edit-exp-hyp" label="Hypothesis" required>
                  <Textarea
                    id="edit-exp-hyp"
                    value={hypothesis}
                    onChange={(e) => setHypothesis(e.target.value)}
                  />
                </FormField>

                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField id="edit-exp-metric" label="Primary Metric" required>
                    <Select
                      id="edit-exp-metric"
                      value={primaryMetric}
                      onChange={(e) => setPrimaryMetric(e.target.value)}
                    >
                      {EXPERIMENT_PRIMARY_METRICS.map((m) => (
                        <option key={m.value} value={m.value}>
                          {m.label}
                        </option>
                      ))}
                    </Select>
                  </FormField>

                  <FormField id="edit-exp-conf" label="Confidence Level" required>
                    <Select
                      id="edit-exp-conf"
                      value={confidenceLevel}
                      onChange={(e) => setConfidenceLevel(e.target.value)}
                    >
                      <option value="90">90%</option>
                      <option value="95">95%</option>
                      <option value="99">99%</option>
                    </Select>
                  </FormField>
                </div>

                {hasStarted && (
                  <FormField
                    id="edit-exp-reason"
                    label="Amendment Reason"
                    hint="Required when changing critical design fields after start."
                  >
                    <Input
                      id="edit-exp-reason"
                      placeholder="Explain why the experiment design is being amended"
                      value={amendmentReason}
                      onChange={(e) => setAmendmentReason(e.target.value)}
                    />
                  </FormField>
                )}

                <div className="flex justify-end gap-2">
                  <Link href={`/experiments/${experimentId}`}>
                    <Button type="button" variant="outline">
                      Cancel
                    </Button>
                  </Link>
                  <Button type="submit" isLoading={isSaving}>
                    Save Changes
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
