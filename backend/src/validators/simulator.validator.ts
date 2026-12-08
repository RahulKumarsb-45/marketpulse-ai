import { z } from 'zod';
import { currencySchema, monetaryAmountSchema } from './common';

export const SIMULATOR_CATEGORIES = [
  'Clothing & Fashion',
  'E-commerce',
  'Education & Coaching',
  'School & University',
  'Wedding & Events',
  'Local Retail',
  'SaaS',
  'Food & Restaurant',
  'Healthcare Services',
  'Other',
] as const;

export const CHANNEL_CODES = [
  'INSTAGRAM_ADS',
  'FACEBOOK_ADS',
  'GOOGLE_SEARCH_ADS',
  'GOOGLE_DISPLAY_ADS',
  'YOUTUBE_ADS',
  'INFLUENCER_MARKETING',
  'SEO',
  'WHATSAPP_MARKETING',
] as const;

const percentageSchema = z
  .union([z.string(), z.number()])
  .transform((v) => String(v).trim())
  .refine((v) => /^\d+(\.\d{1,2})?$/.test(v), {
    message: 'Percentage must be a valid number with up to 2 decimal places',
  })
  .refine((v) => Number(v) >= 0 && Number(v) <= 100, {
    message: 'Percentage must be between 0 and 100',
  });

const multiplierSchema = z
  .union([z.string(), z.number()])
  .transform((v) => String(v).trim())
  .refine((v) => /^\d+(\.\d{1,2})?$/.test(v), {
    message: 'Multiplier must be a positive number with up to 2 decimal places',
  })
  .refine((v) => Number(v) > 0 && Number(v) <= 10, {
    message: 'Multiplier must be greater than 0 and at most 10',
  });

export const channelAssumptionSchema = z
  .object({
    channelCode: z.enum(CHANNEL_CODES),
    channelName: z.string().trim().min(2).max(80),
    calculationModel: z.enum(['CPC', 'FIXED_TRAFFIC']),
    allocatedBudget: monetaryAmountSchema,
    estimatedCpc: monetaryAmountSchema.optional().nullable(),
    estimatedVisits: monetaryAmountSchema.optional().nullable(),
    leadConversionRatePct: percentageSchema,
    leadToCustomerRatePct: percentageSchema,
  })
  .superRefine((ch, ctx) => {
    if (ch.calculationModel === 'CPC' && Number(ch.allocatedBudget) > 0) {
      if (!ch.estimatedCpc || Number(ch.estimatedCpc) <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['estimatedCpc'],
          message: 'Estimated CPC must be greater than 0 for CPC channels',
        });
      }
    }
    if (ch.calculationModel === 'FIXED_TRAFFIC' && Number(ch.allocatedBudget) > 0) {
      if (!ch.estimatedVisits || Number(ch.estimatedVisits) <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['estimatedVisits'],
          message: 'Estimated visits must be greater than 0 for traffic-assumption channels',
        });
      }
    }
  });

export const scenarioMultiplierSchema = z.object({
  key: z.enum(['CONSERVATIVE', 'EXPECTED', 'OPTIMISTIC']),
  label: z.string().trim().min(2).max(80),
  cpcMultiplier: multiplierSchema,
  trafficMultiplier: multiplierSchema,
  conversionMultiplier: multiplierSchema,
});

export const simulationRequestSchema = z
  .object({
    workspaceId: z.string().uuid().optional().nullable(),
    businessName: z.string().trim().max(120).optional().nullable(),
    businessCategory: z.enum(SIMULATOR_CATEGORIES),
    businessLocation: z.string().trim().max(120).optional().nullable(),
    productName: z.string().trim().min(2, 'Product or service name is required').max(140),
    sellingPrice: monetaryAmountSchema,
    productCost: monetaryAmountSchema,
    currency: currencySchema.default('INR'),
    totalBudget: monetaryAmountSchema,
    campaignDuration: z.string().trim().min(1, 'Campaign duration is required').max(80),
    targetAudience: z.string().trim().max(240).optional().nullable(),
    channels: z
      .array(channelAssumptionSchema)
      .min(1, 'Select at least one marketing channel'),
    scenarios: z.array(scenarioMultiplierSchema).optional(),
  })
  .superRefine((data, ctx) => {
    const totalAllocated = data.channels.reduce(
      (sum, ch) => sum + Number(ch.allocatedBudget),
      0,
    );
    if (totalAllocated > Number(data.totalBudget) + 0.0001) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['channels'],
        message: 'Total allocated channel budgets cannot exceed total marketing budget',
      });
    }
  });

export const shareTokenParamSchema = z.object({
  shareToken: z.string().uuid('Invalid share token format'),
});
