import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';

export interface AuditLogInput {
  actorId: string;
  workspaceId?: string | null;
  action:
    | 'WORKSPACE_CREATED'
    | 'WORKSPACE_UPDATED'
    | 'BUSINESS_CREATED'
    | 'BUSINESS_UPDATED'
    | 'BUSINESS_DELETED'
    | 'PRODUCT_CREATED'
    | 'PRODUCT_UPDATED'
    | 'PRODUCT_DELETED';
  targetType: 'Workspace' | 'Business' | 'Product';
  targetId: string;
  metadata?: Prisma.InputJsonValue;
}

export async function recordAuditLog(input: AuditLogInput): Promise<void> {
  await prisma.auditLog.create({
    data: {
      actorId: input.actorId,
      workspaceId: input.workspaceId ?? null,
      action: input.action,
      targetType: input.targetType,
      targetId: input.targetId,
      metadata: input.metadata ?? undefined,
    },
  });
}
