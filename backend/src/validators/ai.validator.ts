import { AIRecommendationStatus } from '@prisma/client';
import { z } from 'zod';

export const AI_REPORT_TYPES = [
  'WEEKLY_MARKETING_PERFORMANCE',
  'MONTHLY_BUSINESS_MARKETING',
  'CAMPAIGN_PERFORMANCE',
  'CHANNEL_COMPARISON',
  'REVENUE_PROFITABILITY',
  'CUSTOMER_ACQUISITION',
  'EXPERIMENT_RESULTS',
  'EXECUTIVE_SUMMARY',
] as const;

export const AI_RECOMMENDATION_CATEGORIES = [
  'Budget Optimization',
  'Campaign Improvement',
  'Channel Strategy',
  'Lead Generation',
  'Conversion Improvement',
  'Funnel Optimization',
  'Profitability Improvement',
  'Experiment Suggestions',
  'Reporting Improvements',
] as const;

const datePresetSchema = z
  .enum([
    'today',
    'yesterday',
    'last_7_days',
    'last_30_days',
    'last_90_days',
    'this_month',
    'previous_month',
    'this_quarter',
    'this_year',
    'custom',
  ])
  .default('last_30_days');

export const aiChatSchema = z.object({
  workspaceId: z.string().uuid(),
  conversationId: z.string().uuid().optional().nullable(),
  businessId: z.string().uuid().optional().nullable(),
  preset: datePresetSchema,
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  message: z
    .string()
    .trim()
    .min(2, 'Question must be at least 2 characters')
    .max(2000, 'Question exceeds maximum allowed length (2000 chars)'),
});

export const createConversationSchema = z.object({
  workspaceId: z.string().uuid(),
  businessId: z.string().uuid().optional().nullable(),
  title: z.string().trim().min(1).max(160).default('New Marketing Analysis'),
  datePreset: datePresetSchema,
});

export const renameConversationSchema = z.object({
  title: z.string().trim().min(1).max(160),
});

export const aiScopeSchema = z.object({
  workspaceId: z.string().uuid(),
  businessId: z.string().uuid().optional().nullable(),
  preset: datePresetSchema,
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export const generateReportSchema = aiScopeSchema.extend({
  reportType: z.enum(AI_REPORT_TYPES),
});

export const reviewRecommendationSchema = z.object({
  status: z.nativeEnum(AIRecommendationStatus),
  notes: z.string().trim().max(1000).optional().nullable(),
});

// Structured AI Output Validation Schemas
export const aiChatStructuredOutputSchema = z.object({
  answer: z.string().min(1),
  observedFacts: z.array(z.string()).default([]),
  interpretations: z.array(z.string()).default([]),
  supportingMetrics: z
    .array(
      z.object({
        label: z.string(),
        value: z.coerce.string(),
      }),
    )
    .default([]),
  limitations: z.array(z.string()).default([]),
});

export const aiDiagnosisStructuredOutputSchema = z.object({
  summary: z.string().min(1),
  diagnoses: z.array(
    z.object({
      title: z.string(),
      observation: z.string(),
      supportingMetrics: z.string(),
      possibleExplanation: z.string(),
      confidenceLevel: z.enum(['High', 'Medium', 'Low', 'Insufficient Evidence']),
      suggestedInvestigation: z.string(),
      recommendedNextAction: z.string(),
    }),
  ),
});

export const aiRecommendationsStructuredOutputSchema = z.object({
  recommendations: z.array(
    z.object({
      category: z.string(),
      title: z.string(),
      description: z.string(),
      supportingEvidence: z.string(),
      expectedImpactDirection: z.string(),
      confidenceLevel: z.enum(['High', 'Medium', 'Low']),
      requiredAction: z.string(),
      potentialRisk: z.string(),
    }),
  ),
});

export const aiReportStructuredOutputSchema = z.object({
  title: z.string().min(1),
  executiveSummary: z.string().min(1),
  keyPerformanceIndicators: z
    .array(
      z.object({
        metric: z.string(),
        value: z.coerce.string(),
      }),
    )
    .default([]),
  importantChanges: z.array(z.string()).default([]),
  campaignInsights: z.array(z.string()).default([]),
  channelInsights: z.array(z.string()).default([]),
  profitabilityObservations: z.array(z.string()).default([]),
  identifiedRisks: z.array(z.string()).default([]),
  growthOpportunities: z.array(z.string()).default([]),
  recommendedActions: z.array(z.string()).default([]),
  dataLimitations: z.array(z.string()).default([]),
});
