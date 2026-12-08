'use client';

import * as React from 'react';
import { z } from 'zod';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { CURRENCY_OPTIONS } from '@/lib/constants';
import type { ProductType } from '@/types/api';

const decimalRegex = /^\d+(\.\d{1,2})?$/;

export const productFormSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(140),
  type: z.enum(['PRODUCT', 'SERVICE']),
  description: z.string().trim().max(1000).optional(),
  sellingPrice: z
    .string()
    .trim()
    .refine((v) => decimalRegex.test(v), {
      message: 'Enter a valid non-negative price with up to 2 decimal places',
    }),
  currency: z.string().min(3, 'Currency is required').max(3),
  basicCost: z
    .string()
    .trim()
    .refine((v) => decimalRegex.test(v), {
      message: 'Enter a valid non-negative cost with up to 2 decimal places',
    }),
});

export type ProductFormValues = z.infer<typeof productFormSchema>;

interface ProductFormProps {
  initialValues?: Partial<ProductFormValues>;
  defaultCurrency?: string;
  submitLabel: string;
  cancelHref: string;
  onSubmit: (values: ProductFormValues) => Promise<void>;
  serverError: string | null;
  isSubmitting: boolean;
}

export function ProductForm({
  initialValues,
  defaultCurrency = 'USD',
  submitLabel,
  cancelHref,
  onSubmit,
  serverError,
  isSubmitting,
}: ProductFormProps) {
  const [name, setName] = React.useState(initialValues?.name ?? '');
  const [type, setType] = React.useState<ProductType>(initialValues?.type ?? 'PRODUCT');
  const [description, setDescription] = React.useState(
    initialValues?.description ?? '',
  );
  const [sellingPrice, setSellingPrice] = React.useState(
    initialValues?.sellingPrice ?? '',
  );
  const [basicCost, setBasicCost] = React.useState(initialValues?.basicCost ?? '');
  const [currency, setCurrency] = React.useState(
    initialValues?.currency ?? defaultCurrency,
  );
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});

    const parsed = productFormSchema.safeParse({
      name,
      type,
      description,
      sellingPrice,
      currency,
      basicCost,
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

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="prod-name" label="Name" required error={fieldErrors.name}>
          <Input
            id="prod-name"
            placeholder="e.g., Organic Linen Kurta"
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={fieldErrors.name}
          />
        </FormField>

        <FormField id="prod-type" label="Category" required error={fieldErrors.type}>
          <Select
            id="prod-type"
            value={type}
            onChange={(e) => setType(e.target.value as ProductType)}
          >
            <option value="PRODUCT">Product</option>
            <option value="SERVICE">Service</option>
          </Select>
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <FormField
          id="prod-price"
          label="Selling price"
          required
          error={fieldErrors.sellingPrice}
        >
          <Input
            id="prod-price"
            type="text"
            inputMode="decimal"
            placeholder="99.00"
            value={sellingPrice}
            onChange={(e) => setSellingPrice(e.target.value)}
            error={fieldErrors.sellingPrice}
          />
        </FormField>

        <FormField
          id="prod-cost"
          label="Basic cost"
          required
          error={fieldErrors.basicCost}
        >
          <Input
            id="prod-cost"
            type="text"
            inputMode="decimal"
            placeholder="35.00"
            value={basicCost}
            onChange={(e) => setBasicCost(e.target.value)}
            error={fieldErrors.basicCost}
          />
        </FormField>

        <FormField
          id="prod-currency"
          label="Currency"
          required
          error={fieldErrors.currency}
        >
          <Select
            id="prod-currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
          >
            {CURRENCY_OPTIONS.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code}
              </option>
            ))}
          </Select>
        </FormField>
      </div>

      <FormField
        id="prod-description"
        label="Description"
        error={fieldErrors.description}
      >
        <Textarea
          id="prod-description"
          placeholder="Optional details about this product or service"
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
