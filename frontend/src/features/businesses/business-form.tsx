'use client';

import * as React from 'react';
import { z } from 'zod';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  CURRENCY_OPTIONS,
  INDUSTRY_OPTIONS,
  TIMEZONE_OPTIONS,
} from '@/lib/constants';

export const businessFormSchema = z.object({
  name: z.string().trim().min(2, 'Business name must be at least 2 characters').max(120),
  industry: z.string().min(1, 'Industry is required'),
  description: z.string().trim().max(1000).optional(),
  country: z.string().trim().min(2, 'Country is required').max(100),
  currency: z.string().min(3, 'Currency is required').max(3),
  timezone: z.string().min(2, 'Timezone is required'),
});

export type BusinessFormValues = z.infer<typeof businessFormSchema>;

interface BusinessFormProps {
  initialValues?: Partial<BusinessFormValues>;
  submitLabel: string;
  cancelHref: string;
  onSubmit: (values: BusinessFormValues) => Promise<void>;
  serverError: string | null;
  isSubmitting: boolean;
}

export function BusinessForm({
  initialValues,
  submitLabel,
  cancelHref,
  onSubmit,
  serverError,
  isSubmitting,
}: BusinessFormProps) {
  const [name, setName] = React.useState(initialValues?.name ?? '');
  const [industry, setIndustry] = React.useState(
    initialValues?.industry ?? INDUSTRY_OPTIONS[0],
  );
  const [description, setDescription] = React.useState(
    initialValues?.description ?? '',
  );
  const [country, setCountry] = React.useState(initialValues?.country ?? '');
  const [currency, setCurrency] = React.useState(initialValues?.currency ?? 'USD');
  const [timezone, setTimezone] = React.useState(
    initialValues?.timezone ?? 'UTC',
  );
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});

    const parsed = businessFormSchema.safeParse({
      name,
      industry,
      description,
      country,
      currency,
      timezone,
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

      <FormField id="biz-name" label="Business name" required error={fieldErrors.name}>
        <Input
          id="biz-name"
          placeholder="e.g., Kora Apparel"
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={fieldErrors.name}
        />
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="biz-industry"
          label="Industry"
          required
          error={fieldErrors.industry}
        >
          <Select
            id="biz-industry"
            value={industry}
            onChange={(e) => setIndustry(e.target.value)}
            error={fieldErrors.industry}
          >
            {INDUSTRY_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField
          id="biz-country"
          label="Country"
          required
          error={fieldErrors.country}
        >
          <Input
            id="biz-country"
            placeholder="e.g., India, United States"
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            error={fieldErrors.country}
          />
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="biz-currency"
          label="Primary currency"
          required
          error={fieldErrors.currency}
        >
          <Select
            id="biz-currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            error={fieldErrors.currency}
          >
            {CURRENCY_OPTIONS.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField
          id="biz-timezone"
          label="Timezone"
          required
          error={fieldErrors.timezone}
        >
          <Select
            id="biz-timezone"
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            error={fieldErrors.timezone}
          >
            {TIMEZONE_OPTIONS.map((tz) => (
              <option key={tz} value={tz}>
                {tz}
              </option>
            ))}
          </Select>
        </FormField>
      </div>

      <FormField
        id="biz-description"
        label="Description"
        error={fieldErrors.description}
      >
        <Textarea
          id="biz-description"
          placeholder="Brief overview of what this business offers"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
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
