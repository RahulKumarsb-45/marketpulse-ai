import { CampaignStatus } from '@prisma/client';
import { Request, Router } from 'express';
import { z } from 'zod';
import { BadRequestError } from '../lib/errors';
import { requireAuth } from '../middleware/auth';
import {
  getDemoBusinessAnalytics,
  getWorkspaceBusinessAnalytics,
} from '../services/analytics-business.service';
import { getCampaignIntelligenceAnalytics } from '../services/analytics-campaign.service';
import { getChannelAnalytics } from '../services/analytics-channel.service';
import { getCustomerAcquisitionAnalytics } from '../services/analytics-customer-acquisition.service';
import {
  type AnalyticsReportType,
  exportAnalyticsReportCsv,
} from '../services/analytics-export.service';
import { type AnalyticsFilterInput, type DatePreset } from '../services/analytics-filters';
import { getFunnelAnalytics } from '../services/analytics-funnel.service';
import { getAnalyticsOverview } from '../services/analytics-overview.service';
import { getProfitabilityAnalytics } from '../services/analytics-profitability.service';
import { getRevenueAnalytics } from '../services/analytics-revenue.service';
import {
  getTrendAnalytics,
  type TrendGranularity,
} from '../services/analytics-trends.service';
import { consumeReportExportQuota } from '../services/subscription.service';

export const analyticsRouter = Router();

const analyticsFilterQuerySchema = z.object({
  workspaceId: z.string().uuid(),
  preset: z
    .enum([
      'today',
      'yesterday',
      'last_7_days',
      'last_30_days',
      'last_90_days',
      'this_month',
      'previous_month',
      'this_quarter',
      'this_year',
      'custom',
    ])
    .optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  businessId: z.string().uuid().optional(),
  campaignId: z.string().uuid().optional(),
  channel: z.string().max(100).optional(),
  objective: z.string().max(100).optional(),
  status: z.nativeEnum(CampaignStatus).optional(),
  campaignType: z.string().max(100).optional(),
});

function parseFilters(req: Request): AnalyticsFilterInput {
  const parsed = analyticsFilterQuerySchema.parse(req.query);
  return {
    workspaceId: parsed.workspaceId,
    preset: parsed.preset as DatePreset | undefined,
    startDate: parsed.startDate,
    endDate: parsed.endDate,
    businessId: parsed.businessId,
    campaignId: parsed.campaignId,
    channel: parsed.channel,
    objective: parsed.objective,
    status: parsed.status,
    campaignType: parsed.campaignType,
  };
}

// Public isolated demo business analytics
analyticsRouter.get('/demo-businesses', async (_req, res, next) => {
  try {
    const data = await getDemoBusinessAnalytics();
    res.status(200).json(data);
  } catch (error) {
    next(error);
  }
});

// All workspace analytics require authentication
analyticsRouter.use(requireAuth);

analyticsRouter.get('/overview', async (req, res, next) => {
  try {
    const data = await getAnalyticsOverview(req.user!.id, parseFilters(req));
    res.status(200).json(data);
  } catch (error) {
    next(error);
  }
});

analyticsRouter.get('/channels', async (req, res, next) => {
  try {
    const data = await getChannelAnalytics(req.user!.id, parseFilters(req));
    res.status(200).json(data);
  } catch (error) {
    next(error);
  }
});

analyticsRouter.get('/funnel', async (req, res, next) => {
  try {
    const data = await getFunnelAnalytics(req.user!.id, parseFilters(req));
    res.status(200).json(data);
  } catch (error) {
    next(error);
  }
});

analyticsRouter.get('/revenue', async (req, res, next) => {
  try {
    const data = await getRevenueAnalytics(req.user!.id, parseFilters(req));
    res.status(200).json(data);
  } catch (error) {
    next(error);
  }
});

analyticsRouter.get('/profitability', async (req, res, next) => {
  try {
    const data = await getProfitabilityAnalytics(req.user!.id, parseFilters(req));
    res.status(200).json(data);
  } catch (error) {
    next(error);
  }
});

analyticsRouter.get('/customer-acquisition', async (req, res, next) => {
  try {
    const data = await getCustomerAcquisitionAnalytics(req.user!.id, parseFilters(req));
    res.status(200).json(data);
  } catch (error) {
    next(error);
  }
});

analyticsRouter.get('/campaigns', async (req, res, next) => {
  try {
    const data = await getCampaignIntelligenceAnalytics(req.user!.id, parseFilters(req));
    res.status(200).json(data);
  } catch (error) {
    next(error);
  }
});

analyticsRouter.get('/trends', async (req, res, next) => {
  try {
    const granularity = req.query.granularity
      ? (String(req.query.granularity) as TrendGranularity)
      : 'daily';
    const data = await getTrendAnalytics(req.user!.id, {
      ...parseFilters(req),
      granularity,
    });
    res.status(200).json(data);
  } catch (error) {
    next(error);
  }
});

analyticsRouter.get('/businesses', async (req, res, next) => {
  try {
    const data = await getWorkspaceBusinessAnalytics(req.user!.id, parseFilters(req));
    res.status(200).json(data);
  } catch (error) {
    next(error);
  }
});

analyticsRouter.get('/export', async (req, res, next) => {
  try {
    const reportType = String(req.query.type || 'overview') as AnalyticsReportType;
    const validTypes: AnalyticsReportType[] = [
      'overview',
      'channels',
      'campaigns',
      'funnel',
      'revenue',
      'profitability',
      'businesses',
    ];
    if (!validTypes.includes(reportType)) {
      throw new BadRequestError(`Invalid export report type: ${reportType}`);
    }

    await consumeReportExportQuota(req.user!.id);

    const csv = await exportAnalyticsReportCsv(
      req.user!.id,
      reportType,
      parseFilters(req),
    );
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="marketpulse-analytics-${reportType}.csv"`,
    );
    res.status(200).send(csv);
  } catch (error) {
    next(error);
  }
});
