import {
  BillingPeriod,
  ExperimentStatus,
  SubscriptionPlanCode,
  SubscriptionStatus,
} from '@prisma/client';
import {
  ensurePlansSeeded,
  PAYMENT_GATEWAY_STATUS,
  PLAN_DEFINITIONS,
} from '../config/plans';
import { AppError, NotFoundError } from '../lib/errors';
import { prisma } from '../lib/prisma';

export class PlanLimitError extends AppError {
  constructor(
    message: string,
    details: {
      planCode: SubscriptionPlanCode;
      limitType: string;
      currentUsage: number;
      limit: number;
      upgradeUrl: string;
    },
  ) {
    super(message, 403, 'PLAN_LIMIT_REACHED', details);
  }
}

function getMonthPeriodKey(date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function getStartOfUtcDay(date = new Date()): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export async function getPublicPlans() {
  await ensurePlansSeeded();
  const plans = await prisma.subscriptionPlan.findMany({
    where: { isActive: true },
    include: {
      features: {
        orderBy: { sortOrder: 'asc' },
      },
    },
    orderBy: { monthlyPriceInr: 'asc' },
  });

  return {
    currency: 'INR',
    gstNote:
      'All displayed paid plan prices are exclusive of 18% GST. Final payable amount includes 18% GST where applicable.',
    billingModel: {
      gstInclusive: false,
      gstRatePct: 18,
      annualDiscountPct: 20,
    },
    paymentGateway: PAYMENT_GATEWAY_STATUS,
    plans: plans.map((p) => {
      const def = PLAN_DEFINITIONS[p.code];
      return {
        ...p,
        recommended: def.recommended,
        ctaLabel: def.ctaLabel,
      };
    }),
  };
}

export async function ensureUserSubscription(userId: string) {
  await ensurePlansSeeded();

  const existing = await prisma.userSubscription.findUnique({
    where: { userId },
    include: { plan: true },
  });
  if (existing) {
    return existing;
  }

  const freePlan = await prisma.subscriptionPlan.findUnique({
    where: { code: SubscriptionPlanCode.FREE },
  });
  if (!freePlan) {
    throw new NotFoundError('Default FREE subscription plan not found');
  }

  return prisma.userSubscription.upsert({
    where: { userId },
    update: {},
    create: {
      userId,
      planId: freePlan.id,
      planCode: SubscriptionPlanCode.FREE,
      billingPeriod: BillingPeriod.MONTHLY,
      status: SubscriptionStatus.ACTIVE,
      currentPeriodStart: new Date(),
      currentPeriodEnd: null,
      cancelAtPeriodEnd: false,
    },
    include: { plan: true },
  });
}

export async function getUserSubscriptionSummary(userId: string) {
  const sub = await ensureUserSubscription(userId);
  const monthKey = getMonthPeriodKey();
  const startOfDay = getStartOfUtcDay();

  const [businessesCount, activeExperimentsCount, aiTodayCount, exportUsage] =
    await Promise.all([
      prisma.business.count({
        where: { workspace: { ownerId: userId } },
      }),
      prisma.experiment.count({
        where: {
          workspace: { ownerId: userId },
          status: {
            in: [
              ExperimentStatus.DRAFT,
              ExperimentStatus.RUNNING,
              ExperimentStatus.PAUSED,
            ],
          },
        },
      }),
      prisma.aIUsageRecord.count({
        where: {
          userId,
          status: 'SUCCESS',
          createdAt: { gte: startOfDay },
        },
      }),
      prisma.usageRecord.findUnique({
        where: {
          userId_usageType_periodKey: {
            userId,
            usageType: 'REPORT_EXPORT',
            periodKey: monthKey,
          },
        },
      }),
    ]);

  const exportsThisMonth = exportUsage?.count ?? 0;

  return {
    subscription: {
      id: sub.id,
      planCode: sub.planCode,
      planName: sub.plan.name,
      description: sub.plan.description,
      billingPeriod: sub.billingPeriod,
      status: sub.status,
      currentPeriodStart: sub.currentPeriodStart,
      currentPeriodEnd: sub.currentPeriodEnd,
      cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
      monthlyPriceInr: sub.plan.monthlyPriceInr,
      annualPriceInr: sub.plan.annualPriceInr,
      gstInclusive: sub.plan.gstInclusive,
      gstRatePct: sub.plan.gstRatePct,
    },
    limits: {
      maxBusinesses: sub.plan.maxBusinesses,
      aiDailyLimit: sub.plan.aiDailyLimit,
      monthlyExportLimit: sub.plan.monthlyExportLimit,
      maxActiveExperiments: sub.plan.maxActiveExperiments,
    },
    usage: {
      businesses: businessesCount,
      aiRequestsToday: aiTodayCount,
      exportsThisMonth,
      activeExperiments: activeExperimentsCount,
    },
    remaining: {
      businesses:
        sub.plan.maxBusinesses !== null
          ? Math.max(0, sub.plan.maxBusinesses - businessesCount)
          : null,
      aiRequestsToday: Math.max(0, sub.plan.aiDailyLimit - aiTodayCount),
      exportsThisMonth: Math.max(0, sub.plan.monthlyExportLimit - exportsThisMonth),
      activeExperiments:
        sub.plan.maxActiveExperiments !== null
          ? Math.max(0, sub.plan.maxActiveExperiments - activeExperimentsCount)
          : null,
    },
    paymentGateway: PAYMENT_GATEWAY_STATUS,
  };
}

export async function assertCanCreateBusiness(workspaceId: string) {
  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    select: { ownerId: true },
  });
  if (!workspace) {
    throw new NotFoundError('Workspace not found');
  }

  const sub = await ensureUserSubscription(workspace.ownerId);
  if (sub.plan.maxBusinesses === null) {
    return;
  }

  const currentCount = await prisma.business.count({
    where: { workspace: { ownerId: workspace.ownerId } },
  });

  if (currentCount >= sub.plan.maxBusinesses) {
    const nextPlan =
      sub.planCode === SubscriptionPlanCode.FREE
        ? 'Upgrade to Pro to manage up to 4 business profiles.'
        : 'Upgrade to Max for unlimited business profiles.';
    throw new PlanLimitError(
      `You have reached the ${sub.plan.name} plan business limit (${sub.plan.maxBusinesses}). ${nextPlan}`,
      {
        planCode: sub.planCode,
        limitType: 'BUSINESS_PROFILES',
        currentUsage: currentCount,
        limit: sub.plan.maxBusinesses,
        upgradeUrl: '/pricing',
      },
    );
  }
}

