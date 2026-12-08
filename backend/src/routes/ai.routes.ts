import { Router } from 'express';
import { BadRequestError } from '../lib/errors';
import { requireAuth } from '../middleware/auth';
import { validateBody, validateParams } from '../middleware/validate';
import {
  createConversation,
  deleteConversation,
  generateAIRecommendations,
  generateAIReport,
  getAIStatus,
  getAIUsageSummary,
  getConversation,
  getGroundedInsights,
  getReportById,
  listConversations,
  listRecommendations,
  listReports,
  renameConversation,
  reviewRecommendation,
  runAICampaignDiagnosis,
  sendChatMessage,
} from '../services/ai-analyst.service';
import { type DatePreset } from '../services/analytics-filters';
import {
  aiChatSchema,
  aiScopeSchema,
  createConversationSchema,
  generateReportSchema,
  renameConversationSchema,
  reviewRecommendationSchema,
} from '../validators/ai.validator';
import { z } from 'zod';

export const aiRouter = Router();

aiRouter.use(requireAuth);

const convIdSchema = z.object({ conversationId: z.string().uuid() });
const recIdSchema = z.object({ recommendationId: z.string().uuid() });
const reportIdSchema = z.object({ reportId: z.string().uuid() });

function requireWorkspaceQuery(val: unknown): string {
  const ws = String(val || '');
  if (!ws) throw new BadRequestError('workspaceId query parameter is required');
  return ws;
}

aiRouter.get('/status', async (req, res, next) => {
  try {
    const workspaceId = requireWorkspaceQuery(req.query.workspaceId);
    const status = await getAIStatus(req.user!.id, workspaceId);
    res.status(200).json(status);
  } catch (error) {
    next(error);
  }
});

aiRouter.get('/usage', async (req, res, next) => {
  try {
    const workspaceId = requireWorkspaceQuery(req.query.workspaceId);
    const usage = await getAIUsageSummary(req.user!.id, workspaceId);
    res.status(200).json(usage);
  } catch (error) {
    next(error);
  }
});

aiRouter.get('/insights', async (req, res, next) => {
  try {
    const workspaceId = requireWorkspaceQuery(req.query.workspaceId);
    const data = await getGroundedInsights({
      userId: req.user!.id,
      workspaceId,
      businessId: req.query.businessId ? String(req.query.businessId) : undefined,
      preset: req.query.preset ? (String(req.query.preset) as DatePreset) : undefined,
      startDate: req.query.startDate ? String(req.query.startDate) : undefined,
      endDate: req.query.endDate ? String(req.query.endDate) : undefined,
    });
    res.status(200).json(data);
  } catch (error) {
    next(error);
  }
});

aiRouter.post('/diagnose', validateBody(aiScopeSchema), async (req, res, next) => {
  try {
    const data = await runAICampaignDiagnosis({
      userId: req.user!.id,
      ...req.body,
    });
    res.status(200).json(data);
  } catch (error) {
    next(error);
  }
});

aiRouter.post('/chat', validateBody(aiChatSchema), async (req, res, next) => {
  try {
    const data = await sendChatMessage({
      userId: req.user!.id,
      ...req.body,
    });
    res.status(200).json(data);
  } catch (error) {
    next(error);
  }
});

aiRouter.get('/conversations', async (req, res, next) => {
  try {
    const workspaceId = requireWorkspaceQuery(req.query.workspaceId);
    const conversations = await listConversations(req.user!.id, workspaceId);
    res.status(200).json({ conversations });
  } catch (error) {
    next(error);
  }
});

aiRouter.post(
  '/conversations',
  validateBody(createConversationSchema),
  async (req, res, next) => {
    try {
      const conversation = await createConversation(req.user!.id, req.body);
      res.status(201).json({ conversation });
    } catch (error) {
      next(error);
    }
  },
);

aiRouter.get(
  '/conversations/:conversationId',
  validateParams(convIdSchema),
  async (req, res, next) => {
    try {
      const conversation = await getConversation(
        req.user!.id,
        String(req.params.conversationId),
      );
      res.status(200).json({ conversation });
    } catch (error) {
      next(error);
    }
  },
);

aiRouter.patch(
  '/conversations/:conversationId',
  validateParams(convIdSchema),
  validateBody(renameConversationSchema),
  async (req, res, next) => {
    try {
      const conversation = await renameConversation(
        req.user!.id,
        String(req.params.conversationId),
        req.body.title,
      );
      res.status(200).json({ conversation });
    } catch (error) {
      next(error);
    }
  },
);

aiRouter.delete(
  '/conversations/:conversationId',
  validateParams(convIdSchema),
  async (req, res, next) => {
    try {
      await deleteConversation(req.user!.id, String(req.params.conversationId));
      res.status(200).json({ message: 'Conversation deleted' });
    } catch (error) {
      next(error);
    }
  },
);

aiRouter.get('/recommendations', async (req, res, next) => {
  try {
    const workspaceId = requireWorkspaceQuery(req.query.workspaceId);
    const recommendations = await listRecommendations(req.user!.id, workspaceId);
    res.status(200).json({ recommendations });
  } catch (error) {
    next(error);
  }
});

aiRouter.post(
  '/recommendations/generate',
  validateBody(aiScopeSchema),
  async (req, res, next) => {
    try {
      const result = await generateAIRecommendations({
        userId: req.user!.id,
        ...req.body,
      });
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  },
);

aiRouter.post(
  '/recommendations/:recommendationId/review',
  validateParams(recIdSchema),
  validateBody(reviewRecommendationSchema),
  async (req, res, next) => {
    try {
      const recommendation = await reviewRecommendation(
        req.user!.id,
        String(req.params.recommendationId),
        req.body,
      );
      res.status(200).json({ recommendation });
    } catch (error) {
      next(error);
    }
  },
);

aiRouter.get('/reports', async (req, res, next) => {
  try {
    const workspaceId = requireWorkspaceQuery(req.query.workspaceId);
    const reports = await listReports(req.user!.id, workspaceId);
    res.status(200).json({ reports });
  } catch (error) {
    next(error);
  }
});

aiRouter.post('/reports', validateBody(generateReportSchema), async (req, res, next) => {
  try {
    const result = await generateAIReport({
      userId: req.user!.id,
      ...req.body,
    });
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});

aiRouter.get('/reports/:reportId', validateParams(reportIdSchema), async (req, res, next) => {
  try {
    const report = await getReportById(req.user!.id, String(req.params.reportId));
    res.status(200).json({ report });
  } catch (error) {
    next(error);
  }
});
