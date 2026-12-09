import { ExperimentDecisionType, ExperimentStatus, Prisma } from '@prisma/client';
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
} from '../lib/errors';
import { prisma } from '../lib/prisma';
import {
  assertValidExperimentTransition,
  getAllowedNextExperimentStatuses,
  getExperimentStatusEventType,
} from './experiment-lifecycle';
import {
  calculateRequiredSampleSize,
  compareControlAndTreatment,
  type ExperimentPrimaryMetric,
  getVariantSampleSize,
  summarizeVariantMetrics,
  type VariantObservationTotals,
} from './experiment-statistics';
import { assertWorkspaceMembership } from './workspace.service';
import { assertCanCreateOrResumeExperiment } from './subscription.service';

const CRITICAL_DESIGN_FIELDS = [
  'hypothesis',
  'primaryMetric',
  'confidenceLevel',
  'channel',
  'experimentType',
  'startDate',
  'endDate',
] as const;

function serializeExperiment<
  T extends {
    startDate: Date;
    endDate: Date;
    minimumDetectableEffect: { toFixed(dp: number): string } | null;
  },
>(exp: T) {
  return {
    ...exp,
    startDate: exp.startDate.toISOString().slice(0, 10),
    endDate: exp.endDate.toISOString().slice(0, 10),
    minimumDetectableEffect: exp.minimumDetectableEffect
      ? exp.minimumDetectableEffect.toFixed(2)
      : null,
  };
}

function serializeVariant<
  T extends {
    budgetAllocation: { toFixed(dp: number): string };
    startDate: Date | null;
    endDate: Date | null;
  },
>(v: T) {
  return {
    ...v,
    budgetAllocation: v.budgetAllocation.toFixed(2),
    startDate: v.startDate ? v.startDate.toISOString().slice(0, 10) : null,
    endDate: v.endDate ? v.endDate.toISOString().slice(0, 10) : null,
  };
}

function serializeObservation<
  T extends {
    reportDate: Date;
    revenue: { toFixed(dp: number): string };
    spend: { toFixed(dp: number): string };
  },
>(o: T) {
  return {
    ...o,
    reportDate: o.reportDate.toISOString().slice(0, 10),
    revenue: o.revenue.toFixed(2),
    spend: o.spend.toFixed(2),
  };
}

export async function createExperiment(
  userId: string,
  input: {
    workspaceId: string;
    businessId: string;
    productId: string;
    campaignId?: string | null;
    name: string;
    description?: string | null;
    objective: string;
    hypothesis: string;
    primaryMetric: string;
    secondaryMetrics?: string[];
    startDate: string;
    endDate: string;
    targetAudience?: string | null;
    channel: string;
    experimentType: string;
    minimumSampleSize?: number | null;
    minimumDetectableEffect?: number | null;
    confidenceLevel: number;
    notes?: string | null;
  },
) {
  await assertWorkspaceMembership(userId, input.workspaceId);

  const business = await prisma.business.findUnique({
    where: { id: input.businessId },
    select: { id: true, workspaceId: true },
  });
  if (!business || business.workspaceId !== input.workspaceId) {
    throw new BadRequestError('Business does not belong to the authorized workspace');
  }

  const product = await prisma.product.findUnique({
    where: { id: input.productId },
    select: { id: true, businessId: true },
  });
  if (!product || product.businessId !== business.id) {
    throw new BadRequestError('Product/service does not belong to the selected business');
  }

  if (input.campaignId) {
    const campaign = await prisma.campaign.findUnique({
      where: { id: input.campaignId },
      select: { id: true, workspaceId: true, businessId: true },
    });
    if (
      !campaign ||
      campaign.workspaceId !== input.workspaceId ||
      campaign.businessId !== business.id
    ) {
      throw new BadRequestError(
        'Associated campaign does not belong to the selected business and workspace',
      );
    }
  }

  await assertCanCreateOrResumeExperiment(input.workspaceId);

  const created = await prisma.$transaction(async (tx) => {
    const exp = await tx.experiment.create({
      data: {
        workspaceId: input.workspaceId,
        businessId: input.businessId,
        productId: input.productId,
        campaignId: input.campaignId ?? null,
        name: input.name,
        description: input.description ?? null,
        objective: input.objective,
        hypothesis: input.hypothesis,
        primaryMetric: input.primaryMetric,
        secondaryMetrics: input.secondaryMetrics ?? [],
        startDate: new Date(`${input.startDate}T00:00:00.000Z`),
        endDate: new Date(`${input.endDate}T00:00:00.000Z`),
        targetAudience: input.targetAudience ?? null,
        channel: input.channel,
        experimentType: input.experimentType,
        minimumSampleSize: input.minimumSampleSize ?? null,
        minimumDetectableEffect:
          input.minimumDetectableEffect !== null &&
          input.minimumDetectableEffect !== undefined
            ? String(input.minimumDetectableEffect)
            : null,
        confidenceLevel: input.confidenceLevel,
        status: ExperimentStatus.DRAFT,
        notes: input.notes ?? null,
        variants: {
          create: [
            {
              name: 'Control — Variant A',
              isControl: true,
              channel: input.channel,
              description: 'Baseline control variant',
              budgetAllocation: '0',
            },
            {
              name: 'Treatment — Variant B',
              isControl: false,
              channel: input.channel,
              description: 'Challenger treatment variant',
              budgetAllocation: '0',
            },
          ],
        },
      },
      include: {
        variants: true,
        business: { select: { id: true, name: true, currency: true } },
        product: { select: { id: true, name: true } },
      },
    });

    await tx.experimentActivity.create({
      data: {
        experimentId: exp.id,
        workspaceId: input.workspaceId,
        actorId: userId,
        eventType: 'EXPERIMENT_CREATED',
        summary: `Experiment "${exp.name}" created with Control A and Treatment B`,
      },
    });

    return exp;
  });

  return {
    ...serializeExperiment(created),
    variants: created.variants.map(serializeVariant),
  };
}

