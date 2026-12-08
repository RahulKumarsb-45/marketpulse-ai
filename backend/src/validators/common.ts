import { z } from 'zod';

export const INDUSTRY_OPTIONS = [
  'E-commerce',
  'Clothing and Fashion',
  'Education',
  'Coaching',
  'School / University',
  'Wedding and Events',
  'Local Retail',
  'SaaS',
  'Professional Services',
  'Other',
] as const;

export const SUPPORTED_CURRENCIES = [
  'USD',
  'INR',
  'EUR',
  'GBP',
  'CAD',
  'AUD',
  'SGD',
  'AED',
  'JPY',
  'CHF',
  'NZD',
  'SEK',
  'NOK',
  'DKK',
  'ZAR',
  'BRL',
  'MXN',
] as const;

export const currencySchema = z
  .string()
  .trim()
  .toUpperCase()
  .refine((val): val is (typeof SUPPORTED_CURRENCIES)[number] =>
    (SUPPORTED_CURRENCIES as readonly string[]).includes(val),
    { message: 'Unsupported or invalid ISO currency code' },
  );

export const uuidParamSchema = z.object({
  id: z.string().uuid('Invalid resource ID format'),
});

export const workspaceIdParamSchema = z.object({
  workspaceId: z.string().uuid('Invalid workspace ID format'),
});

export const businessIdParamSchema = z.object({
  businessId: z.string().uuid('Invalid business ID format'),
});

export const monetaryAmountSchema = z
  .union([z.string(), z.number()])
  .transform((val) => String(val).trim())
  .refine((val) => /^\d+(\.\d{1,2})?$/.test(val), {
    message: 'Amount must be a non-negative number with up to 2 decimal places',
  })
  .refine((val) => Number(val) <= 999999999999.99, {
    message: 'Amount exceeds maximum allowed precision',
  });