export async function assertCanCreateOrResumeExperiment(workspaceId: string) {
  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    select: { ownerId: true },
  });
  if (!workspace) {
    throw new NotFoundError('Workspace not found');
  }

  const sub = await ensureUserSubscription(workspace.ownerId);
  if (sub.plan.maxActiveExperiments === null) {
    return;
  }

  const activeCount = await prisma.experiment.count({
    where: {
      workspace: { ownerId: workspace.ownerId },
      status: {
        in: [
          ExperimentStatus.DRAFT,
          ExperimentStatus.RUNNING,
          ExperimentStatus.PAUSED,
        ],
      },
    },
  });

  if (activeCount >= sub.plan.maxActiveExperiments) {
    throw new PlanLimitError(
      `You have reached the ${sub.plan.name} plan active experiment limit (${sub.plan.maxActiveExperiments}). Upgrade your plan on /pricing for higher experiment capacity.`,
      {
        planCode: sub.planCode,
        limitType: 'ACTIVE_EXPERIMENTS',
        currentUsage: activeCount,
        limit: sub.plan.maxActiveExperiments,
        upgradeUrl: '/pricing',
      },
    );
  }
}

export async function getWorkspaceOwnerAiDailyLimit(workspaceId: string): Promise<{
  planCode: SubscriptionPlanCode;
  planName: string;
  aiDailyLimit: number;
}> {
  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    select: { ownerId: true },
  });
  if (!workspace) {
    throw new NotFoundError('Workspace not found');
  }
  const sub = await ensureUserSubscription(workspace.ownerId);
  return {
    planCode: sub.planCode,
    planName: sub.plan.name,
    aiDailyLimit: sub.plan.aiDailyLimit,
  };
}

export async function consumeReportExportQuota(userId: string) {
  const sub = await ensureUserSubscription(userId);
  const periodKey = getMonthPeriodKey();

  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`${userId}:REPORT_EXPORT:${periodKey}`}))`;
    const existing = await tx.usageRecord.findUnique({
      where: {
        userId_usageType_periodKey: {
          userId,
          usageType: 'REPORT_EXPORT',
          periodKey,
        },
      },
    });

    const currentCount = existing?.count ?? 0;
    if (currentCount >= sub.plan.monthlyExportLimit) {
      throw new PlanLimitError(
        `You have reached the ${sub.plan.name} plan monthly export limit (${sub.plan.monthlyExportLimit}). Upgrade on /pricing for more exports.`,
        {
          planCode: sub.planCode,
          limitType: 'MONTHLY_EXPORTS',
          currentUsage: currentCount,
          limit: sub.plan.monthlyExportLimit,
          upgradeUrl: '/pricing',
        },
      );
    }

    await tx.usageRecord.upsert({
      where: {
        userId_usageType_periodKey: {
          userId,
          usageType: 'REPORT_EXPORT',
          periodKey,
        },
      },
      update: { count: { increment: 1 } },
      create: {
        userId,
        usageType: 'REPORT_EXPORT',
        periodKey,
        count: 1,
      },
    });
  });
}

/**
 * Internal/admin-only plan assignment helper.
 * Never exposed to public or self-service user HTTP routes without payment verification.
 */
export async function assignUserPlanAdmin(
  userId: string,
  planCode: SubscriptionPlanCode,
  billingPeriod: BillingPeriod = BillingPeriod.MONTHLY,
) {
  await ensurePlansSeeded();
  const plan = await prisma.subscriptionPlan.findUnique({
    where: { code: planCode },
  });
  if (!plan) {
    throw new NotFoundError(`Plan ${planCode} not found`);
  }

  return prisma.userSubscription.upsert({
    where: { userId },
    update: {
      planId: plan.id,
      planCode: plan.code,
      billingPeriod,
      status: SubscriptionStatus.ACTIVE,
      currentPeriodStart: new Date(),
      cancelAtPeriodEnd: false,
    },
    create: {
      userId,
      planId: plan.id,
      planCode: plan.code,
      billingPeriod,
      status: SubscriptionStatus.ACTIVE,
      currentPeriodStart: new Date(),
      cancelAtPeriodEnd: false,
    },
    include: { plan: true },
  });
}
