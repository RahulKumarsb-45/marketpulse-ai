import { CampaignStatus } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { BadRequestError } from '../lib/errors';
import { requireAuth } from '../middleware/auth';
import { validateBody, validateParams } from '../middleware/validate';
import {
  exportCampaignPerformanceCsv,
  processPerformanceCsvImport,
} from '../services/campaign-csv.service';
import {
  addPerformanceRecord,
  compareCampaigns,
  createCampaign,
  deleteCampaign,
  getCampaignById,
  listCampaigns,
  listPerformanceRecords,
  transitionCampaignStatus,
  updateCampaign,
  updatePerformanceRecord,
} from '../services/campaign.service';
import {
  campaignIdParamSchema,
  campaignRecordParamSchema,
  createCampaignSchema,
  csvImportSchema,
  performanceRecordSchema,
  statusTransitionSchema,
  updateCampaignSchema,
  updatePerformanceRecordSchema,
} from '../validators/campaign.validator';

export const campaignRouter = Router();

campaignRouter.use(requireAuth);

const listCampaignsQuerySchema = z.object({
  workspaceId: z.string().uuid(),
  search: z.string().max(200).optional(),
  status: z.nativeEnum(CampaignStatus).optional(),
  businessId: z.string().uuid().optional(),
  channel: z.string().max(100).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  sortBy: z.enum(['createdAt', 'name', 'totalBudget', 'startDate']).optional(),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

campaignRouter.get('/', async (req, res, next) => {
  try {
    const query = listCampaignsQuerySchema.parse(req.query);
    const result = await listCampaigns(req.user!.id, query.workspaceId, {
      search: query.search,
      status: query.status,
      businessId: query.businessId,
      channel: query.channel,
      startDate: query.startDate,
      endDate: query.endDate,
      sortBy: query.sortBy,
      sortOrder: query.sortOrder,
      page: query.page,
      pageSize: query.pageSize,
    });

    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
});

campaignRouter.get('/compare', async (req, res, next) => {
  try {
    const workspaceId = String(req.query.workspaceId || '');
    if (!workspaceId) {
      throw new BadRequestError('workspaceId query parameter is required');
    }
    const idsRaw = String(req.query.campaignIds || '');
    const campaignIds = idsRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const result = await compareCampaigns(req.user!.id, workspaceId, {
      campaignIds,
      startDate: req.query.startDate ? String(req.query.startDate) : undefined,
      endDate: req.query.endDate ? String(req.query.endDate) : undefined,
    });

    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
});

campaignRouter.post('/', validateBody(createCampaignSchema), async (req, res, next) => {
  try {
    const campaign = await createCampaign(req.user!.id, req.body);
    res.status(201).json({ campaign });
  } catch (error) {
    next(error);
  }
});

campaignRouter.get(
  '/:campaignId',
  validateParams(campaignIdParamSchema),
  async (req, res, next) => {
    try {
      const detail = await getCampaignById(req.user!.id, String(req.params.campaignId));
      res.status(200).json(detail);
    } catch (error) {
      next(error);
    }
  },
);

campaignRouter.patch(
  '/:campaignId',
  validateParams(campaignIdParamSchema),
  validateBody(updateCampaignSchema),
  async (req, res, next) => {
    try {
      const campaign = await updateCampaign(
        req.user!.id,
        String(req.params.campaignId),
        req.body,
      );
      res.status(200).json({ campaign });
    } catch (error) {
      next(error);
    }
  },
);

campaignRouter.delete(
  '/:campaignId',
  validateParams(campaignIdParamSchema),
  async (req, res, next) => {
    try {
      await deleteCampaign(req.user!.id, String(req.params.campaignId));
      res.status(200).json({ message: 'Campaign deleted successfully' });
    } catch (error) {
      next(error);
    }
  },
);

campaignRouter.post(
  '/:campaignId/status',
  validateParams(campaignIdParamSchema),
  validateBody(statusTransitionSchema),
  async (req, res, next) => {
    try {
      const campaign = await transitionCampaignStatus(
        req.user!.id,
        String(req.params.campaignId),
        req.body.status,
      );
      res.status(200).json({ campaign });
    } catch (error) {
      next(error);
    }
  },
);

campaignRouter.post(
  '/:campaignId/archive',
  validateParams(campaignIdParamSchema),
  async (req, res, next) => {
    try {
      const campaign = await transitionCampaignStatus(
        req.user!.id,
        String(req.params.campaignId),
        CampaignStatus.ARCHIVED,
      );
      res.status(200).json({ campaign });
    } catch (error) {
      next(error);
    }
  },
);

campaignRouter.get(
  '/:campaignId/analytics',
  validateParams(campaignIdParamSchema),
  async (req, res, next) => {
    try {
      const detail = await getCampaignById(req.user!.id, String(req.params.campaignId));
      res.status(200).json({
        metrics: detail.metrics,
        missingDates: detail.missingDates,
        performance: detail.performance,
      });
    } catch (error) {
      next(error);
    }
  },
);

campaignRouter.get(
  '/:campaignId/performance',
  validateParams(campaignIdParamSchema),
  async (req, res, next) => {
    try {
      const result = await listPerformanceRecords(
        req.user!.id,
        String(req.params.campaignId),
        {
          startDate: req.query.startDate ? String(req.query.startDate) : undefined,
          endDate: req.query.endDate ? String(req.query.endDate) : undefined,
        },
      );
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  },
);

campaignRouter.post(
  '/:campaignId/performance',
  validateParams(campaignIdParamSchema),
  validateBody(performanceRecordSchema),
  async (req, res, next) => {
    try {
      const record = await addPerformanceRecord(
        req.user!.id,
        String(req.params.campaignId),
        req.body,
      );
      res.status(201).json({ record });
    } catch (error) {
      next(error);
    }
  },
);

campaignRouter.patch(
  '/:campaignId/performance/:recordId',
  validateParams(campaignRecordParamSchema),
  validateBody(updatePerformanceRecordSchema),
  async (req, res, next) => {
    try {
      const record = await updatePerformanceRecord(
        req.user!.id,
        String(req.params.campaignId),
        String(req.params.recordId),
        req.body,
      );
      res.status(200).json({ record });
    } catch (error) {
      next(error);
    }
  },
);

campaignRouter.post(
  '/:campaignId/performance/import',
  validateParams(campaignIdParamSchema),
  validateBody(csvImportSchema),
  async (req, res, next) => {
    try {
      const result = await processPerformanceCsvImport({
        userId: req.user!.id,
        campaignId: String(req.params.campaignId),
        fileName: req.body.fileName,
        csvText: req.body.csvText,
        confirm: req.body.confirm,
      });
      res.status(200).json({ importResult: result });
    } catch (error) {
      next(error);
    }
  },
);

campaignRouter.get(
  '/:campaignId/performance/export',
  validateParams(campaignIdParamSchema),
  async (req, res, next) => {
    try {
      const csv = await exportCampaignPerformanceCsv(
        req.user!.id,
        String(req.params.campaignId),
      );
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="campaign-${String(req.params.campaignId)}.csv"`,
      );
      res.status(200).send(csv);
    } catch (error) {
      next(error);
    }
  },
);
