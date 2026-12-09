import { Router } from 'express';
import { BadRequestError } from '../lib/errors';
import { requireAuth } from '../middleware/auth';
import { validateBody, validateParams } from '../middleware/validate';
import {
  addObservation,
  addVariant,
  compareWorkspaceExperiments,
  computeExperimentSampleSize,
  createExperiment,
  deleteObservation,
  duplicateExperiment,
  getExperimentDetailAndResults,
  listExperiments,
  recordExperimentDecision,
  removeVariant,
  transitionExperimentStatus,
  updateExperiment,
  updateObservation,
  updateVariant,
} from '../services/experiment.service';
import {
  createDecisionSchema,
  createExperimentSchema,
  createObservationSchema,
  createVariantSchema,
  experimentIdParamSchema,
  experimentObservationParamSchema,
  experimentStatusSchema,
  experimentVariantParamSchema,
  updateExperimentSchema,
  updateObservationSchema,
  updateVariantSchema,
} from '../validators/experiment.validator';

export const experimentRouter = Router();

experimentRouter.use(requireAuth);

experimentRouter.get('/', async (req, res, next) => {
  try {
    const workspaceId = String(req.query.workspaceId || '');
    if (!workspaceId) {
      throw new BadRequestError('workspaceId query parameter is required');
    }
    const experiments = await listExperiments(req.user!.id, workspaceId);
    res.status(200).json({ experiments });
  } catch (error) {
    next(error);
  }
});

