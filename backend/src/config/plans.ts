import { SubscriptionPlanCode } from '@prisma/client';
import { prisma } from '../lib/prisma';

export interface PlanFeatureDefinition {
  featureKey: string;
  featureName: string;
  accessLevel: string;
  description: string;
  sortOrder: number;
}

export interface PlanDefinition {
  code: SubscriptionPlanCode;
  name: string;
  description: string;
  monthlyPriceInr: number;
  annualPriceInr: number;
  annualDiscountPct: number;
  gstInclusive: boolean;
  gstRatePct: number;
  recommended: boolean;
  ctaLabel: string;
  limits: {
    maxBusinesses: number | null;
    aiDailyLimit: number;
    monthlyExportLimit: number;
    maxActiveExperiments: number | null;
  };
  features: PlanFeatureDefinition[];
}

export const PLAN_DEFINITIONS: Record<SubscriptionPlanCode, PlanDefinition> = {
  FREE: {
    code: SubscriptionPlanCode.FREE,
    name: 'Free',
    description:
      'Essential marketing KPIs, basic campaign tracking, and simulator access for solo founders.',
    monthlyPriceInr: 0,
    annualPriceInr: 0,
    annualDiscountPct: 0,
    gstInclusive: false,
    gstRatePct: 18,
    recommended: false,
    ctaLabel: 'Get Started Free',
    limits: {
      maxBusinesses: 1,
      aiDailyLimit: 3,
      monthlyExportLimit: 5,
      maxActiveExperiments: 1,
    },
    features: [
      {
        featureKey: 'dashboard',
        featureName: 'Dashboard',
        accessLevel: 'Basic',
        description: 'Basic dashboard and business KPIs',
        sortOrder: 1,
      },
      {
        featureKey: 'businessProfiles',
        featureName: 'Business Profiles',
        accessLevel: '1 profile',
        description: '1 business profile & 1 active business analytics profile',
        sortOrder: 2,
      },
      {
        featureKey: 'campaignAnalytics',
        featureName: 'Campaign Analytics',
        accessLevel: 'Basic',
        description: 'Basic CTR, CPC, CPM, ROAS and ROI calculations',
        sortOrder: 3,
      },
      {
        featureKey: 'analyticsBi',
        featureName: 'Analytics & BI',
        accessLevel: 'Limited',
        description: 'Core overview metrics and standard date filters',
        sortOrder: 4,
      },
      {
        featureKey: 'simulator',
        featureName: 'Marketing Simulator',
        accessLevel: 'Basic',
        description: 'Basic multi-channel investment simulator',
        sortOrder: 5,
      },
      {
        featureKey: 'budgetAllocation',
        featureName: 'Budget Allocation',
        accessLevel: 'Basic',
        description: 'Manual channel budget allocation',
        sortOrder: 6,
      },
      {
        featureKey: 'aiAnalyst',
        featureName: 'AI Analyst',
        accessLevel: 'Limited (3/day)',
        description: 'Up to 3 AI Analyst requests per day',
        sortOrder: 7,
      },
      {
        featureKey: 'experimentLab',
        featureName: 'Experiment Lab',
        accessLevel: 'Limited (1 active)',
        description: '1 active A/B experiment at a time',
        sortOrder: 8,
      },
      {
        featureKey: 'exports',
        featureName: 'PDF / CSV Exports',
        accessLevel: 'Limited (5/month)',
        description: 'Up to 5 report exports per month',
        sortOrder: 9,
      },
      {
        featureKey: 'campaignComparison',
        featureName: 'Campaign Comparison',
        accessLevel: 'Limited',
        description: 'Side-by-side basic campaign comparison',
        sortOrder: 10,
      },
      {
        featureKey: 'howItsCalculated',
        featureName: 'How It’s Calculated',
        accessLevel: 'Full',
        description: 'Complete access to formulas, methodology & definitions',
        sortOrder: 11,
      },
      {
        featureKey: 'support',
        featureName: 'Support',
        accessLevel: 'Basic',
        description: 'Community / basic support',
        sortOrder: 12,
      },
    ],
  },
  PRO: {
    code: SubscriptionPlanCode.PRO,
    name: 'Pro',
    description:
      'Complete analytics, A/B experimentation, and enhanced AI insights for growing marketing teams.',
    monthlyPriceInr: 499,
    annualPriceInr: 4790, // 20% annual discount: 499 * 12 * 0.80 = 4790.4 -> 4790
    annualDiscountPct: 20,
    gstInclusive: false,
    gstRatePct: 18,
    recommended: true,
    ctaLabel: 'Upgrade to Pro',
    limits: {
      maxBusinesses: 4,
      aiDailyLimit: 50,
      monthlyExportLimit: 100,
      maxActiveExperiments: 10,
    },
    features: [
      {
        featureKey: 'dashboard',
        featureName: 'Dashboard',
        accessLevel: 'Advanced',
        description: 'Advanced multi-business dashboards & period comparisons',
        sortOrder: 1,
      },
      {
        featureKey: 'businessProfiles',
        featureName: 'Business Profiles',
        accessLevel: 'Up to 4',
        description: 'Manage up to 4 business profiles',
        sortOrder: 2,
      },
      {
        featureKey: 'campaignAnalytics',
        featureName: 'Campaign Analytics',
        accessLevel: 'Advanced',
        description: 'Full standard campaign calculations & performance alerts',
        sortOrder: 3,
      },
      {
        featureKey: 'analyticsBi',
        featureName: 'Analytics & BI',
        accessLevel: 'Full',
        description: 'Full CAC, CPL, ROI, ROAS, funnel & profitability BI',
        sortOrder: 4,
      },
      {
        featureKey: 'simulator',
        featureName: 'Marketing Simulator',
        accessLevel: 'Full',
        description: 'Full multi-scenario simulator & comparison',
        sortOrder: 5,
      },
      {
        featureKey: 'budgetAllocation',
        featureName: 'Budget Allocation',
        accessLevel: 'Full',
        description: 'Budget Allocation Assistant with marginal ROAS optimization',
        sortOrder: 6,
      },
      {
        featureKey: 'aiAnalyst',
        featureName: 'AI Analyst',
        accessLevel: 'Enhanced (50/day)',
        description: 'Up to 50 AI Analyst requests per day',
        sortOrder: 7,
      },
      {
        featureKey: 'experimentLab',
        featureName: 'Experiment Lab',
        accessLevel: 'Full (10 active)',
        description: 'Up to 10 active experiments with Z-test & power calculator',
        sortOrder: 8,
      },
      {
        featureKey: 'exports',
        featureName: 'PDF / CSV Exports',
        accessLevel: 'Full (100/month)',
        description: 'Up to 100 PDF and CSV exports per month',
        sortOrder: 9,
      },
      {
        featureKey: 'campaignComparison',
        featureName: 'Campaign Comparison',
        accessLevel: 'Full',
        description: 'Full multi-campaign intelligence & delta comparison',
        sortOrder: 10,
      },
      {
        featureKey: 'howItsCalculated',
        featureName: 'How It’s Calculated',
        accessLevel: 'Full',
        description: 'Complete access to formulas, methodology & definitions',
        sortOrder: 11,
      },
      {
        featureKey: 'support',
        featureName: 'Support',
        accessLevel: 'Priority email',
        description: 'Priority email support',
        sortOrder: 12,
      },
    ],
  },
  MAX: {
    code: SubscriptionPlanCode.MAX,
    name: 'Max',
    description:
      'High-scale capacity for agencies and multi-brand operators, subject to fair-use limits.',
    monthlyPriceInr: 1499,
    annualPriceInr: 14390, // 20% annual discount: 1499 * 12 * 0.80 = 14390.4 -> 14390
    annualDiscountPct: 20,
    gstInclusive: false,
    gstRatePct: 18,
    recommended: false,
    ctaLabel: 'Get Max',
    limits: {
      maxBusinesses: null,
      aiDailyLimit: 200,
      monthlyExportLimit: 500,
      maxActiveExperiments: null,
    },
    features: [
      {
        featureKey: 'dashboard',
        featureName: 'Dashboard',
        accessLevel: 'Full',
        description: 'Full cross-business executive intelligence',
        sortOrder: 1,
      },
      {
        featureKey: 'businessProfiles',
        featureName: 'Business Profiles',
        accessLevel: 'Unlimited',
        description: 'Unlimited business profiles',
        sortOrder: 2,
      },
      {
        featureKey: 'campaignAnalytics',
        featureName: 'Campaign Analytics',
        accessLevel: 'Full',
        description: 'Unlimited campaign analytics, subject to fair-use limits',
        sortOrder: 3,
      },
      {
        featureKey: 'analyticsBi',
        featureName: 'Analytics & BI',
        accessLevel: 'Full',
        description: 'Full Analytics & BI + advanced business comparisons',
        sortOrder: 4,
      },
      {
        featureKey: 'simulator',
        featureName: 'Marketing Simulator',
        accessLevel: 'Advanced',
        description: 'Advanced multi-channel simulation & scenario modeling',
        sortOrder: 5,
      },
      {
        featureKey: 'budgetAllocation',
        featureName: 'Budget Allocation',
        accessLevel: 'Advanced',
        description: 'Full Budget Allocation Assistant across all channels',
        sortOrder: 6,
      },
      {
        featureKey: 'aiAnalyst',
        featureName: 'AI Analyst',
        accessLevel: 'Highest (200/day fair-use)',
        description: 'Up to 200 AI Analyst requests/day (subject to server quota)',
        sortOrder: 7,
      },
      {
        featureKey: 'experimentLab',
        featureName: 'Experiment Lab',
        accessLevel: 'Full (Fair-use)',
        description: 'Unlimited experiments subject to fair-use policy',
        sortOrder: 8,
      },
      {
        featureKey: 'exports',
        featureName: 'PDF / CSV Exports',
        accessLevel: 'Full (500/month)',
        description: 'Up to 500 report exports per month',
        sortOrder: 9,
      },
      {
        featureKey: 'campaignComparison',
        featureName: 'Campaign Comparison',
        accessLevel: 'Full',
        description: 'Full campaign & cross-business comparisons',
        sortOrder: 10,
      },
      {
        featureKey: 'howItsCalculated',
        featureName: 'How It’s Calculated',
        accessLevel: 'Full',
        description: 'Complete access to formulas, methodology & definitions',
        sortOrder: 11,
      },
      {
        featureKey: 'support',
        featureName: 'Support',
        accessLevel: 'Priority + Early Access',
        description: 'Priority support & early access to selected new features',
        sortOrder: 12,
      },
    ],
  },
};

