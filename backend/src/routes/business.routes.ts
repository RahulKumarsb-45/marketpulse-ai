import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { validateBody, validateParams } from '../middleware/validate';
import {
  createBusiness,
  deleteBusiness,
  getBusinessById,
  listBusinesses,
  updateBusiness,
} from '../services/business.service';
import {
  createBusinessSchema,
  updateBusinessSchema,
} from '../validators/business.validator';
import { uuidParamSchema, workspaceIdParamSchema } from '../validators/common';

export const workspaceBusinessRouter = Router({ mergeParams: true });
export const businessRouter = Router();

workspaceBusinessRouter.use(requireAuth);
businessRouter.use(requireAuth);

workspaceBusinessRouter.get(
  '/',
  validateParams(workspaceIdParamSchema),
  async (req, res, next) => {
    try {
      const businesses = await listBusinesses(req.user!.id, String(req.params.workspaceId));
      res.status(200).json({ businesses });
    } catch (error) {
      next(error);
    }
  },
);

workspaceBusinessRouter.post(
  '/',
  validateParams(workspaceIdParamSchema),
  validateBody(createBusinessSchema),
  async (req, res, next) => {
    try {
      const business = await createBusiness(
        req.user!.id,
        String(req.params.workspaceId),
        req.body,
      );
      res.status(201).json({ business });
    } catch (error) {
      next(error);
    }
  },
);

businessRouter.get('/:id', validateParams(uuidParamSchema), async (req, res, next) => {
  try {
    const business = await getBusinessById(req.user!.id, String(req.params.id));
    res.status(200).json({ business });
  } catch (error) {
    next(error);
  }
});

businessRouter.patch(
  '/:id',
  validateParams(uuidParamSchema),
  validateBody(updateBusinessSchema),
  async (req, res, next) => {
    try {
      const business = await updateBusiness(req.user!.id, String(req.params.id), req.body);
      res.status(200).json({ business });
    } catch (error) {
      next(error);
    }
  },
);

businessRouter.delete('/:id', validateParams(uuidParamSchema), async (req, res, next) => {
  try {
    await deleteBusiness(req.user!.id, String(req.params.id));
    res.status(200).json({ message: 'Business deleted successfully' });
  } catch (error) {
    next(error);
  }
});
