'use client';

import * as React from 'react';
import { z } from 'zod';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { api } from '@/lib/api-client';
import {
  CAMPAIGN_CHANNELS,
  CAMPAIGN_OBJECTIVES,
  CAMPAIGN_TYPES,
} from '@/lib/constants';
import type { Business, Product } from '@/types/api';

const campaignFormSchema = z
  .object({
    businessId: z.string().uuid('Please select a business'),
    productId: z.string().optional(),
    name: z.string().trim().min(2, 'Campaign name must be at least 2 characters').max(140),
    description: z.string().trim().max(2000).optional(),
    objective: z.string().min(1, 'Objective is required'),
    channel: z.string().min(1, 'Channel is required'),
    campaignType: z.string().min(1, 'Campaign type is required'),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Start date is required'),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'End date is required'),
    totalBudget: z
      .string()
      .trim()
      .refine((v) => /^\d+(\.\d{1,2})?$/.test(v), {
        message: 'Enter a valid non-negative budget',
      }),
    dailyBudget: z
      .string()
      .trim()
      .optional()
      .refine((v) => !v || /^\d+(\.\d{1,2})?$/.test(v), {
        message: 'Enter a valid non-negative daily budget',
      }),
    targetAudience: z.string().trim().max(300).optional(),
    targetLocation: z.string().trim().max(200).optional(),
    status: z.enum(['DRAFT', 'SCHEDULED', 'ACTIVE']).default('DRAFT'),
    notes: z.string().trim().max(2000).optional(),
  })
  .refine((d) => d.endDate >= d.startDate, {
    message: 'End date must be on or after start date',
    path: ['endDate'],
  });

export type CampaignFormValues = z.infer<typeof campaignFormSchema>;

interface CampaignFormProps {
  mode: 'create' | 'edit';
  businesses: Business[];
  initialValues?: Partial<CampaignFormValues>;
  submitLabel: string;
  cancelHref: string;
  onSubmit: (values: CampaignFormValues) => Promise<void>;
  serverError: string | null;
  isSubmitting: boolean;
}

