import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { validateBody, validateParams } from '../middleware/validate';
import {
  createWorkspace,
  getWorkspaceActivity,
  getWorkspaceById,
  listUserWorkspaces,
  updateWorkspace,
} from '../services/workspace.service';
import { uuidParamSchema } from '../validators/common';
import {
  createWorkspaceSchema,
  updateWorkspaceSchema,
} from '../validators/workspace.validator';

export const workspaceRouter = Router();

workspaceRouter.use(requireAuth);

workspaceRouter.get('/', async (req, res, next) => {
  try {
    const workspaces = await listUserWorkspaces(req.user!.id);
    res.status(200).json({ workspaces });
  } catch (error) {
    next(error);
  }
});

workspaceRouter.post('/', validateBody(createWorkspaceSchema), async (req, res, next) => {
  try {
    const workspace = await createWorkspace(req.user!.id, req.body);
    res.status(201).json({ workspace });
  } catch (error) {
    next(error);
  }
});

workspaceRouter.get('/:id', validateParams(uuidParamSchema), async (req, res, next) => {
  try {
    const workspace = await getWorkspaceById(req.user!.id, String(req.params.id));
    res.status(200).json({ workspace });
  } catch (error) {
    next(error);
  }
});

workspaceRouter.get(
  '/:id/activity',
  validateParams(uuidParamSchema),
  async (req, res, next) => {
    try {
      const data = await getWorkspaceActivity(req.user!.id, String(req.params.id));
      res.status(200).json(data);
    } catch (error) {
      next(error);
    }
  },
);

workspaceRouter.patch(
  '/:id',
  validateParams(uuidParamSchema),
  validateBody(updateWorkspaceSchema),
  async (req, res, next) => {
    try {
      const workspace = await updateWorkspace(req.user!.id, String(req.params.id), req.body);
      res.status(200).json({ workspace });
    } catch (error) {
      next(error);
    }
  },
);
