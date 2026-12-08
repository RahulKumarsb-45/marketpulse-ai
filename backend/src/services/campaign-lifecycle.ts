import { CampaignStatus } from '@prisma/client';
import { BadRequestError } from '../lib/errors';

const ALLOWED_TRANSITIONS: Record<CampaignStatus, CampaignStatus[]> = {
  DRAFT: [
    CampaignStatus.SCHEDULED,
    CampaignStatus.ACTIVE,
    CampaignStatus.CANCELLED,
    CampaignStatus.ARCHIVED,
  ],
  SCHEDULED: [
    CampaignStatus.ACTIVE,
    CampaignStatus.CANCELLED,
    CampaignStatus.ARCHIVED,
  ],
  ACTIVE: [
    CampaignStatus.PAUSED,
    CampaignStatus.COMPLETED,
    CampaignStatus.CANCELLED,
  ],
  PAUSED: [
    CampaignStatus.ACTIVE,
    CampaignStatus.COMPLETED,
    CampaignStatus.CANCELLED,
    CampaignStatus.ARCHIVED,
  ],
  COMPLETED: [CampaignStatus.ARCHIVED],
  CANCELLED: [CampaignStatus.ARCHIVED],
  ARCHIVED: [],
};

export function getAllowedNextStatuses(current: CampaignStatus): CampaignStatus[] {
  return ALLOWED_TRANSITIONS[current] ?? [];
}

export function assertValidStatusTransition(
  fromStatus: CampaignStatus,
  toStatus: CampaignStatus,
): void {
  if (fromStatus === toStatus) {
    throw new BadRequestError(`Campaign is already in ${toStatus} status`);
  }

  const allowed = ALLOWED_TRANSITIONS[fromStatus] ?? [];
  if (!allowed.includes(toStatus)) {
    throw new BadRequestError(
      `Invalid campaign status transition from ${fromStatus} to ${toStatus}`,
    );
  }
}

export function getEventTypeForStatusChange(
  fromStatus: CampaignStatus,
  toStatus: CampaignStatus,
): string {
  if (fromStatus === CampaignStatus.PAUSED && toStatus === CampaignStatus.ACTIVE) {
    return 'CAMPAIGN_RESUMED';
  }
  switch (toStatus) {
    case CampaignStatus.SCHEDULED:
      return 'CAMPAIGN_SCHEDULED';
    case CampaignStatus.ACTIVE:
      return 'CAMPAIGN_ACTIVATED';
    case CampaignStatus.PAUSED:
      return 'CAMPAIGN_PAUSED';
    case CampaignStatus.COMPLETED:
      return 'CAMPAIGN_COMPLETED';
    case CampaignStatus.CANCELLED:
      return 'CAMPAIGN_CANCELLED';
    case CampaignStatus.ARCHIVED:
      return 'CAMPAIGN_ARCHIVED';
    default:
      return 'CAMPAIGN_UPDATED';
  }
}
