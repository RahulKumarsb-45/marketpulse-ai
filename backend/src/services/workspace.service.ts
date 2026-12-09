import { WorkspaceRole, WorkspaceType } from '@prisma/client';
import { ForbiddenError, NotFoundError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import { recordAuditLog } from './audit.service';

export async function assertWorkspaceMembership(
  userId: string,
  workspaceId: string,
  allowedRoles?: WorkspaceRole[],
) {
  const membership = await prisma.workspaceMember.findUnique({
    where: {
      workspaceId_userId: {
        workspaceId,
        userId,
      },
    },
    select: {
      role: true,
      workspaceId: true,
      userId: true,
    },
  });

  if (!membership) {
    throw new ForbiddenError('You do not have access to this workspace');
  }

  if (allowedRoles && !allowedRoles.includes(membership.role)) {
    throw new ForbiddenError('Insufficient workspace permissions');
  }

  return membership;
}

export async function listUserWorkspaces(userId: string) {
  const memberships = await prisma.workspaceMember.findMany({
    where: { userId },
    include: {
      workspace: {
        include: {
          owner: { select: { id: true, name: true, email: true } },
          _count: { select: { businesses: true, members: true } },
        },
      },
    },
    orderBy: { workspace: { createdAt: 'asc' } },
  });

  return memberships.map((m) => ({
    ...m.workspace,
    role: m.role,
  }));
}

export async function createWorkspace(
  userId: string,
  input: { name: string; type: WorkspaceType; description?: string | null },
) {
  const workspace = await prisma.workspace.create({
    data: {
      name: input.name,
      type: input.type,
      description: input.description ?? null,
      ownerId: userId,
      members: {
        create: {
          userId,
          role: WorkspaceRole.OWNER,
        },
      },
    },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      _count: { select: { businesses: true, members: true } },
    },
  });

  await recordAuditLog({
    actorId: userId,
    workspaceId: workspace.id,
    action: 'WORKSPACE_CREATED',
    targetType: 'Workspace',
    targetId: workspace.id,
    metadata: { name: workspace.name, type: workspace.type },
  });

  return {
    ...workspace,
    role: WorkspaceRole.OWNER,
  };
}

export async function getWorkspaceById(userId: string, workspaceId: string) {
  const membership = await assertWorkspaceMembership(userId, workspaceId);

  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      members: {
        include: {
          user: { select: { id: true, name: true, email: true } },
        },
        orderBy: { createdAt: 'asc' },
      },
      _count: { select: { businesses: true, members: true } },
    },
  });

  if (!workspace) {
    throw new NotFoundError('Workspace not found');
  }

  return {
    ...workspace,
    role: membership.role,
  };
}

export async function updateWorkspace(
  userId: string,
  workspaceId: string,
  input: { name?: string; type?: WorkspaceType; description?: string | null },
) {
  await assertWorkspaceMembership(userId, workspaceId, [
    WorkspaceRole.OWNER,
    WorkspaceRole.ADMIN,
  ]);

  const workspace = await prisma.workspace.update({
    where: { id: workspaceId },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.type !== undefined ? { type: input.type } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
    },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      _count: { select: { businesses: true, members: true } },
    },
  });

  await recordAuditLog({
    actorId: userId,
    workspaceId: workspace.id,
    action: 'WORKSPACE_UPDATED',
    targetType: 'Workspace',
    targetId: workspace.id,
    metadata: { name: workspace.name, type: workspace.type },
  });

  return workspace;
}

export async function getWorkspaceActivity(userId: string, workspaceId: string) {
  await assertWorkspaceMembership(userId, workspaceId);

  const [auditLogs, campaignEvents, experimentEvents] = await Promise.all([
    prisma.auditLog.findMany({
      where: { workspaceId },
      orderBy: { createdAt: 'desc' },
      take: 10,
      select: {
        id: true,
        action: true,
        targetType: true,
        targetId: true,
        metadata: true,
        createdAt: true,
      },
    }),
    prisma.campaignActivity.findMany({
      where: { campaign: { workspaceId } },
      orderBy: { createdAt: 'desc' },
      take: 10,
      select: {
        id: true,
        eventType: true,
        summary: true,
        createdAt: true,
        campaign: { select: { id: true, name: true } },
      },
    }),
    prisma.experimentActivity.findMany({
      where: { experiment: { workspaceId } },
      orderBy: { createdAt: 'desc' },
      take: 10,
      select: {
        id: true,
        eventType: true,
        summary: true,
        createdAt: true,
        experiment: { select: { id: true, name: true } },
      },
    }),
  ]);

  const items = [
    ...auditLogs.map((a) => {
      const meta = (a.metadata ?? {}) as Record<string, unknown>;
      const label = typeof meta.name === 'string' ? meta.name : a.targetType;
      const href =
        a.targetType === 'Business' && a.action !== 'BUSINESS_DELETED'
          ? `/businesses/${a.targetId}`
          : a.targetType === 'Workspace'
            ? '/workspaces'
            : '/businesses';
      return {
        id: `audit-${a.id}`,
        title: a.action.replace(/_/g, ' '),
        description: `${a.targetType}: ${label}`,
        entityType: a.targetType,
        href,
        createdAt: a.createdAt.toISOString(),
      };
    }),
    ...campaignEvents.map((c) => ({
      id: `camp-${c.id}`,
      title: c.eventType.replace(/_/g, ' '),
      description: `${c.campaign.name} — ${c.summary}`,
      entityType: 'Campaign',
      href: `/campaigns/${c.campaign.id}`,
      createdAt: c.createdAt.toISOString(),
    })),
    ...experimentEvents.map((e) => ({
      id: `exp-${e.id}`,
      title: e.eventType.replace(/_/g, ' '),
      description: `${e.experiment.name} — ${e.summary}`,
      entityType: 'Experiment',
      href: `/experiments/${e.experiment.id}`,
      createdAt: e.createdAt.toISOString(),
    })),
  ]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 12);

  return { activities: items };
}