export function CampaignForm({
  mode,
  businesses,
  initialValues,
  submitLabel,
  cancelHref,
  onSubmit,
  serverError,
  isSubmitting,
}: CampaignFormProps) {
  const today = new Date().toISOString().slice(0, 10);
  const [businessId, setBusinessId] = React.useState(
    initialValues?.businessId ?? businesses[0]?.id ?? '',
  );
  const [products, setProducts] = React.useState<Product[]>([]);
  const [productId, setProductId] = React.useState(initialValues?.productId ?? '');
  const [name, setName] = React.useState(initialValues?.name ?? '');
  const [description, setDescription] = React.useState(initialValues?.description ?? '');
  const [objective, setObjective] = React.useState(
    initialValues?.objective ?? CAMPAIGN_OBJECTIVES[2],
  );
  const [channel, setChannel] = React.useState(
    initialValues?.channel ?? CAMPAIGN_CHANNELS[0],
  );
  const [campaignType, setCampaignType] = React.useState(
    initialValues?.campaignType ?? CAMPAIGN_TYPES[0],
  );
  const [startDate, setStartDate] = React.useState(initialValues?.startDate ?? today);
  const [endDate, setEndDate] = React.useState(initialValues?.endDate ?? today);
  const [totalBudget, setTotalBudget] = React.useState(initialValues?.totalBudget ?? '');
  const [dailyBudget, setDailyBudget] = React.useState(initialValues?.dailyBudget ?? '');
  const [targetAudience, setTargetAudience] = React.useState(
    initialValues?.targetAudience ?? '',
  );
  const [targetLocation, setTargetLocation] = React.useState(
    initialValues?.targetLocation ?? '',
  );
  const [status, setStatus] = React.useState<'DRAFT' | 'SCHEDULED' | 'ACTIVE'>(
    initialValues?.status ?? 'DRAFT',
  );
  const [notes, setNotes] = React.useState(initialValues?.notes ?? '');
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});

  React.useEffect(() => {
    if (!businessId) {
      setProducts([]);
      return;
    }
    let active = true;
    api.products
      .list(businessId)
      .then((res) => {
        if (active) setProducts(res.products);
      })
      .catch(() => {
        if (active) setProducts([]);
      });
    return () => {
      active = false;
    };
  }, [businessId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    const parsed = campaignFormSchema.safeParse({
      businessId,
      productId,
      name,
      description,
      objective,
      channel,
      campaignType,
      startDate,
      endDate,
      totalBudget,
      dailyBudget,
      targetAudience,
      targetLocation,
      status,
      notes,
    });

    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || '');
        if (key && !errors[key]) errors[key] = issue.message;
      }
      setFieldErrors(errors);
      return;
    }

    await onSubmit(parsed.data);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {serverError && <Alert variant="error">{serverError}</Alert>}

      <FormField id="camp-name" label="Campaign Name" required error={fieldErrors.name}>
        <Input
          id="camp-name"
          placeholder="e.g., Festive Silk Collection Launch"
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={fieldErrors.name}
        />
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="camp-biz"
          label="Associated Business"
          required
          error={fieldErrors.businessId}
        >
          <Select
            id="camp-biz"
            value={businessId}
            disabled={mode === 'edit'}
            onChange={(e) => {
              setBusinessId(e.target.value);
              setProductId('');
            }}
          >
            {businesses.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.currency})
              </option>
            ))}
          </Select>
        </FormField>

        <FormField
          id="camp-product"
          label="Product or Service (Optional)"
          hint="Required for Gross Profit & Marketing ROI calculation."
        >
          <Select
            id="camp-product"
            value={productId}
            onChange={(e) => setProductId(e.target.value)}
          >
            <option value="">None selected</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.type})
              </option>
            ))}
          </Select>
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <FormField id="camp-objective" label="Objective" required>
          <Select
            id="camp-objective"
            value={objective}
            onChange={(e) => setObjective(e.target.value)}
          >
            {CAMPAIGN_OBJECTIVES.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField id="camp-channel" label="Marketing Channel" required>
          <Select
            id="camp-channel"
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

        <FormField id="camp-type" label="Campaign Type" required>
          <Select
            id="camp-type"
            value={campaignType}
            onChange={(e) => setCampaignType(e.target.value)}
          >
            {CAMPAIGN_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="camp-start"
          label="Start Date"
          required
          error={fieldErrors.startDate}
        >
          <Input
            id="camp-start"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            error={fieldErrors.startDate}
          />
        </FormField>
        <FormField id="camp-end" label="End Date" required error={fieldErrors.endDate}>
          <Input
            id="camp-end"
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            error={fieldErrors.endDate}
          />
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <FormField
          id="camp-budget"
          label="Total Campaign Budget"
          required
          error={fieldErrors.totalBudget}
        >
          <Input
            id="camp-budget"
            type="number"
            min="0"
            step="0.01"
            placeholder="50000.00"
            value={totalBudget}
            onChange={(e) => setTotalBudget(e.target.value)}
            error={fieldErrors.totalBudget}
          />
        </FormField>

        <FormField
          id="camp-daily"
          label="Daily Budget (Optional)"
          error={fieldErrors.dailyBudget}
        >
          <Input
            id="camp-daily"
            type="number"
            min="0"
            step="0.01"
            placeholder="1500.00"
            value={dailyBudget}
            onChange={(e) => setDailyBudget(e.target.value)}
            error={fieldErrors.dailyBudget}
          />
        </FormField>

        {mode === 'create' && (
          <FormField id="camp-status" label="Initial Status" required>
            <Select
              id="camp-status"
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as 'DRAFT' | 'SCHEDULED' | 'ACTIVE')
              }
            >
              <option value="DRAFT">Draft</option>
              <option value="SCHEDULED">Scheduled</option>
              <option value="ACTIVE">Active</option>
            </Select>
          </FormField>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="camp-audience" label="Target Audience">
          <Input
            id="camp-audience"
            placeholder="e.g., Women 25-45 interested in handloom"
            value={targetAudience}
            onChange={(e) => setTargetAudience(e.target.value)}
          />
        </FormField>
        <FormField id="camp-location" label="Target Location">
          <Input
            id="camp-location"
            placeholder="e.g., Mumbai, Delhi, Bengaluru"
            value={targetLocation}
            onChange={(e) => setTargetLocation(e.target.value)}
          />
        </FormField>
      </div>

      <FormField id="camp-desc" label="Description">
        <Textarea
          id="camp-desc"
          placeholder="Campaign goals, messaging, and creative notes"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </FormField>

      <FormField id="camp-notes" label="Internal Notes">
        <Textarea
          id="camp-notes"
          placeholder="Optional team notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </FormField>

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <a
          href={cancelHref}
          className="inline-flex h-10 items-center justify-center rounded-md border border-input bg-card px-4 text-sm font-medium hover:bg-accent"
        >
          Cancel
        </a>
        <Button type="submit" isLoading={isSubmitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
