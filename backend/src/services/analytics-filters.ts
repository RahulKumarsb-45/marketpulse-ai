import { CampaignStatus, Prisma } from '@prisma/client';
import { BadRequestError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import { assertWorkspaceMembership } from './workspace.service';

export type DatePreset =
  | 'today'
  | 'yesterday'
  | 'last_7_days'
  | 'last_30_days'
  | 'last_90_days'
  | 'this_month'
  | 'previous_month'
  | 'this_quarter'
  | 'this_year'
  | 'custom';

export interface AnalyticsFilterInput {
  workspaceId: string;
  preset?: DatePreset;
  startDate?: string;
  endDate?: string;
  businessId?: string;
  campaignId?: string;
  channel?: string;
  objective?: string;
  status?: CampaignStatus;
  campaignType?: string;
}

export interface ResolvedDateWindow {
  preset: DatePreset;
  startDate: string;
  endDate: string;
  previousStartDate: string;
  previousEndDate: string;
}

function toIsoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function addUtcDays(d: Date, days: number): Date {
  const copy = new Date(d.getTime());
  copy.setUTCDate(copy.getUTCDate() + days);
  return copy;
}

export function resolveDateWindow(
  preset: DatePreset = 'last_30_days',
  customStart?: string,
  customEnd?: string,
  referenceNow = new Date(),
): ResolvedDateWindow {
  const todayUtc = new Date(
    Date.UTC(
      referenceNow.getUTCFullYear(),
      referenceNow.getUTCMonth(),
      referenceNow.getUTCDate(),
    ),
  );

  let start: Date;
  let end: Date;

  switch (preset) {
    case 'today':
      start = todayUtc;
      end = todayUtc;
      break;
    case 'yesterday':
      start = addUtcDays(todayUtc, -1);
      end = addUtcDays(todayUtc, -1);
      break;
    case 'last_7_days':
      start = addUtcDays(todayUtc, -6);
      end = todayUtc;
      break;
    case 'last_30_days':
      start = addUtcDays(todayUtc, -29);
      end = todayUtc;
      break;
    case 'last_90_days':
      start = addUtcDays(todayUtc, -89);
      end = todayUtc;
      break;
    case 'this_month':
      start = new Date(Date.UTC(todayUtc.getUTCFullYear(), todayUtc.getUTCMonth(), 1));
      end = todayUtc;
      break;
    case 'previous_month': {
      const firstOfThisMonth = new Date(
        Date.UTC(todayUtc.getUTCFullYear(), todayUtc.getUTCMonth(), 1),
      );
      end = addUtcDays(firstOfThisMonth, -1);
      start = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), 1));
      break;
    }
    case 'this_quarter': {
      const qMonth = Math.floor(todayUtc.getUTCMonth() / 3) * 3;
      start = new Date(Date.UTC(todayUtc.getUTCFullYear(), qMonth, 1));
      end = todayUtc;
      break;
    }
    case 'this_year':
      start = new Date(Date.UTC(todayUtc.getUTCFullYear(), 0, 1));
      end = todayUtc;
      break;
    case 'custom': {
      if (!customStart || !customEnd) {
        throw new BadRequestError(
          'Custom date range requires both startDate and endDate',
        );
      }
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(customStart) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(customEnd) ||
        Number.isNaN(Date.parse(customStart)) ||
        Number.isNaN(Date.parse(customEnd))
      ) {
        throw new BadRequestError('Dates must be valid YYYY-MM-DD strings');
      }
      if (customEnd < customStart) {
        throw new BadRequestError('endDate must be on or after startDate');
      }
      start = new Date(`${customStart}T00:00:00.000Z`);
      end = new Date(`${customEnd}T00:00:00.000Z`);
      break;
    }
    default:
      throw new BadRequestError(`Unsupported date preset: ${preset}`);
  }

  const spanDays = Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1;
  const prevEnd = addUtcDays(start, -1);
  const prevStart = addUtcDays(prevEnd, -(spanDays - 1));

  return {
    preset,
    startDate: toIsoDate(start),
    endDate: toIsoDate(end),
    previousStartDate: toIsoDate(prevStart),
    previousEndDate: toIsoDate(prevEnd),
  };
}

export async function fetchFilteredWorkspaceCampaigns(
  userId: string,
  filters: AnalyticsFilterInput,
) {
  await assertWorkspaceMembership(userId, filters.workspaceId);

  const window = resolveDateWindow(
    filters.preset ?? (filters.startDate && filters.endDate ? 'custom' : 'last_30_days'),
    filters.startDate,
    filters.endDate,
  );

  const campaignWhere: Prisma.CampaignWhereInput = {
    workspaceId: filters.workspaceId,
    ...(filters.businessId ? { businessId: filters.businessId } : {}),
    ...(filters.campaignId ? { id: filters.campaignId } : {}),
    ...(filters.channel ? { channel: filters.channel } : {}),
    ...(filters.objective ? { objective: filters.objective } : {}),
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.campaignType ? { campaignType: filters.campaignType } : {}),
  };

  const currentStart = new Date(`${window.startDate}T00:00:00.000Z`);
  const currentEnd = new Date(`${window.endDate}T00:00:00.000Z`);
  const prevStart = new Date(`${window.previousStartDate}T00:00:00.000Z`);
  const prevEnd = new Date(`${window.previousEndDate}T00:00:00.000Z`);

  const [currentCampaigns, previousCampaigns] = await Promise.all([
    prisma.campaign.findMany({
      where: campaignWhere,
      include: {
        business: { select: { id: true, name: true, currency: true } },
        product: { select: { id: true, name: true, basicCost: true } },
        performance: {
          where: { reportDate: { gte: currentStart, lte: currentEnd } },
          orderBy: { reportDate: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.campaign.findMany({
      where: campaignWhere,
      include: {
        business: { select: { id: true, name: true, currency: true } },
        product: { select: { id: true, name: true, basicCost: true } },
        performance: {
          where: { reportDate: { gte: prevStart, lte: prevEnd } },
          orderBy: { reportDate: 'asc' },
        },
      },
    }),
  ]);

  return {
    window,
    currentCampaigns,
    previousCampaigns,
  };
}
