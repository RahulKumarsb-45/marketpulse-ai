import { WorkspaceRole } from '@prisma/client';
import { ConflictError, NotFoundError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import { recordAuditLog } from './audit.service';
import { assertCanCreateBusiness } from './subscription.service';
import { assertWorkspaceMembership } from './workspace.service';

export async function listBusinesses(userId: string, workspaceId: string) {
  await assertWorkspaceMembership(userId, workspaceId);

  return prisma.business.findMany({
    where: { workspaceId },
    include: {
      _count: { select: { products: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 200,
  });
}

export async function createBusiness(
  userId: string,
  workspaceId: string,
  input: {
    name: string;
    industry: string;
    description?: string | null;
    country: string;
    currency: string;
    timezone: string;
  },
) {
  await assertWorkspaceMembership(userId, workspaceId, [
    WorkspaceRole.OWNER,
    WorkspaceRole.ADMIN,
    WorkspaceRole.MEMBER,
  ]);

  await assertCanCreateBusiness(workspaceId);

  const business = await prisma.business.create({
    data: {
      workspaceId,
      name: input.name,
      industry: input.industry,
      description: input.description ?? null,
      country: input.country,
      currency: input.currency,
      timezone: input.timezone,
    },
    include: {
      _count: { select: { products: true } },
    },
  });

  await recordAuditLog({
    actorId: userId,
    workspaceId,
    action: 'BUSINESS_CREATED',
    targetType: 'Business',
    targetId: business.id,
    metadata: { name: business.name, industry: business.industry, currency: business.currency },
  });

  return business;
}

export async function getBusinessById(userId: string, businessId: string) {
  const business = await prisma.business.findUnique({
    where: { id: businessId },
    include: {
      _count: { select: { products: true } },
    },
  });

  if (!business) {
    throw new NotFoundError('Business not found');
  }

  await assertWorkspaceMembership(userId, business.workspaceId);

  return business;
}

export async function updateBusiness(
  userId: string,
  businessId: string,
  input: {
    name?: string;
    industry?: string;
    description?: string | null;
    country?: string;
    currency?: string;
    timezone?: string;
  },
) {
  const existing = await prisma.business.findUnique({
    where: { id: businessId },
    select: { id: true, workspaceId: true },
  });

  if (!existing) {
    throw new NotFoundError('Business not found');
  }

  await assertWorkspaceMembership(userId, existing.workspaceId);

  const updated = await prisma.business.update({
    where: { id: businessId },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.industry !== undefined ? { industry: input.industry } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.country !== undefined ? { country: input.country } : {}),
      ...(input.currency !== undefined ? { currency: input.currency } : {}),
      ...(input.timezone !== undefined ? { timezone: input.timezone } : {}),
    },
    include: {
      _count: { select: { products: true } },
    },
  });

  await recordAuditLog({
    actorId: userId,
    workspaceId: existing.workspaceId,
    action: 'BUSINESS_UPDATED',
    targetType: 'Business',
    targetId: updated.id,
    metadata: { name: updated.name },
  });

  return updated;
}

export async function deleteBusiness(userId: string, businessId: string) {
  const existing = await prisma.business.findUnique({
    where: { id: businessId },
    include: { _count: { select: { products: true } } },
  });

  if (!existing) {
    throw new NotFoundError('Business not found');
  }

  await assertWorkspaceMembership(userId, existing.workspaceId, [
    WorkspaceRole.OWNER,
    WorkspaceRole.ADMIN,
  ]);

  if (existing._count.products > 0) {
    throw new ConflictError(
      'Cannot delete a business that still has products or services. Please remove them first.',
    );
  }

  await prisma.business.delete({
    where: { id: businessId },
  });

  await recordAuditLog({
    actorId: userId,
    workspaceId: existing.workspaceId,
    action: 'BUSINESS_DELETED',
    targetType: 'Business',
    targetId: existing.id,
    metadata: { name: existing.name },
  });
}
