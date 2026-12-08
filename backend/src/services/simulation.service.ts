import { Prisma } from '@prisma/client';
import { ForbiddenError, NotFoundError, UnauthorizedError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import {
  type ChannelAssumptionInput,
  runMarketingSimulation,
  type ScenarioMultiplierInput,
} from './simulation-engine';
import { assertWorkspaceMembership } from './workspace.service';

export interface CreateSimulationInput {
  workspaceId?: string | null;
  businessName?: string | null;
  businessCategory: string;
  businessLocation?: string | null;
  productName: string;
  sellingPrice: string;
  productCost: string;
  currency: string;
  totalBudget: string;
  campaignDuration: string;
  targetAudience?: string | null;
  channels: ChannelAssumptionInput[];
  scenarios?: ScenarioMultiplierInput[];
}

function serializeSimulation<
  T extends {
    sellingPrice: { toFixed(dp: number): string };
    productCost: { toFixed(dp: number): string };
    totalBudget: { toFixed(dp: number): string };
    allocations?: Array<{
      allocatedBudget: { toFixed(dp: number): string };
      estimatedCpc: { toFixed(dp: number): string } | null;
      estimatedVisits: { toFixed(dp: number): string } | null;
      leadConversionRatePct: { toFixed(dp: number): string };
      leadToCustomerRatePct: { toFixed(dp: number): string };
    }>;
    scenarios?: Array<{
      cpcMultiplier: { toFixed(dp: number): string };
      trafficMultiplier: { toFixed(dp: number): string };
      conversionMultiplier: { toFixed(dp: number): string };
    }>;
  },
>(sim: T) {
  return {
    ...sim,
    sellingPrice: sim.sellingPrice.toFixed(2),
    productCost: sim.productCost.toFixed(2),
    totalBudget: sim.totalBudget.toFixed(2),
    ...(sim.allocations
      ? {
          allocations: sim.allocations.map((a) => ({
            ...a,
            allocatedBudget: a.allocatedBudget.toFixed(2),
            estimatedCpc: a.estimatedCpc ? a.estimatedCpc.toFixed(2) : null,
            estimatedVisits: a.estimatedVisits ? a.estimatedVisits.toFixed(2) : null,
            leadConversionRatePct: a.leadConversionRatePct.toFixed(2),
            leadToCustomerRatePct: a.leadToCustomerRatePct.toFixed(2),
          })),
        }
      : {}),
    ...(sim.scenarios
      ? {
          scenarios: sim.scenarios.map((s) => ({
            ...s,
            cpcMultiplier: s.cpcMultiplier.toFixed(2),
            trafficMultiplier: s.trafficMultiplier.toFixed(2),
            conversionMultiplier: s.conversionMultiplier.toFixed(2),
          })),
        }
      : {}),
  };
}

export async function createAndSaveSimulation(
  input: CreateSimulationInput,
  actorUserId?: string,
) {
  if (input.workspaceId) {
    if (!actorUserId) {
      throw new UnauthorizedError(
        'Authentication required to save a simulation to a workspace',
      );
    }
    await assertWorkspaceMembership(actorUserId, input.workspaceId);
  }

  const output = runMarketingSimulation({
    sellingPrice: input.sellingPrice,
    productCost: input.productCost,
    totalBudget: input.totalBudget,
    channels: input.channels,
    scenarios: input.scenarios,
  });

  const saved = await prisma.marketingSimulation.create({
    data: {
      workspaceId: input.workspaceId ?? null,
      businessName: input.businessName ?? null,
      businessCategory: input.businessCategory,
      businessLocation: input.businessLocation ?? null,
      productName: input.productName,
      sellingPrice: input.sellingPrice,
      productCost: input.productCost,
      currency: input.currency,
      totalBudget: input.totalBudget,
      campaignDuration: input.campaignDuration,
      targetAudience: input.targetAudience ?? null,
      resultsJson: output as unknown as Prisma.InputJsonValue,
      allocations: {
        create: input.channels.map((ch) => ({
          channelCode: ch.channelCode,
          channelName: ch.channelName,
          calculationModel: ch.calculationModel,
          allocatedBudget: String(ch.allocatedBudget),
          estimatedCpc:
            ch.estimatedCpc !== undefined && ch.estimatedCpc !== null && ch.estimatedCpc !== ''
              ? String(ch.estimatedCpc)
              : null,
          estimatedVisits:
            ch.estimatedVisits !== undefined &&
            ch.estimatedVisits !== null &&
            ch.estimatedVisits !== ''
              ? String(ch.estimatedVisits)
              : null,
          leadConversionRatePct: String(ch.leadConversionRatePct),
          leadToCustomerRatePct: String(ch.leadToCustomerRatePct),
        })),
      },
      scenarios: {
        create: output.scenarios.map((sc) => ({
          key: sc.key,
          label: sc.label,
          cpcMultiplier: sc.cpcMultiplier,
          trafficMultiplier: sc.trafficMultiplier,
          conversionMultiplier: sc.conversionMultiplier,
          summaryJson: sc.summary as unknown as Prisma.InputJsonValue,
        })),
      },
    },
    include: {
      allocations: true,
      scenarios: true,
    },
  });

  return serializeSimulation(saved);
}

export async function getSimulationById(id: string, actorUserId?: string) {
  const sim = await prisma.marketingSimulation.findUnique({
    where: { id },
    include: { allocations: true, scenarios: true },
  });

  if (!sim) {
    throw new NotFoundError('Simulation not found');
  }

  if (sim.workspaceId) {
    if (!actorUserId) {
      throw new UnauthorizedError('Authentication required to view workspace simulation');
    }
    await assertWorkspaceMembership(actorUserId, sim.workspaceId);
  }

  return serializeSimulation(sim);
}

export async function getPublicSimulationByShareToken(shareToken: string) {
  const sim = await prisma.marketingSimulation.findUnique({
    where: { shareToken },
    include: { allocations: true, scenarios: true },
  });

  if (!sim) {
    throw new NotFoundError('Shared simulation not found');
  }

  // Never expose private workspace simulations via public share token
  if (sim.workspaceId) {
    throw new ForbiddenError('Workspace simulations cannot be accessed publicly');
  }

  return serializeSimulation(sim);
}