experimentRouter.get('/compare', async (req, res, next) => {
  try {
    const workspaceId = String(req.query.workspaceId || '');
    if (!workspaceId) {
      throw new BadRequestError('workspaceId query parameter is required');
    }
    const ids = String(req.query.experimentIds || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const result = await compareWorkspaceExperiments(req.user!.id, workspaceId, ids);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
});

experimentRouter.post('/', validateBody(createExperimentSchema), async (req, res, next) => {
  try {
    const experiment = await createExperiment(req.user!.id, req.body);
    res.status(201).json({ experiment });
  } catch (error) {
    next(error);
  }
});

experimentRouter.get(
  '/:experimentId',
  validateParams(experimentIdParamSchema),
  async (req, res, next) => {
    try {
      const detail = await getExperimentDetailAndResults(
        req.user!.id,
        String(req.params.experimentId),
      );
      res.status(200).json(detail);
    } catch (error) {
      next(error);
    }
  },
);

experimentRouter.patch(
  '/:experimentId',
  validateParams(experimentIdParamSchema),
  validateBody(updateExperimentSchema),
  async (req, res, next) => {
    try {
      const experiment = await updateExperiment(
        req.user!.id,
        String(req.params.experimentId),
        req.body,
      );
      res.status(200).json({ experiment });
    } catch (error) {
      next(error);
    }
  },
);

experimentRouter.post(
  '/:experimentId/duplicate',
  validateParams(experimentIdParamSchema),
  async (req, res, next) => {
    try {
      const experiment = await duplicateExperiment(
        req.user!.id,
        String(req.params.experimentId),
      );
      res.status(201).json({ experiment });
    } catch (error) {
      next(error);
    }
  },
);

experimentRouter.post(
  '/:experimentId/status',
  validateParams(experimentIdParamSchema),
  validateBody(experimentStatusSchema),
  async (req, res, next) => {
    try {
      const experiment = await transitionExperimentStatus(
        req.user!.id,
        String(req.params.experimentId),
        req.body.status,
      );
      res.status(200).json({ experiment });
    } catch (error) {
      next(error);
    }
  },
);

experimentRouter.post(
  '/:experimentId/variants',
  validateParams(experimentIdParamSchema),
  validateBody(createVariantSchema),
  async (req, res, next) => {
    try {
      const variant = await addVariant(
        req.user!.id,
        String(req.params.experimentId),
        req.body,
      );
      res.status(201).json({ variant });
    } catch (error) {
      next(error);
    }
  },
);

experimentRouter.patch(
  '/:experimentId/variants/:variantId',
  validateParams(experimentVariantParamSchema),
  validateBody(updateVariantSchema),
  async (req, res, next) => {
    try {
      const variant = await updateVariant(
        req.user!.id,
        String(req.params.experimentId),
        String(req.params.variantId),
        req.body,
      );
      res.status(200).json({ variant });
    } catch (error) {
      next(error);
    }
  },
);

experimentRouter.delete(
  '/:experimentId/variants/:variantId',
  validateParams(experimentVariantParamSchema),
  async (req, res, next) => {
    try {
      await removeVariant(
        req.user!.id,
        String(req.params.experimentId),
        String(req.params.variantId),
      );
      res.status(200).json({ message: 'Variant removed' });
    } catch (error) {
      next(error);
    }
  },
);

experimentRouter.get(
  '/:experimentId/results',
  validateParams(experimentIdParamSchema),
  async (req, res, next) => {
    try {
      const detail = await getExperimentDetailAndResults(
        req.user!.id,
        String(req.params.experimentId),
      );
      res.status(200).json(detail);
    } catch (error) {
      next(error);
    }
  },
);

experimentRouter.get(
  '/:experimentId/statistics',
  validateParams(experimentIdParamSchema),
  async (req, res, next) => {
    try {
      const detail = await getExperimentDetailAndResults(
        req.user!.id,
        String(req.params.experimentId),
      );
      res.status(200).json({
        comparisons: detail.comparisons,
        isObservationalComparison: detail.isObservationalComparison,
        observationalWarning: detail.observationalWarning,
      });
    } catch (error) {
      next(error);
    }
  },
);

experimentRouter.get(
  '/:experimentId/sample-size',
  validateParams(experimentIdParamSchema),
  async (req, res, next) => {
    try {
      const sampleSize = await computeExperimentSampleSize(
        req.user!.id,
        String(req.params.experimentId),
        {
          baselineRatePct: req.query.baselineRatePct
            ? Number(req.query.baselineRatePct)
            : undefined,
          minimumDetectableEffectPct: req.query.minimumDetectableEffectPct
            ? Number(req.query.minimumDetectableEffectPct)
            : undefined,
          confidenceLevel: req.query.confidenceLevel
            ? Number(req.query.confidenceLevel)
            : undefined,
          powerPct: req.query.powerPct ? Number(req.query.powerPct) : undefined,
          dailyTrafficRate: req.query.dailyTrafficRate
            ? Number(req.query.dailyTrafficRate)
            : undefined,
        },
      );
      res.status(200).json({ sampleSize });
    } catch (error) {
      next(error);
    }
  },
);

experimentRouter.post(
  '/:experimentId/observations',
  validateParams(experimentIdParamSchema),
  validateBody(createObservationSchema),
  async (req, res, next) => {
    try {
      const observation = await addObservation(
        req.user!.id,
        String(req.params.experimentId),
        req.body,
      );
      res.status(201).json({ observation });
    } catch (error) {
      next(error);
    }
  },
);

experimentRouter.patch(
  '/:experimentId/observations/:observationId',
  validateParams(experimentObservationParamSchema),
  validateBody(updateObservationSchema),
  async (req, res, next) => {
    try {
      const observation = await updateObservation(
        req.user!.id,
        String(req.params.experimentId),
        String(req.params.observationId),
        req.body,
      );
      res.status(200).json({ observation });
    } catch (error) {
      next(error);
    }
  },
);

experimentRouter.delete(
  '/:experimentId/observations/:observationId',
  validateParams(experimentObservationParamSchema),
  async (req, res, next) => {
    try {
      await deleteObservation(
        req.user!.id,
        String(req.params.experimentId),
        String(req.params.observationId),
      );
      res.status(200).json({ message: 'Observation deleted' });
    } catch (error) {
      next(error);
    }
  },
);

experimentRouter.post(
  '/:experimentId/decision',
  validateParams(experimentIdParamSchema),
  validateBody(createDecisionSchema),
  async (req, res, next) => {
    try {
      const decision = await recordExperimentDecision(
        req.user!.id,
        String(req.params.experimentId),
        req.body,
      );
      res.status(201).json({ decision });
    } catch (error) {
      next(error);
    }
  },
);
