import { WorkspaceType } from '@prisma/client';
import { z } from 'zod';

export const createWorkspaceSchema = z.object({
  name: z.string().trim().min(2, 'Workspace name must be at least 2 characters').max(100),
  type: z.nativeEnum(WorkspaceType).default(WorkspaceType.INDIVIDUAL),
  description: z.string().trim().max(500).optional().nullable(),
});

export const updateWorkspaceSchema = z.object({
  name: z.string().trim().min(2, 'Workspace name must be at least 2 characters').max(100).optional(),
  type: z.nativeEnum(WorkspaceType).optional(),
  description: z.string().trim().max(500).optional().nullable(),
});
