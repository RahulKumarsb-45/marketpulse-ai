'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { PageLoading } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/toast';
import { useWorkspace } from '@/features/workspaces/workspace-context';
import { api, ApiClientError } from '@/lib/api-client';
import {
  CAMPAIGN_CHANNELS,
  EXPERIMENT_OBJECTIVES,
  EXPERIMENT_PRIMARY_METRICS,
  EXPERIMENT_TYPES,
} from '@/lib/constants';
import type { Business, Campaign, Product } from '@/types/api';

export default function NewExperimentPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const { activeWorkspace } = useWorkspace();

  const today = new Date().toISOString().slice(0, 10);

  const [businesses, setBusinesses] = React.useState<Business[]>([]);
  const [products, setProducts] = React.useState<Product[]>([]);
  const [campaigns, setCampaigns] = React.useState<Campaign[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);

  const [businessId, setBusinessId] = React.useState('');
  const [productId, setProductId] = React.useState('');
  const [campaignId, setCampaignId] = React.useState('');
  const [name, setName] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [objective, setObjective] = React.useState<string>(EXPERIMENT_OBJECTIVES[0]);
  const [hypothesis, setHypothesis] = React.useState('');
  const [primaryMetric, setPrimaryMetric] = React.useState<string>('CONVERSION_RATE');
  const [channel, setChannel] = React.useState<string>(CAMPAIGN_CHANNELS[0]);
  const [experimentType, setExperimentType] = React.useState<string>(
    EXPERIMENT_TYPES[0],
  );
  const [startDate, setStartDate] = React.useState(today);
  const [endDate, setEndDate] = React.useState(today);
  const [targetAudience, setTargetAudience] = React.useState('');
  const [confidenceLevel, setConfidenceLevel] = React.useState('95');
  const [minimumSampleSize, setMinimumSampleSize] = React.useState('');
  const [minimumDetectableEffect, setMinimumDetectableEffect] = React.useState('20');
  const [error, setError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (!activeWorkspace) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    Promise.all([
      api.businesses.list(activeWorkspace.id),
      api.campaigns.list(activeWorkspace.id, { pageSize: 50 }),
    ])
      .then(([bRes, cRes]) => {
        setBusinesses(bRes.businesses);
        setCampaigns(cRes.campaigns);
        if (bRes.businesses[0]) {
          setBusinessId(bRes.businesses[0].id);
        }
      })
      .finally(() => setIsLoading(false));
  }, [activeWorkspace]);

  React.useEffect(() => {
    if (!businessId) {
      setProducts([]);
      setProductId('');
      return;
    }
    api.products.list(businessId).then((res) => {
      setProducts(res.products);
      setProductId(res.products[0]?.id ?? '');
    });
  }, [businessId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspace) return;
    setError(null);
    setIsSubmitting(true);
    try {
      const res = await api.experiments.create({
        workspaceId: activeWorkspace.id,
        businessId,
        productId,
        campaignId: campaignId || null,
        name,
        description: description || null,
        objective,
        hypothesis,
        primaryMetric,
        startDate,
        endDate,
        targetAudience: targetAudience || null,
        channel,
        experimentType,
        confidenceLevel: Number(confidenceLevel),
        minimumSampleSize: minimumSampleSize ? Number(minimumSampleSize) : null,
        minimumDetectableEffect: minimumDetectableEffect
          ? Number(minimumDetectableEffect)
          : null,
      });
      showToast('Experiment created with Control A and Treatment B');
      router.push(`/experiments/${res.experiment.id}`);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.details?.[0]?.message || err.message
          : 'Failed to create experiment',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl space-y-6">
        <Link
          href="/experiments"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Experiment Lab
        </Link>

        {isLoading ? (
          <PageLoading label="Loading businesses and products..." />
        ) : !activeWorkspace || businesses.length === 0 || products.length === 0 ? (
          <EmptyState
            title="Business and product required"
            description="Experiments must be associated with a business and a product/service in your workspace."
            action={
              <Link href="/businesses">
                <Button>Go to Businesses</Button>
              </Link>
            }
          />
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Create Experiment</CardTitle>
              <CardDescription>
                Control — Variant A and Treatment — Variant B are initialized
                automatically.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && <Alert variant="error">{error}</Alert>}

                <FormField id="exp-name" label="Experiment Name" required>
                  <Input
                    id="exp-name"
                    placeholder="e.g., Festive Saree Creative A vs B"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </FormField>

                <div className="grid gap-4 sm:grid-cols-3">
                  <FormField id="exp-biz" label="Business" required>
                    <Select
                      id="exp-biz"
                      value={businessId}
                      onChange={(e) => setBusinessId(e.target.value)}
                    >
                      {businesses.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </Select>
                  </FormField>

                  <FormField id="exp-prod" label="Product / Service" required>
                    <Select
                      id="exp-prod"
                      value={productId}
                      onChange={(e) => setProductId(e.target.value)}
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </Select>
                  </FormField>

                  <FormField id="exp-camp" label="Campaign (Optional)">
                    <Select
                      id="exp-camp"
                      value={campaignId}
                      onChange={(e) => setCampaignId(e.target.value)}
                    >
                      <option value="">None</option>
                      {campaigns
                        .filter((c) => c.businessId === businessId)
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                    </Select>
                  </FormField>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <FormField id="exp-obj" label="Objective" required>
                    <Select
                      id="exp-obj"
                      value={objective}
                      onChange={(e) => setObjective(e.target.value)}
                    >
                      {EXPERIMENT_OBJECTIVES.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </Select>
                  </FormField>

                  <FormField id="exp-channel" label="Marketing Channel" required>
                    <Select
                      id="exp-channel"
                      value={channel}
                      onChange={(e) => setChannel(e.target.value)}
                    >
                      {CAMPAIGN_CHANNELS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </Select>
                  </FormField>

                  <FormField id="exp-type" label="Experiment Type" required>
                    <Select
                      id="exp-type"
                      value={experimentType}
                      onChange={(e) => setExperimentType(e.target.value)}
                    >
                      {EXPERIMENT_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </Select>
                  </FormField>
                </div>

                <FormField id="exp-hyp" label="Hypothesis" required>
                  <Textarea
                    id="exp-hyp"
                    placeholder="If we change X, then Y will improve because Z..."
                    value={hypothesis}
                    onChange={(e) => setHypothesis(e.target.value)}
                  />
                </FormField>

                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField id="exp-metric" label="Primary Metric" required>
                    <Select
                      id="exp-metric"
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

                  <FormField id="exp-conf" label="Confidence Level" required>
                    <Select
                      id="exp-conf"
                      value={confidenceLevel}
                      onChange={(e) => setConfidenceLevel(e.target.value)}
                    >
                      <option value="90">90% (α = 0.10)</option>
                      <option value="95">95% (α = 0.05 — Default)</option>
                      <option value="99">99% (α = 0.01)</option>
                    </Select>
                  </FormField>
                </div>

                <div className="grid gap-4 sm:grid-cols-4">
                  <FormField id="exp-start" label="Start Date" required>
                    <Input
                      id="exp-start"
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                    />
                  </FormField>
                  <FormField id="exp-end" label="End Date" required>
                    <Input
                      id="exp-end"
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                    />
                  </FormField>
                  <FormField id="exp-min-n" label="Min Sample Size">
                    <Input
                      id="exp-min-n"
                      type="number"
                      min="30"
                      placeholder="Optional"
                      value={minimumSampleSize}
                      onChange={(e) => setMinimumSampleSize(e.target.value)}
                    />
                  </FormField>
                  <FormField id="exp-mde" label="MDE (%)">
                    <Input
                      id="exp-mde"
                      type="number"
                      min="0.1"
                      step="0.1"
                      value={minimumDetectableEffect}
                      onChange={(e) => setMinimumDetectableEffect(e.target.value)}
                    />
                  </FormField>
                </div>

                <FormField id="exp-aud" label="Target Audience (Optional)">
                  <Input
                    id="exp-aud"
                    value={targetAudience}
                    onChange={(e) => setTargetAudience(e.target.value)}
                  />
                </FormField>

                <FormField id="exp-desc" label="Description (Optional)">
                  <Textarea
                    id="exp-desc"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </FormField>

                <div className="flex justify-end gap-2 pt-2">
                  <Link href="/experiments">
                    <Button type="button" variant="outline">
                      Cancel
                    </Button>
                  </Link>
                  <Button type="submit" isLoading={isSubmitting}>
                    Create Experiment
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
