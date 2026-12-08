import { ExperimentDecisionType, ExperimentStatus } from '@prisma/client';
import { z } from 'zod';
import { CAMPAIGN_CHANNELS } from './campaign.validator';
import { monetaryAmountSchema } from './common';

export const EXPERIMENT_OBJECTIVES = [
  'Increase Click-Through Rate',
  'Increase Lead Conversion',
  'Increase Customer Conversion',
  'Reduce Cost Per Lead',
  'Reduce Customer Acquisition Cost',
  'Increase Revenue',
  'Improve ROAS',
  'Improve Marketing Contribution',
] as const;

export const EXPERIMENT_TYPES = [
  'Landing Page A/B Test',
  'Ad Creative Test',
  'Headline Test',
  'Call-to-Action Test',
  'Audience Test',
  'Pricing Test',
  'Offer Test',
  'Content Test',
  'Channel Strategy Test',
  'Custom Experiment',
] as const;

export const PRIMARY_METRICS = [
  'CTR',
  'CLICK_TO_LEAD_RATE',
  'LEAD_TO_CUSTOMER_RATE',
  'CUSTOMER_CONVERSION_RATE',
  'CONVERSION_RATE',
  'CPL',
  'CAC',
  'REVENUE_PER_VISITOR',
  'ROAS',
] as const;

const dateStringSchema = z
  .string()
  .trim()
  .refine((val) => /^\d{4}-\d{2}-\d{2}$/.test(val) && !Number.isNaN(Date.parse(val)), {
    message: 'Date must be a valid YYYY-MM-DD date',
  });

const nonNegativeIntSchema = z.coerce
  .number()
  .int('Must be a whole number')
  .min(0, 'Cannot be negative');

export const createExperimentSchema = z
  .object({
    workspaceId: z.string().uuid(),
    businessId: z.string().uuid(),
    productId: z.string().uuid(),
    campaignId: z.string().uuid().optional().nullable(),
    name: z.string().trim().min(2).max(160),
    description: z.string().trim().max(2000).optional().nullable(),
    objective: z.enum(EXPERIMENT_OBJECTIVES),
    hypothesis: z.string().trim().min(5, 'Hypothesis is required').max(2000),
    primaryMetric: z.enum(PRIMARY_METRICS),
    secondaryMetrics: z.array(z.enum(PRIMARY_METRICS)).optional().default([]),
    startDate: dateStringSchema,
    endDate: dateStringSchema,
    targetAudience: z.string().trim().max(300).optional().nullable(),
    channel: z.enum(CAMPAIGN_CHANNELS),
    experimentType: z.enum(EXPERIMENT_TYPES),
    minimumSampleSize: z.coerce.number().int().min(30).optional().nullable(),
    minimumDetectableEffect: z.coerce.number().min(0.1).max(500).optional().nullable(),
    confidenceLevel: z.coerce
      .number()
      .int()
      .refine((v) => v === 90 || v === 95 || v === 99, {
        message: 'Confidence level must be 90, 95, or 99',
      })
      .default(95),
    notes: z.string().trim().max(2000).optional().nullable(),
  })
  .refine((d) => d.endDate >= d.startDate, {
    message: 'End date must be on or after start date',
    path: ['endDate'],
  });

export const updateExperimentSchema = z.object({
  name: z.string().trim().min(2).max(160).optional(),
  description: z.string().trim().max(2000).optional().nullable(),
  objective: z.enum(EXPERIMENT_OBJECTIVES).optional(),
  hypothesis: z.string().trim().min(5).max(2000).optional(),
  primaryMetric: z.enum(PRIMARY_METRICS).optional(),
  secondaryMetrics: z.array(z.enum(PRIMARY_METRICS)).optional(),
  startDate: dateStringSchema.optional(),
  endDate: dateStringSchema.optional(),
  targetAudience: z.string().trim().max(300).optional().nullable(),
  channel: z.enum(CAMPAIGN_CHANNELS).optional(),
  experimentType: z.enum(EXPERIMENT_TYPES).optional(),
  minimumSampleSize: z.coerce.number().int().min(30).optional().nullable(),
  minimumDetectableEffect: z.coerce.number().min(0.1).max(500).optional().nullable(),
  confidenceLevel: z.coerce
    .number()
    .int()
    .refine((v) => v === 90 || v === 95 || v === 99, {
      message: 'Confidence level must be 90, 95, or 99',
    })
    .optional(),
  notes: z.string().trim().max(2000).optional().nullable(),
  amendmentReason: z.string().trim().max(500).optional(),
});

export const experimentStatusSchema = z.object({
  status: z.nativeEnum(ExperimentStatus),
});

export const createVariantSchema = z.object({
  name: z.string().trim().min(1).max(120),
  isControl: z.boolean().default(false),
  description: z.string().trim().max(1000).optional().nullable(),
  hypothesis: z.string().trim().max(1000).optional().nullable(),
  channel: z.enum(CAMPAIGN_CHANNELS),
  creativeDescription: z.string().trim().max(1000).optional().nullable(),
  landingPageUrl: z.string().trim().url('Must be a valid URL').optional().nullable().or(z.literal('')),
  budgetAllocation: monetaryAmountSchema.default('0'),
  targetAudience: z.string().trim().max(300).optional().nullable(),
  startDate: dateStringSchema.optional().nullable(),
  endDate: dateStringSchema.optional().nullable(),
});

export const updateVariantSchema = createVariantSchema.partial();

export const createObservationSchema = z.object({
  variantId: z.string().uuid(),
  reportDate: dateStringSchema,
  source: z.enum(['MANUAL', 'CSV_IMPORT']).default('MANUAL'),
  impressions: nonNegativeIntSchema.default(0),
  reach: nonNegativeIntSchema.default(0),
  clicks: nonNegativeIntSchema.default(0),
  visitors: nonNegativeIntSchema.default(0),
  leads: nonNegativeIntSchema.default(0),
  qualifiedLeads: nonNegativeIntSchema.default(0),
  customers: nonNegativeIntSchema.default(0),
  conversions: nonNegativeIntSchema.default(0),
  revenue: monetaryAmountSchema.default('0'),
  spend: monetaryAmountSchema.default('0'),
  notes: z.string().trim().max(1000).optional().nullable(),
});

export const updateObservationSchema = createObservationSchema
  .omit({ variantId: true, reportDate: true, source: true })
  .partial();

export const createDecisionSchema = z.object({
  decision: z.nativeEnum(ExperimentDecisionType),
  explanation: z
    .string()
    .trim()
    .min(10, 'Please provide a clear decision explanation (at least 10 characters)')
    .max(3000),
  supportingEvidence: z.string().trim().max(2000).optional().nullable(),
  businessConsiderations: z.string().trim().max(2000).optional().nullable(),
});

export const experimentIdParamSchema = z.object({
  experimentId: z.string().uuid('Invalid experiment ID'),
});

export const experimentVariantParamSchema = z.object({
  experimentId: z.string().uuid('Invalid experiment ID'),
  variantId: z.string().uuid('Invalid variant ID'),
});

export const experimentObservationParamSchema = z.object({
  experimentId: z.string().uuid('Invalid experiment ID'),
  observationId: z.string().uuid('Invalid observation ID'),
});
