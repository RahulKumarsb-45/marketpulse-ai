import { CampaignStatus } from '@prisma/client';
import { z } from 'zod';
import { monetaryAmountSchema } from './common';

export const CAMPAIGN_OBJECTIVES = [
  'Brand Awareness',
  'Website Traffic',
  'Lead Generation',
  'Sales and Conversions',
  'Customer Acquisition',
  'App Downloads',
  'Engagement',
  'Retargeting',
] as const;

export const CAMPAIGN_CHANNELS = [
  'Instagram Ads',
  'Facebook Ads',
  'Google Search Ads',
  'Google Display Ads',
  'YouTube Ads',
  'Influencer Marketing',
  'SEO',
  'WhatsApp Marketing',
] as const;

export const CAMPAIGN_TYPES = [
  'Paid Advertising',
  'Organic Marketing',
  'Influencer Campaign',
  'Content Marketing',
  'Retargeting',
  'Local Marketing',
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

export const createCampaignSchema = z
  .object({
    workspaceId: z.string().uuid('Valid workspaceId is required'),
    businessId: z.string().uuid('Valid businessId is required'),
    productId: z.string().uuid('Valid productId is required').optional().nullable(),
    name: z.string().trim().min(2, 'Campaign name must be at least 2 characters').max(140),
    description: z.string().trim().max(2000).optional().nullable(),
    objective: z.enum(CAMPAIGN_OBJECTIVES),
    channel: z.enum(CAMPAIGN_CHANNELS),
    campaignType: z.enum(CAMPAIGN_TYPES),
    startDate: dateStringSchema,
    endDate: dateStringSchema,
    totalBudget: monetaryAmountSchema,
    dailyBudget: monetaryAmountSchema.optional().nullable(),
    targetAudience: z.string().trim().max(300).optional().nullable(),
    targetLocation: z.string().trim().max(200).optional().nullable(),
    status: z
      .enum([CampaignStatus.DRAFT, CampaignStatus.SCHEDULED, CampaignStatus.ACTIVE])
      .default(CampaignStatus.DRAFT),
    notes: z.string().trim().max(2000).optional().nullable(),
  })
  .refine((data) => data.endDate >= data.startDate, {
    message: 'End date must be on or after start date',
    path: ['endDate'],
  });

export const updateCampaignSchema = z
  .object({
    productId: z.string().uuid('Valid productId is required').optional().nullable(),
    name: z.string().trim().min(2).max(140).optional(),
    description: z.string().trim().max(2000).optional().nullable(),
    objective: z.enum(CAMPAIGN_OBJECTIVES).optional(),
    channel: z.enum(CAMPAIGN_CHANNELS).optional(),
    campaignType: z.enum(CAMPAIGN_TYPES).optional(),
    startDate: dateStringSchema.optional(),
    endDate: dateStringSchema.optional(),
    totalBudget: monetaryAmountSchema.optional(),
    dailyBudget: monetaryAmountSchema.optional().nullable(),
    targetAudience: z.string().trim().max(300).optional().nullable(),
    targetLocation: z.string().trim().max(200).optional().nullable(),
    notes: z.string().trim().max(2000).optional().nullable(),
  })
  .refine(
    (data) => {
      if (data.startDate && data.endDate) {
        return data.endDate >= data.startDate;
      }
      return true;
    },
    { message: 'End date must be on or after start date', path: ['endDate'] },
  );

export const statusTransitionSchema = z.object({
  status: z.nativeEnum(CampaignStatus),
});

export const performanceRecordSchema = z.object({
  reportDate: dateStringSchema,
  source: z.enum(['MANUAL', 'CSV_IMPORT']).default('MANUAL'),
  impressions: nonNegativeIntSchema.default(0),
  reach: nonNegativeIntSchema.default(0),
  clicks: nonNegativeIntSchema.default(0),
  websiteVisits: nonNegativeIntSchema.default(0),
  leads: nonNegativeIntSchema.default(0),
  qualifiedLeads: nonNegativeIntSchema.default(0),
  customers: nonNegativeIntSchema.default(0),
  conversions: nonNegativeIntSchema.default(0),
  revenue: monetaryAmountSchema.default('0'),
  actualSpend: monetaryAmountSchema.default('0'),
  notes: z.string().trim().max(1000).optional().nullable(),
});

export const updatePerformanceRecordSchema = performanceRecordSchema.partial();

export const csvImportSchema = z.object({
  fileName: z.string().trim().min(1).max(200).default('performance.csv'),
  csvText: z.string().min(1, 'CSV content is required').max(2_000_000),
  confirm: z.boolean().default(false),
});

export const campaignIdParamSchema = z.object({
  campaignId: z.string().uuid('Invalid campaign ID format'),
});

export const campaignRecordParamSchema = z.object({
  campaignId: z.string().uuid('Invalid campaign ID format'),
  recordId: z.string().uuid('Invalid record ID format'),
});
