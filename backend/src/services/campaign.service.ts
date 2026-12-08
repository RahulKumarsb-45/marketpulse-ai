import { CampaignStatus, Prisma } from '@prisma/client';
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
} from '../lib/errors';
import { prisma } from '../lib/prisma';
import {
  assertValidStatusTransition,
  getAllowedNextStatuses,
  getEventTypeForStatusChange,
} from './campaign-lifecycle';
import {
  computeCampaignMetrics,
  findMissingReportDates,
} from './campaign-metrics';
import { assertWorkspaceMembership } from './workspace.service';

function serializeCampaign<
  T extends {
    totalBudget: { toFixed(dp: number): string };
    dailyBudget: { toFixed(dp: number): string } | null;
    startDate: Date;
    endDate: Date;
  },
>(campaign: T) {
  return {
    ...campaign,
    totalBudget: campaign.totalBudget.toFixed(2),
    dailyBudget: campaign.dailyBudget ? campaign.dailyBudget.toFixed(2) : null,
    startDate: campaign.startDate.toISOString().slice(0, 10),
    endDate: campaign.endDate.toISOString().slice(0, 10),
  };
}

function serializePerformanceRecord<
  T extends {
    reportDate: Date;
    revenue: { toFixed(dp: number): string };
    actualSpend: { toFixed(dp: number): string };
  },
>(record: T) {
  return {
    ...record,
    reportDate: record.reportDate.toISOString().slice(0, 10),
    revenue: record.revenue.toFixed(2),
    actualSpend: record.actualSpend.toFixed(2),
  };
}

export async function createCampaign(
  userId: string,
  input: {
    workspaceId: string;
    businessId: string;
    productId?: string | null;
    name: string;
    description?: string | null;
    objective: string;
    channel: string;
    campaignType: string;
    startDate: string;
    endDate: string;
    totalBudget: string;
    dailyBudget?: string | null;
    targetAudience?: string | null;
    targetLocation?: string | null;
    status: CampaignStatus;
    notes?: string | null;
  },
) {
  await assertWorkspaceMembership(userId, input.workspaceId);

  const business = await prisma.business.findUnique({
    where: { id: input.businessId },
    select: { id: true, workspaceId: true, currency: true },
  });

  if (!business || business.workspaceId !== input.workspaceId) {
    throw new BadRequestError(
      'Associated business does not belong to the authorized workspace',
    );
  }

  if (input.productId) {
    const product = await prisma.product.findUnique({
      where: { id: input.productId },
      select: { id: true, businessId: true },
    });
    if (!product || product.businessId !== business.id) {
      throw new BadRequestError(
        'Associated product/service does not belong to the selected business',
      );
    }
  }

  const campaign = await prisma.$transaction(async (tx) => {
    const created = await tx.campaign.create({
      data: {
        workspaceId: input.workspaceId,
        businessId: input.businessId,
        productId: input.productId ?? null,
        name: input.name,
        description: input.description ?? null,
        objective: input.objective,
        channel: input.channel,
        campaignType: input.campaignType,
        startDate: new Date(`${input.startDate}T00:00:00.000Z`),
        endDate: new Date(`${input.endDate}T00:00:00.000Z`),
        totalBudget: input.totalBudget,
        dailyBudget: input.dailyBudget ?? null,
        currency: business.currency,
        targetAudience: input.targetAudience ?? null,
        targetLocation: input.targetLocation ?? null,
        status: input.status,
        notes: input.notes ?? null,
      },
      include: {
        business: { select: { id: true, name: true } },
        product: { select: { id: true, name: true, basicCost: true } },
      },
    });

    await tx.campaignActivity.create({
      data: {
        campaignId: created.id,
        workspaceId: input.workspaceId,
        actorId: userId,
        eventType: 'CAMPAIGN_CREATED',
        summary: `Campaign "${created.name}" created in ${created.status} status`,
        metadata: {
          objective: created.objective,
          channel: created.channel,
          totalBudget: created.totalBudget.toFixed(2),
        },
      },
    });

    return created;
  });

  return serializeCampaign(campaign);
}