export const PAYMENT_GATEWAY_STATUS = {
  configured: false,
  provider: null as string | null,
  recommendedFutureProvider: 'Razorpay (India)',
  message:
    'Online billing is not configured yet. No payment gateway credentials are active.',
};

let plansSeededPromise: Promise<void> | null = null;

export async function ensurePlansSeeded(): Promise<void> {
  if (!plansSeededPromise) {
    plansSeededPromise = (async () => {
      for (const def of Object.values(PLAN_DEFINITIONS)) {
        const plan = await prisma.subscriptionPlan.upsert({
          where: { code: def.code },
          update: {
            name: def.name,
            description: def.description,
            monthlyPriceInr: def.monthlyPriceInr,
            annualPriceInr: def.annualPriceInr,
            annualDiscountPct: def.annualDiscountPct,
            gstInclusive: def.gstInclusive,
            gstRatePct: def.gstRatePct,
            maxBusinesses: def.limits.maxBusinesses,
            aiDailyLimit: def.limits.aiDailyLimit,
            monthlyExportLimit: def.limits.monthlyExportLimit,
            maxActiveExperiments: def.limits.maxActiveExperiments,
            isActive: true,
          },
          create: {
            code: def.code,
            name: def.name,
            description: def.description,
            monthlyPriceInr: def.monthlyPriceInr,
            annualPriceInr: def.annualPriceInr,
            annualDiscountPct: def.annualDiscountPct,
            gstInclusive: def.gstInclusive,
            gstRatePct: def.gstRatePct,
            maxBusinesses: def.limits.maxBusinesses,
            aiDailyLimit: def.limits.aiDailyLimit,
            monthlyExportLimit: def.limits.monthlyExportLimit,
            maxActiveExperiments: def.limits.maxActiveExperiments,
            isActive: true,
          },
        });

        for (const feat of def.features) {
          await prisma.planFeature.upsert({
            where: {
              planId_featureKey: {
                planId: plan.id,
                featureKey: feat.featureKey,
              },
            },
            update: {
              featureName: feat.featureName,
              accessLevel: feat.accessLevel,
              description: feat.description,
              sortOrder: feat.sortOrder,
            },
            create: {
              planId: plan.id,
              featureKey: feat.featureKey,
              featureName: feat.featureName,
              accessLevel: feat.accessLevel,
              description: feat.description,
              sortOrder: feat.sortOrder,
            },
          });
        }
      }
    })().catch((err) => {
      plansSeededPromise = null;
      throw err;
    });
  }
  return plansSeededPromise;
}
