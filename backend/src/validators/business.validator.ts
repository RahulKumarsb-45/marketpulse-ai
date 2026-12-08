import { z } from 'zod';
import { currencySchema, INDUSTRY_OPTIONS } from './common';

export const createBusinessSchema = z.object({
  name: z.string().trim().min(2, 'Business name must be at least 2 characters').max(120),
  industry: z.enum(INDUSTRY_OPTIONS, {
    errorMap: () => ({ message: 'Please select a valid industry' }),
  }),
  description: z.string().trim().max(1000).optional().nullable(),
  country: z.string().trim().min(2, 'Country is required').max(100),
  currency: currencySchema,
  timezone: z.string().trim().min(2, 'Timezone is required').max(100),
});

export const updateBusinessSchema = createBusinessSchema.partial();