export async function listExperiments(userId: string, workspaceId: string) {
  await assertWorkspaceMembership(userId, workspaceId);

  const items = await prisma.experiment.findMany({
    where: { workspaceId },
    include: {
      business: { select: { id: true, name: true, currency: true } },
      product: { select: { id: true, name: true } },
      _count: { select: { variants: true, observations: true, decisions: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 200,
  });

  return items.map(serializeExperiment);
}

export async function duplicateExperiment(userId: string, experimentId: string) {
  const existing = await prisma.experiment.findUnique({
    where: { id: experimentId },
    include: { variants: true },
  });
  if (!existing) throw new NotFoundError('Experiment not found');

  await assertWorkspaceMembership(userId, existing.workspaceId);

  const copy = await prisma.$transaction(async (tx) => {
    const exp = await tx.experiment.create({
      data: {
        workspaceId: existing.workspaceId,
        businessId: existing.businessId,
        productId: existing.productId,
        campaignId: existing.campaignId,
        name: `${existing.name} (Copy)`,
        description: existing.description,
        objective: existing.objective,
        hypothesis: existing.hypothesis,
        primaryMetric: existing.primaryMetric,
        secondaryMetrics: existing.secondaryMetrics ?? [],
        startDate: existing.startDate,
        endDate: existing.endDate,
        targetAudience: existing.targetAudience,
        channel: existing.channel,
        experimentType: existing.experimentType,
        minimumSampleSize: existing.minimumSampleSize,
        minimumDetectableEffect: existing.minimumDetectableEffect,
        confidenceLevel: existing.confidenceLevel,
        status: ExperimentStatus.DRAFT,
        notes: existing.notes,
        variants: {
          create: existing.variants.map((v) => ({
            name: v.name,
            isControl: v.isControl,
            description: v.description,
            hypothesis: v.hypothesis,
            channel: v.channel,
            creativeDescription: v.creativeDescription,
            landingPageUrl: v.landingPageUrl,
            budgetAllocation: v.budgetAllocation,
            targetAudience: v.targetAudience,
            startDate: v.startDate,
            endDate: v.endDate,
          })),
        },
      },
      include: { variants: true },
    });

    await tx.experimentActivity.create({
      data: {
        experimentId: exp.id,
        workspaceId: existing.workspaceId,
        actorId: userId,
        eventType: 'EXPERIMENT_DUPLICATED',
        summary: `Duplicated from "${existing.name}"`,
      },
    });

    return exp;
  });

  return {
    ...serializeExperiment(copy),
    variants: copy.variants.map(serializeVariant),
  };
}

export async function updateExperiment(
  userId: string,
  experimentId: string,
  input: Record<string, unknown>,
) {
  const existing = await prisma.experiment.findUnique({
    where: { id: experimentId },
  });
  if (!existing) throw new NotFoundError('Experiment not found');

  await assertWorkspaceMembership(userId, existing.workspaceId);

  const hasStarted =
    existing.status !== ExperimentStatus.DRAFT &&
    existing.status !== ExperimentStatus.SCHEDULED;

  const changedCritical: Array<{ field: string; prev: string; next: string }> = [];
  for (const field of CRITICAL_DESIGN_FIELDS) {
    if (input[field] === undefined) continue;
    const prevVal =
      field === 'startDate' || field === 'endDate'
        ? existing[field].toISOString().slice(0, 10)
        : String(existing[field]);
    const nextVal = String(input[field]);
    if (prevVal !== nextVal) {
      changedCritical.push({ field, prev: prevVal, next: nextVal });
    }
  }

  const amendmentReason = String(input.amendmentReason || '').trim();
  if (hasStarted && changedCritical.length > 0 && !amendmentReason) {
    throw new BadRequestError(
      'Editing critical experiment design fields after start requires an amendmentReason',
    );
  }

  const updated = await prisma.$transaction(async (tx) => {
    const saved = await tx.experiment.update({
      where: { id: experimentId },
      data: {
        ...(input.name !== undefined ? { name: String(input.name) } : {}),
        ...(input.description !== undefined
          ? { description: input.description ? String(input.description) : null }
          : {}),
        ...(input.objective !== undefined
          ? { objective: String(input.objective) }
          : {}),
        ...(input.hypothesis !== undefined
          ? { hypothesis: String(input.hypothesis) }
          : {}),
        ...(input.primaryMetric !== undefined
          ? { primaryMetric: String(input.primaryMetric) }
          : {}),
        ...(input.secondaryMetrics !== undefined
          ? { secondaryMetrics: input.secondaryMetrics as Prisma.InputJsonValue }
          : {}),
        ...(input.startDate !== undefined
          ? { startDate: new Date(`${String(input.startDate)}T00:00:00.000Z`) }
          : {}),
        ...(input.endDate !== undefined
          ? { endDate: new Date(`${String(input.endDate)}T00:00:00.000Z`) }
          : {}),
        ...(input.targetAudience !== undefined
          ? { targetAudience: input.targetAudience ? String(input.targetAudience) : null }
          : {}),
        ...(input.channel !== undefined ? { channel: String(input.channel) } : {}),
        ...(input.experimentType !== undefined
          ? { experimentType: String(input.experimentType) }
          : {}),
        ...(input.minimumSampleSize !== undefined
          ? {
              minimumSampleSize:
                input.minimumSampleSize !== null ? Number(input.minimumSampleSize) : null,
            }
          : {}),
        ...(input.minimumDetectableEffect !== undefined
          ? {
              minimumDetectableEffect:
                input.minimumDetectableEffect !== null
                  ? String(input.minimumDetectableEffect)
                  : null,
            }
          : {}),
        ...(input.confidenceLevel !== undefined
          ? { confidenceLevel: Number(input.confidenceLevel) }
          : {}),
        ...(input.notes !== undefined
          ? { notes: input.notes ? String(input.notes) : null }
          : {}),
      },
    });

    if (hasStarted && changedCritical.length > 0) {
      await tx.experimentAmendment.createMany({
        data: changedCritical.map((c) => ({
          experimentId,
          actorId: userId,
          fieldChanged: c.field,
          previousValue: c.prev,
          newValue: c.next,
          reason: amendmentReason,
        })),
      });
    }

    await tx.experimentActivity.create({
      data: {
        experimentId,
        workspaceId: existing.workspaceId,
        actorId: userId,
        eventType:
          hasStarted && changedCritical.length > 0
            ? 'EXPERIMENT_AMENDED'
            : 'EXPERIMENT_UPDATED',
        summary:
          hasStarted && changedCritical.length > 0
            ? `Experiment design amended (${changedCritical.map((c) => c.field).join(', ')}): ${amendmentReason}`
            : `Experiment "${saved.name}" updated`,
      },
    });

    return saved;
  });

  return serializeExperiment(updated);
}

export async function transitionExperimentStatus(
  userId: string,
  experimentId: string,
  toStatus: ExperimentStatus,
) {
  const existing = await prisma.experiment.findUnique({
    where: { id: experimentId },
  });
  if (!existing) throw new NotFoundError('Experiment not found');

  await assertWorkspaceMembership(userId, existing.workspaceId);
  assertValidExperimentTransition(existing.status, toStatus);

  const eventType = getExperimentStatusEventType(existing.status, toStatus);

  const updated = await prisma.$transaction(async (tx) => {
    const saved = await tx.experiment.update({
      where: { id: experimentId },
      data: { status: toStatus },
    });

    await tx.experimentActivity.create({
      data: {
        experimentId,
        workspaceId: existing.workspaceId,
        actorId: userId,
        eventType,
        summary: `Status transitioned from ${existing.status} to ${toStatus}`,
      },
    });

    return saved;
  });

  return serializeExperiment(updated);
}

export async function addVariant(
  userId: string,
  experimentId: string,
  input: {
    name: string;
    isControl: boolean;
    description?: string | null;
    hypothesis?: string | null;
    channel: string;
    creativeDescription?: string | null;
    landingPageUrl?: string | null;
    budgetAllocation: string;
    targetAudience?: string | null;
    startDate?: string | null;
    endDate?: string | null;
  },
) {
  const exp = await prisma.experiment.findUnique({
    where: { id: experimentId },
    include: { variants: { select: { id: true, name: true } } },
  });
  if (!exp) throw new NotFoundError('Experiment not found');
  await assertWorkspaceMembership(userId, exp.workspaceId);

  if (
    exp.status === ExperimentStatus.COMPLETED ||
    exp.status === ExperimentStatus.CANCELLED ||
    exp.status === ExperimentStatus.ARCHIVED
  ) {
    throw new BadRequestError(
      'Variants cannot be added to a completed, cancelled, or archived experiment',
    );
  }

  const normalizedName = input.name.trim().toLowerCase();
  if (exp.variants.some((v) => v.name.trim().toLowerCase() === normalizedName)) {
    throw new ConflictError(`A variant named "${input.name.trim()}" already exists in this experiment`);
  }

  const variant = await prisma.$transaction(async (tx) => {
    const created = await tx.experimentVariant.create({
      data: {
        experimentId,
        name: input.name,
        isControl: input.isControl,
        description: input.description ?? null,
        hypothesis: input.hypothesis ?? null,
        channel: input.channel,
        creativeDescription: input.creativeDescription ?? null,
        landingPageUrl: input.landingPageUrl || null,
        budgetAllocation: input.budgetAllocation,
        targetAudience: input.targetAudience ?? null,
        startDate: input.startDate ? new Date(`${input.startDate}T00:00:00.000Z`) : null,
        endDate: input.endDate ? new Date(`${input.endDate}T00:00:00.000Z`) : null,
      },
    });

    await tx.experimentActivity.create({
      data: {
        experimentId,
        workspaceId: exp.workspaceId,
        actorId: userId,
        eventType: 'VARIANT_ADDED',
        summary: `Added variant "${created.name}"`,
      },
    });

    return created;
  });

  return serializeVariant(variant);
}

export async function updateVariant(
  userId: string,
  experimentId: string,
  variantId: string,
  input: Record<string, unknown>,
) {
  const variant = await prisma.experimentVariant.findUnique({
    where: { id: variantId },
    include: {
      experiment: {
        select: {
          id: true,
          workspaceId: true,
          status: true,
          variants: { select: { id: true, name: true } },
        },
      },
    },
  });
  if (!variant || variant.experimentId !== experimentId) {
    throw new NotFoundError('Variant not found');
  }
  await assertWorkspaceMembership(userId, variant.experiment.workspaceId);

  const expStatus = variant.experiment.status;
  if (
    expStatus === ExperimentStatus.COMPLETED ||
    expStatus === ExperimentStatus.CANCELLED ||
    expStatus === ExperimentStatus.ARCHIVED
  ) {
    throw new BadRequestError(
      'Variants cannot be edited after an experiment is completed, cancelled, or archived',
    );
  }

  if (expStatus === ExperimentStatus.RUNNING || expStatus === ExperimentStatus.PAUSED) {
    if (
      (input.isControl !== undefined && Boolean(input.isControl) !== variant.isControl) ||
      (input.channel !== undefined && String(input.channel) !== variant.channel)
    ) {
      throw new BadRequestError(
        'Variant role and marketing channel cannot be changed while an experiment is running or paused',
      );
    }
  }

  if (input.name !== undefined) {
    const nextName = String(input.name).trim();
    const normalizedNext = nextName.toLowerCase();
    const dup = variant.experiment.variants.find(
      (v) => v.id !== variantId && v.name.trim().toLowerCase() === normalizedNext,
    );
    if (dup) {
      throw new ConflictError(`A variant named "${nextName}" already exists in this experiment`);
    }
  }

  const updated = await prisma.$transaction(async (tx) => {
    const saved = await tx.experimentVariant.update({
      where: { id: variantId },
      data: {
        ...(input.name !== undefined ? { name: String(input.name).trim() } : {}),
        ...(input.isControl !== undefined ? { isControl: Boolean(input.isControl) } : {}),
        ...(input.description !== undefined
          ? { description: input.description ? String(input.description) : null }
          : {}),
        ...(input.hypothesis !== undefined
          ? { hypothesis: input.hypothesis ? String(input.hypothesis) : null }
          : {}),
        ...(input.channel !== undefined ? { channel: String(input.channel) } : {}),
        ...(input.creativeDescription !== undefined
          ? {
              creativeDescription: input.creativeDescription
                ? String(input.creativeDescription)
                : null,
            }
          : {}),
        ...(input.landingPageUrl !== undefined
          ? { landingPageUrl: input.landingPageUrl ? String(input.landingPageUrl) : null }
          : {}),
        ...(input.budgetAllocation !== undefined
          ? { budgetAllocation: String(input.budgetAllocation) }
          : {}),
        ...(input.targetAudience !== undefined
          ? { targetAudience: input.targetAudience ? String(input.targetAudience) : null }
          : {}),
      },
    });

    await tx.experimentActivity.create({
      data: {
        experimentId,
        workspaceId: variant.experiment.workspaceId,
        actorId: userId,
        eventType: 'VARIANT_UPDATED',
        summary: `Updated variant "${saved.name}"`,
      },
    });

    return saved;
  });

  return serializeVariant(updated);
}

export async function removeVariant(
  userId: string,
  experimentId: string,
  variantId: string,
) {
  const variant = await prisma.experimentVariant.findUnique({
    where: { id: variantId },
    include: {
      experiment: {
        include: { _count: { select: { variants: true } } },
      },
    },
  });
  if (!variant || variant.experimentId !== experimentId) {
    throw new NotFoundError('Variant not found');
  }
  await assertWorkspaceMembership(userId, variant.experiment.workspaceId);

  if (
    variant.experiment.status !== ExperimentStatus.DRAFT &&
    variant.experiment.status !== ExperimentStatus.SCHEDULED
  ) {
    throw new BadRequestError(
      'Variants cannot be removed after the experiment has been activated',
    );
  }
  if (variant.experiment._count.variants <= 2) {
    throw new ConflictError('An experiment must retain at least 2 variants');
  }

  await prisma.experimentVariant.delete({ where: { id: variantId } });
}

function validateObservationConsistency(metrics: {
  impressions: number;
  clicks: number;
  visitors: number;
  conversions: number;
}) {
  if (metrics.clicks > metrics.impressions) {
    throw new BadRequestError('Clicks cannot exceed impressions');
  }
  const eligiblePopulation =
    metrics.visitors > 0
      ? metrics.visitors
      : metrics.clicks > 0
        ? metrics.clicks
        : metrics.impressions;
  if (metrics.conversions > eligiblePopulation) {
    throw new BadRequestError(
      'Conversions cannot exceed the eligible population (visitors, clicks, or impressions)',
    );
  }
}

export async function addObservation(
  userId: string,
  experimentId: string,
  input: {
    variantId: string;
    reportDate: string;
    source: 'MANUAL' | 'CSV_IMPORT';
    impressions: number;
    reach: number;
    clicks: number;
    visitors: number;
    leads: number;
    qualifiedLeads: number;
    customers: number;
    conversions: number;
    revenue: string;
    spend: string;
    notes?: string | null;
  },
) {
  const exp = await prisma.experiment.findUnique({
    where: { id: experimentId },
    include: { variants: { select: { id: true, name: true } } },
  });
  if (!exp) throw new NotFoundError('Experiment not found');
  await assertWorkspaceMembership(userId, exp.workspaceId);

  const variant = exp.variants.find((v) => v.id === input.variantId);
  if (!variant) {
    throw new BadRequestError('Variant does not belong to this experiment');
  }

  validateObservationConsistency({
    impressions: input.impressions,
    clicks: input.clicks,
    visitors: input.visitors,
    conversions: input.conversions,
  });

  const reportDateObj = new Date(`${input.reportDate}T00:00:00.000Z`);
  const dup = await prisma.experimentObservation.findUnique({
    where: {
      variantId_reportDate_source: {
        variantId: input.variantId,
        reportDate: reportDateObj,
        source: input.source,
      },
    },
  });
  if (dup) {
    throw new ConflictError(
      `An observation for ${variant.name} on ${input.reportDate} (${input.source}) already exists.`,
    );
  }

  const obs = await prisma.$transaction(async (tx) => {
    const created = await tx.experimentObservation.create({
      data: {
        experimentId,
        variantId: input.variantId,
        reportDate: reportDateObj,
        source: input.source,
        impressions: input.impressions,
        reach: input.reach,
        clicks: input.clicks,
        visitors: input.visitors,
        leads: input.leads,
        qualifiedLeads: input.qualifiedLeads,
        customers: input.customers,
        conversions: input.conversions,
        revenue: input.revenue,
        spend: input.spend,
        notes: input.notes ?? null,
      },
    });

    await tx.experimentActivity.create({
      data: {
        experimentId,
        workspaceId: exp.workspaceId,
        actorId: userId,
        eventType: 'OBSERVATION_RECORDED',
        summary: `Logged ${input.source} observation for "${variant.name}" on ${input.reportDate}`,
      },
    });

    return created;
  });

  return serializeObservation(obs);
}

export async function updateObservation(
  userId: string,
  experimentId: string,
  observationId: string,
  input: Record<string, unknown>,
) {
  const existing = await prisma.experimentObservation.findUnique({
    where: { id: observationId },
    include: {
      experiment: {
        select: {
          workspaceId: true,
          variants: { select: { id: true, name: true } },
        },
      },
    },
  });
  if (!existing || existing.experimentId !== experimentId) {
    throw new NotFoundError('Observation not found');
  }
  await assertWorkspaceMembership(userId, existing.experiment.workspaceId);

  const nextVariantId =
    input.variantId !== undefined ? String(input.variantId) : existing.variantId;
  const targetVariant = existing.experiment.variants.find((v) => v.id === nextVariantId);
  if (!targetVariant) {
    throw new BadRequestError('Variant does not belong to this experiment');
  }

  const nextReportDateStr =
    input.reportDate !== undefined
      ? String(input.reportDate)
      : existing.reportDate.toISOString().slice(0, 10);
  const nextReportDateObj = new Date(`${nextReportDateStr}T00:00:00.000Z`);

  const dup = await prisma.experimentObservation.findUnique({
    where: {
      variantId_reportDate_source: {
        variantId: nextVariantId,
        reportDate: nextReportDateObj,
        source: existing.source,
      },
    },
  });
  if (dup && dup.id !== observationId) {
    throw new ConflictError(
      `An observation for ${targetVariant.name} on ${nextReportDateStr} (${existing.source}) already exists.`,
    );
  }

  validateObservationConsistency({
    impressions:
      input.impressions !== undefined ? Number(input.impressions) : existing.impressions,
    clicks: input.clicks !== undefined ? Number(input.clicks) : existing.clicks,
    visitors: input.visitors !== undefined ? Number(input.visitors) : existing.visitors,
    conversions:
      input.conversions !== undefined ? Number(input.conversions) : existing.conversions,
  });

  const updated = await prisma.$transaction(async (tx) => {
    const saved = await tx.experimentObservation.update({
      where: { id: observationId },
      data: {
        ...(input.variantId !== undefined ? { variantId: nextVariantId } : {}),
        ...(input.reportDate !== undefined ? { reportDate: nextReportDateObj } : {}),
        ...(input.impressions !== undefined
          ? { impressions: Number(input.impressions) }
          : {}),
        ...(input.reach !== undefined ? { reach: Number(input.reach) } : {}),
        ...(input.clicks !== undefined ? { clicks: Number(input.clicks) } : {}),
        ...(input.visitors !== undefined ? { visitors: Number(input.visitors) } : {}),
        ...(input.leads !== undefined ? { leads: Number(input.leads) } : {}),
        ...(input.qualifiedLeads !== undefined
          ? { qualifiedLeads: Number(input.qualifiedLeads) }
          : {}),
        ...(input.customers !== undefined ? { customers: Number(input.customers) } : {}),
        ...(input.conversions !== undefined
          ? { conversions: Number(input.conversions) }
          : {}),
        ...(input.revenue !== undefined ? { revenue: String(input.revenue) } : {}),
        ...(input.spend !== undefined ? { spend: String(input.spend) } : {}),
        ...(input.notes !== undefined
          ? { notes: input.notes ? String(input.notes) : null }
          : {}),
      },
    });

    await tx.experimentActivity.create({
      data: {
        experimentId,
        workspaceId: existing.experiment.workspaceId,
        actorId: userId,
        eventType: 'OBSERVATION_UPDATED',
        summary: `Updated ${existing.source} observation for "${targetVariant.name}" on ${nextReportDateStr}`,
      },
    });

    return saved;
  });

  return serializeObservation(updated);
}

export async function deleteObservation(
  userId: string,
  experimentId: string,
  observationId: string,
) {
  const existing = await prisma.experimentObservation.findUnique({
    where: { id: observationId },
    include: {
      variant: { select: { name: true } },
      experiment: { select: { workspaceId: true } },
    },
  });
  if (!existing || existing.experimentId !== experimentId) {
    throw new NotFoundError('Observation not found');
  }
  await assertWorkspaceMembership(userId, existing.experiment.workspaceId);

  const dateStr = existing.reportDate.toISOString().slice(0, 10);

  await prisma.$transaction(async (tx) => {
    await tx.experimentObservation.delete({ where: { id: observationId } });
    await tx.experimentActivity.create({
      data: {
        experimentId,
        workspaceId: existing.experiment.workspaceId,
        actorId: userId,
        eventType: 'OBSERVATION_DELETED',
        summary: `Deleted ${existing.source} observation for "${existing.variant.name}" on ${dateStr}`,
      },
    });
  });
}

export async function getExperimentDetailAndResults(
  userId: string,
  experimentId: string,
) {
  const exp = await prisma.experiment.findUnique({
    where: { id: experimentId },
    include: {
      business: { select: { id: true, name: true, currency: true } },
      product: { select: { id: true, name: true, basicCost: true } },
      campaign: { select: { id: true, name: true } },
      variants: { orderBy: [{ isControl: 'desc' }, { createdAt: 'asc' }] },
      observations: { orderBy: { reportDate: 'asc' } },
      decisions: {
        include: { actor: { select: { id: true, name: true, email: true } } },
        orderBy: { decidedAt: 'desc' },
      },
      activities: {
        include: { actor: { select: { id: true, name: true, email: true } } },
        orderBy: { createdAt: 'desc' },
        take: 50,
      },
      amendments: {
        include: { actor: { select: { id: true, name: true, email: true } } },
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!exp) throw new NotFoundError('Experiment not found');
  await assertWorkspaceMembership(userId, exp.workspaceId);

  const primaryMetric = exp.primaryMetric as ExperimentPrimaryMetric;

  const variantTotals: VariantObservationTotals[] = exp.variants.map((v) => {
    const obsForVariant = exp.observations.filter((o) => o.variantId === v.id);
    const totals: VariantObservationTotals = {
      variantId: v.id,
      variantName: v.name,
      isControl: v.isControl,
      channel: v.channel,
      impressions: 0,
      reach: 0,
      clicks: 0,
      visitors: 0,
      leads: 0,
      qualifiedLeads: 0,
      customers: 0,
      conversions: 0,
      revenue: new Prisma.Decimal(0),
      spend: new Prisma.Decimal(0),
    };
    for (const o of obsForVariant) {
      totals.impressions += o.impressions;
      totals.reach += o.reach;
      totals.clicks += o.clicks;
      totals.visitors += o.visitors;
      totals.leads += o.leads;
      totals.qualifiedLeads += o.qualifiedLeads;
      totals.customers += o.customers;
      totals.conversions += o.conversions;
      totals.revenue = totals.revenue.plus(o.revenue);
      totals.spend = totals.spend.plus(o.spend);
    }
    return totals;
  });

  const variantSummaries = variantTotals.map((t) =>
    summarizeVariantMetrics(t, primaryMetric),
  );

  const control = variantTotals.find((v) => v.isControl) ?? variantTotals[0];
  const treatments = variantTotals.filter((v) => v.variantId !== control?.variantId);

  const comparisons =
    control && treatments.length > 0
      ? treatments.map((trt) =>
          compareControlAndTreatment({
            control,
            treatment: trt,
            primaryMetric,
            confidenceLevel: exp.confidenceLevel,
          }),
        )
      : [];

  const distinctChannels = new Set(exp.variants.map((v) => v.channel));
  const isObservationalComparison =
    distinctChannels.size > 1 || exp.experimentType === 'Channel Strategy Test';

  const observationalWarning = isObservationalComparison
    ? 'Observational Comparison Warning: Variants span different marketing channels or targeting structures without guaranteed randomization. Do not interpret results as causal proof.'
    : null;

  return {
    experiment: serializeExperiment(exp),
    allowedNextStatuses: getAllowedNextExperimentStatuses(exp.status),
    variants: exp.variants.map(serializeVariant),
    variantSummaries,
    comparisons,
    isObservationalComparison,
    observationalWarning,
    observations: exp.observations.map(serializeObservation),
    decisions: exp.decisions,
    activities: exp.activities,
    amendments: exp.amendments,
  };
}

export async function computeExperimentSampleSize(
  userId: string,
  experimentId: string,
  query: {
    baselineRatePct?: number;
    minimumDetectableEffectPct?: number;
    confidenceLevel?: number;
    powerPct?: number;
    dailyTrafficRate?: number;
  },
) {
  const detail = await getExperimentDetailAndResults(userId, experimentId);
  const currentSampleSize = detail.variantSummaries.reduce(
    (sum, v) =>
      sum +
      getVariantSampleSize(
        v,
        detail.experiment.primaryMetric as ExperimentPrimaryMetric,
      ),
    0,
  );

  const baseline = query.baselineRatePct ?? 5;
  const mde =
    query.minimumDetectableEffectPct ??
    (detail.experiment.minimumDetectableEffect
      ? Number(detail.experiment.minimumDetectableEffect)
      : 20);
  const confidenceLevel = query.confidenceLevel ?? detail.experiment.confidenceLevel;

  return calculateRequiredSampleSize({
    baselineRatePct: baseline,
    minimumDetectableEffectPct: mde,
    confidenceLevel,
    powerPct: query.powerPct ?? 80,
    variantCount: Math.max(2, detail.variants.length),
    currentSampleSize,
    dailyTrafficRate: query.dailyTrafficRate ?? null,
  });
}

export async function recordExperimentDecision(
  userId: string,
  experimentId: string,
  input: {
    decision: ExperimentDecisionType;
    explanation: string;
    supportingEvidence?: string | null;
    businessConsiderations?: string | null;
  },
) {
  const detail = await getExperimentDetailAndResults(userId, experimentId);

  const saved = await prisma.$transaction(async (tx) => {
    const decision = await tx.experimentDecision.create({
      data: {
        experimentId,
        decision: input.decision,
        actorId: userId,
        explanation: input.explanation,
        supportingEvidence: input.supportingEvidence ?? null,
        businessConsiderations: input.businessConsiderations ?? null,
        statisticalSnapshot: detail.comparisons as unknown as Prisma.InputJsonValue,
      },
    });

    await tx.experimentActivity.create({
      data: {
        experimentId,
        workspaceId: detail.experiment.workspaceId,
        actorId: userId,
        eventType: 'DECISION_RECORDED',
        summary: `Recorded experiment decision: ${input.decision}`,
      },
    });

    return decision;
  });

  return saved;
}

export async function getBatchedExperimentSummaries(
  workspaceId: string,
  options: {
    experimentIds?: string[];
    businessId?: string;
    take?: number;
  } = {},
) {
  const exps = await prisma.experiment.findMany({
    where: {
      workspaceId,
      ...(options.experimentIds ? { id: { in: options.experimentIds } } : {}),
      ...(options.businessId ? { businessId: options.businessId } : {}),
    },
    include: {
      business: { select: { id: true, name: true, currency: true } },
      product: { select: { id: true, name: true, basicCost: true } },
      campaign: { select: { id: true, name: true } },
      variants: { orderBy: [{ isControl: 'desc' }, { createdAt: 'asc' }] },
      observations: { orderBy: { reportDate: 'asc' } },
    },
    orderBy: { updatedAt: 'desc' },
    take: options.take ?? 50,
  });

  return exps.map((exp) => {
    const primaryMetric = exp.primaryMetric as ExperimentPrimaryMetric;
    const variantTotals: VariantObservationTotals[] = exp.variants.map((v) => {
      const obsForVariant = exp.observations.filter((o) => o.variantId === v.id);
      const totals: VariantObservationTotals = {
        variantId: v.id,
        variantName: v.name,
        isControl: v.isControl,
        channel: v.channel,
        impressions: 0,
        reach: 0,
        clicks: 0,
        visitors: 0,
        leads: 0,
        qualifiedLeads: 0,
        customers: 0,
        conversions: 0,
        revenue: new Prisma.Decimal(0),
        spend: new Prisma.Decimal(0),
      };
      for (const o of obsForVariant) {
        totals.impressions += o.impressions;
        totals.reach += o.reach;
        totals.clicks += o.clicks;
        totals.visitors += o.visitors;
        totals.leads += o.leads;
        totals.qualifiedLeads += o.qualifiedLeads;
        totals.customers += o.customers;
        totals.conversions += o.conversions;
        totals.revenue = totals.revenue.plus(o.revenue);
        totals.spend = totals.spend.plus(o.spend);
      }
      return totals;
    });

    const variantSummaries = variantTotals.map((t) =>
      summarizeVariantMetrics(t, primaryMetric),
    );
    const control = variantTotals.find((v) => v.isControl) ?? variantTotals[0];
    const treatments = variantTotals.filter((v) => v.variantId !== control?.variantId);
    const comparisons =
      control && treatments.length > 0
        ? treatments.map((trt) =>
            compareControlAndTreatment({
              control,
              treatment: trt,
              primaryMetric,
              confidenceLevel: exp.confidenceLevel,
            }),
          )
        : [];

    const distinctChannels = new Set(exp.variants.map((v) => v.channel));
    const isObservationalComparison =
      distinctChannels.size > 1 || exp.experimentType === 'Channel Strategy Test';

    return {
      experiment: serializeExperiment(exp),
      variantSummaries,
      comparisons,
      isObservationalComparison,
    };
  });
}

export async function compareWorkspaceExperiments(
  userId: string,
  workspaceId: string,
  experimentIds: string[],
) {
  await assertWorkspaceMembership(userId, workspaceId);

  if (experimentIds.length === 0) {
    return { experiments: [], compatibilityWarning: null };
  }

  const details = await getBatchedExperimentSummaries(workspaceId, {
    experimentIds,
    take: experimentIds.length,
  });

  const metrics = new Set(details.map((d) => d.experiment.primaryMetric));
  const types = new Set(details.map((d) => d.experiment.experimentType));
  const compatibilityWarning =
    metrics.size > 1 || types.size > 1
      ? 'Selected experiments use different primary metrics or experiment methodologies. Direct comparison is descriptive only.'
      : null;

  return {
    experiments: details.map((d) => {
      const totalSpend = d.variantSummaries.reduce(
        (s, v) => s + Number(v.spend),
        0,
      );
      const totalRevenue = d.variantSummaries.reduce(
        (s, v) => s + Number(v.revenue),
        0,
      );
      const totalVisitors = d.variantSummaries.reduce((s, v) => s + v.visitors, 0);
      const primaryComparison = d.comparisons[0] ?? null;
      return {
        experiment: d.experiment,
        totalSpend: totalSpend.toFixed(2),
        totalRevenue: totalRevenue.toFixed(2),
        totalVisitors,
        primaryComparison,
        isObservationalComparison: d.isObservationalComparison,
      };
    }),
    compatibilityWarning,
  };
}
