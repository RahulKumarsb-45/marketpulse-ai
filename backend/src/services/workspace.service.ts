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