export async function listCampaigns(
  userId: string,
  workspaceId: string,
  filters: {
    search?: string;
    status?: CampaignStatus;
    businessId?: string;
    channel?: string;
    startDate?: string;
    endDate?: string;
    sortBy?: 'createdAt' | 'name' | 'totalBudget' | 'startDate';
    sortOrder?: 'asc' | 'desc';
    page?: number;
    pageSize?: number;
  },
) {
  await assertWorkspaceMembership(userId, workspaceId);

  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, filters.pageSize ?? 20));

  const where: Prisma.CampaignWhereInput = {
    workspaceId,
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.businessId ? { businessId: filters.businessId } : {}),
    ...(filters.channel ? { channel: filters.channel } : {}),
    ...(filters.search
      ? {
          OR: [
            { name: { contains: filters.search, mode: 'insensitive' } },
            { objective: { contains: filters.search, mode: 'insensitive' } },
          ],
        }
      : {}),
    ...(filters.startDate
      ? { endDate: { gte: new Date(`${filters.startDate}T00:00:00.000Z`) } }
      : {}),
    ...(filters.endDate
      ? { startDate: { lte: new Date(`${filters.endDate}T00:00:00.000Z`) } }
      : {}),
  };

  const sortField = filters.sortBy ?? 'createdAt';
  const sortOrder = filters.sortOrder ?? 'desc';

  const [total, items] = await Promise.all([
    prisma.campaign.count({ where }),
    prisma.campaign.findMany({
      where,
      include: {
        business: { select: { id: true, name: true } },
        product: { select: { id: true, name: true, basicCost: true } },
        performance: true,
      },
      orderBy: { [sortField]: sortOrder },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  const campaigns = items.map((item) => {
    const metrics = computeCampaignMetrics({
      totalBudget: item.totalBudget,
      unitProductCost: item.product?.basicCost ?? null,
      records: item.performance,
    });
    const { performance: _perf, ...rest } = item;
    return {
      ...serializeCampaign(rest),
      metrics,
    };
  });

  return {
    campaigns,
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    },
  };
}

export async function getCampaignById(userId: string, campaignId: string) {
  const campaign = await prisma.campaign.findUnique({
    where: { id: campaignId },
    include: {
      business: { select: { id: true, name: true, currency: true } },
      product: { select: { id: true, name: true, sellingPrice: true, basicCost: true } },
      performance: { orderBy: { reportDate: 'asc' } },
      activities: {
        include: { actor: { select: { id: true, name: true, email: true } } },
        orderBy: { createdAt: 'desc' },
        take: 50,
      },
    },
  });

  if (!campaign) {
    throw new NotFoundError('Campaign not found');
  }

  await assertWorkspaceMembership(userId, campaign.workspaceId);

  const metrics = computeCampaignMetrics({
    totalBudget: campaign.totalBudget,
    unitProductCost: campaign.product?.basicCost ?? null,
    records: campaign.performance,
  });

  const missingDates = findMissingReportDates(
    campaign.startDate,
    campaign.endDate,
    campaign.performance,
  );

  return {
    campaign: serializeCampaign(campaign),
    metrics,
    allowedNextStatuses: getAllowedNextStatuses(campaign.status),
    performance: campaign.performance.map(serializePerformanceRecord),
    missingDates,
    activities: campaign.activities,
  };
}

export async function updateCampaign(
  userId: string,
  campaignId: string,
  input: {
    productId?: string | null;
    name?: string;
    description?: string | null;
    objective?: string;
    channel?: string;
    campaignType?: string;
    startDate?: string;
    endDate?: string;
    totalBudget?: string;
    dailyBudget?: string | null;
    targetAudience?: string | null;
    targetLocation?: string | null;
    notes?: string | null;
  },
) {
  const existing = await prisma.campaign.findUnique({
    where: { id: campaignId },
  });

  if (!existing) {
    throw new NotFoundError('Campaign not found');
  }

  await assertWorkspaceMembership(userId, existing.workspaceId);

  if (input.productId) {
    const product = await prisma.product.findUnique({
      where: { id: input.productId },
      select: { id: true, businessId: true },
    });
    if (!product || product.businessId !== existing.businessId) {
      throw new BadRequestError(
        'Associated product/service does not belong to the campaign business',
      );
    }
  }

  const nextStartDate = input.startDate ?? existing.startDate.toISOString().slice(0, 10);
  const nextEndDate = input.endDate ?? existing.endDate.toISOString().slice(0, 10);
  if (nextEndDate < nextStartDate) {
    throw new BadRequestError('End date must be on or after start date');
  }

  const budgetChanged =
    input.totalBudget !== undefined &&
    input.totalBudget !== existing.totalBudget.toFixed(2);

  const updated = await prisma.$transaction(async (tx) => {
    const saved = await tx.campaign.update({
      where: { id: campaignId },
      data: {
        ...(input.productId !== undefined ? { productId: input.productId } : {}),
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.objective !== undefined ? { objective: input.objective } : {}),
        ...(input.channel !== undefined ? { channel: input.channel } : {}),
        ...(input.campaignType !== undefined ? { campaignType: input.campaignType } : {}),
        ...(input.startDate !== undefined
          ? { startDate: new Date(`${input.startDate}T00:00:00.000Z`) }
          : {}),
        ...(input.endDate !== undefined
          ? { endDate: new Date(`${input.endDate}T00:00:00.000Z`) }
          : {}),
        ...(input.totalBudget !== undefined ? { totalBudget: input.totalBudget } : {}),
        ...(input.dailyBudget !== undefined ? { dailyBudget: input.dailyBudget } : {}),
        ...(input.targetAudience !== undefined
          ? { targetAudience: input.targetAudience }
          : {}),
        ...(input.targetLocation !== undefined
          ? { targetLocation: input.targetLocation }
          : {}),
        ...(input.notes !== undefined ? { notes: input.notes } : {}),
      },
      include: {
        business: { select: { id: true, name: true } },
        product: { select: { id: true, name: true } },
      },
    });

    await tx.campaignActivity.create({
      data: {
        campaignId: saved.id,
        workspaceId: existing.workspaceId,
        actorId: userId,
        eventType: budgetChanged ? 'BUDGET_CHANGED' : 'CAMPAIGN_UPDATED',
        summary: budgetChanged
          ? `Campaign budget updated from ${existing.totalBudget.toFixed(2)} to ${saved.totalBudget.toFixed(2)}`
          : `Campaign "${saved.name}" details updated`,
      },
    });

    return saved;
  });

  return serializeCampaign(updated);
}

export async function transitionCampaignStatus(
  userId: string,
  campaignId: string,
  toStatus: CampaignStatus,
) {
  const existing = await prisma.campaign.findUnique({
    where: { id: campaignId },
  });

  if (!existing) {
    throw new NotFoundError('Campaign not found');
  }

  await assertWorkspaceMembership(userId, existing.workspaceId);
  assertValidStatusTransition(existing.status, toStatus);

  const eventType = getEventTypeForStatusChange(existing.status, toStatus);

  const updated = await prisma.$transaction(async (tx) => {
    const saved = await tx.campaign.update({
      where: { id: campaignId },
      data: { status: toStatus },
    });

    await tx.campaignActivity.create({
      data: {
        campaignId: saved.id,
        workspaceId: existing.workspaceId,
        actorId: userId,
        eventType,
        summary: `Status changed from ${existing.status} to ${toStatus}`,
        metadata: { fromStatus: existing.status, toStatus },
      },
    });

    return saved;
  });

  return serializeCampaign(updated);
}

export async function deleteCampaign(userId: string, campaignId: string) {
  const existing = await prisma.campaign.findUnique({
    where: { id: campaignId },
    include: { _count: { select: { performance: true } } },
  });

  if (!existing) {
    throw new NotFoundError('Campaign not found');
  }

  await assertWorkspaceMembership(userId, existing.workspaceId);

  if (existing._count.performance > 0) {
    throw new ConflictError(
      'Campaigns with historical performance records cannot be deleted. Archive the campaign instead.',
    );
  }

  await prisma.campaign.delete({ where: { id: campaignId } });
}

export async function listPerformanceRecords(
  userId: string,
  campaignId: string,
  range?: { startDate?: string; endDate?: string },
) {
  const campaign = await prisma.campaign.findUnique({
    where: { id: campaignId },
    include: { product: { select: { basicCost: true } } },
  });

  if (!campaign) {
    throw new NotFoundError('Campaign not found');
  }

  await assertWorkspaceMembership(userId, campaign.workspaceId);

  const where: Prisma.CampaignPerformanceWhereInput = {
    campaignId,
    ...(range?.startDate || range?.endDate
      ? {
          reportDate: {
            ...(range.startDate
              ? { gte: new Date(`${range.startDate}T00:00:00.000Z`) }
              : {}),
            ...(range.endDate
              ? { lte: new Date(`${range.endDate}T00:00:00.000Z`) }
              : {}),
          },
        }
      : {}),
  };

  const records = await prisma.campaignPerformance.findMany({
    where,
    orderBy: { reportDate: 'asc' },
  });

  const metrics = computeCampaignMetrics({
    totalBudget: campaign.totalBudget,
    unitProductCost: campaign.product?.basicCost ?? null,
    records,
  });

  return {
    records: records.map(serializePerformanceRecord),
    metrics,
  };
}

export async function addPerformanceRecord(
  userId: string,
  campaignId: string,
  input: {
    reportDate: string;
    source: 'MANUAL' | 'CSV_IMPORT';
    impressions: number;
    reach: number;
    clicks: number;
    websiteVisits: number;
    leads: number;
    qualifiedLeads: number;
    customers: number;
    conversions: number;
    revenue: string;
    actualSpend: string;
    notes?: string | null;
  },
) {
  const campaign = await prisma.campaign.findUnique({
    where: { id: campaignId },
    select: { id: true, workspaceId: true },
  });

  if (!campaign) {
    throw new NotFoundError('Campaign not found');
  }

  await assertWorkspaceMembership(userId, campaign.workspaceId);

  const reportDateObj = new Date(`${input.reportDate}T00:00:00.000Z`);
  const duplicate = await prisma.campaignPerformance.findUnique({
    where: {
      campaignId_reportDate_source: {
        campaignId,
        reportDate: reportDateObj,
        source: input.source,
      },
    },
  });

  if (duplicate) {
    throw new ConflictError(
      `A ${input.source} performance record already exists for ${input.reportDate}. Edit the existing record instead.`,
    );
  }

  const created = await prisma.$transaction(async (tx) => {
    const rec = await tx.campaignPerformance.create({
      data: {
        campaignId,
        reportDate: reportDateObj,
        source: input.source,
        impressions: input.impressions,
        reach: input.reach,
        clicks: input.clicks,
        websiteVisits: input.websiteVisits,
        leads: input.leads,
        qualifiedLeads: input.qualifiedLeads,
        customers: input.customers,
        conversions: input.conversions,
        revenue: input.revenue,
        actualSpend: input.actualSpend,
        notes: input.notes ?? null,
      },
    });

    await tx.campaignActivity.create({
      data: {
        campaignId,
        workspaceId: campaign.workspaceId,
        actorId: userId,
        eventType: 'PERFORMANCE_RECORD_ADDED',
        summary: `Added ${input.source} performance record for ${input.reportDate}`,
      },
    });

    return rec;
  });

  return serializePerformanceRecord(created);
}

export async function updatePerformanceRecord(
  userId: string,
  campaignId: string,
  recordId: string,
  input: Partial<{
    impressions: number;
    reach: number;
    clicks: number;
    websiteVisits: number;
    leads: number;
    qualifiedLeads: number;
    customers: number;
    conversions: number;
    revenue: string;
    actualSpend: string;
    notes: string | null;
  }>,
) {
  const existing = await prisma.campaignPerformance.findUnique({
    where: { id: recordId },
    include: { campaign: { select: { id: true, workspaceId: true } } },
  });

  if (!existing || existing.campaignId !== campaignId) {
    throw new NotFoundError('Performance record not found');
  }

  await assertWorkspaceMembership(userId, existing.campaign.workspaceId);

  const updated = await prisma.$transaction(async (tx) => {
    const rec = await tx.campaignPerformance.update({
      where: { id: recordId },
      data: {
        ...(input.impressions !== undefined ? { impressions: input.impressions } : {}),
        ...(input.reach !== undefined ? { reach: input.reach } : {}),
        ...(input.clicks !== undefined ? { clicks: input.clicks } : {}),
        ...(input.websiteVisits !== undefined
          ? { websiteVisits: input.websiteVisits }
          : {}),
        ...(input.leads !== undefined ? { leads: input.leads } : {}),
        ...(input.qualifiedLeads !== undefined
          ? { qualifiedLeads: input.qualifiedLeads }
          : {}),
        ...(input.customers !== undefined ? { customers: input.customers } : {}),
        ...(input.conversions !== undefined ? { conversions: input.conversions } : {}),
        ...(input.revenue !== undefined ? { revenue: input.revenue } : {}),
        ...(input.actualSpend !== undefined ? { actualSpend: input.actualSpend } : {}),
        ...(input.notes !== undefined ? { notes: input.notes } : {}),
      },
    });

    await tx.campaignActivity.create({
      data: {
        campaignId,
        workspaceId: existing.campaign.workspaceId,
        actorId: userId,
        eventType: 'PERFORMANCE_RECORD_UPDATED',
        summary: `Updated performance record for ${existing.reportDate.toISOString().slice(0, 10)}`,
      },
    });

    return rec;
  });

  return serializePerformanceRecord(updated);
}

export async function compareCampaigns(
  userId: string,
  workspaceId: string,
  params: { campaignIds: string[]; startDate?: string; endDate?: string },
) {
  await assertWorkspaceMembership(userId, workspaceId);

  if (params.campaignIds.length === 0) {
    return { campaigns: [], periodCompatibilityWarning: null };
  }

  const campaigns = await prisma.campaign.findMany({
    where: {
      workspaceId,
      id: { in: params.campaignIds },
    },
    include: {
      business: { select: { id: true, name: true } },
      product: { select: { id: true, name: true, basicCost: true } },
      performance: {
        where:
          params.startDate || params.endDate
            ? {
                reportDate: {
                  ...(params.startDate
                    ? { gte: new Date(`${params.startDate}T00:00:00.000Z`) }
                    : {}),
                  ...(params.endDate
                    ? { lte: new Date(`${params.endDate}T00:00:00.000Z`) }
                    : {}),
                },
              }
            : undefined,
      },
    },
  });

  const periodSignatures = new Set(
    campaigns.map(
      (c) => `${c.startDate.toISOString().slice(0, 10)}:${c.endDate.toISOString().slice(0, 10)}`,
    ),
  );

  const periodCompatibilityWarning =
    periodSignatures.size > 1 && !params.startDate && !params.endDate
      ? 'Selected campaigns have different start/end dates. Apply a date range filter to compare performance over an aligned reporting window.'
      : null;

  const compared = campaigns.map((c) => {
    const metrics = computeCampaignMetrics({
      totalBudget: c.totalBudget,
      unitProductCost: c.product?.basicCost ?? null,
      records: c.performance,
    });
    const { performance: _perf, ...rest } = c;
    return {
      ...serializeCampaign(rest),
      metrics,
      recordCount: c.performance.length,
    };
  });

  return {
    campaigns: compared,
    periodCompatibilityWarning,
  };
}
