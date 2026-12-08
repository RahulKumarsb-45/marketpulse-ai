import { ExperimentStatus } from '@prisma/client';
import { BadRequestError } from '../lib/errors';

const ALLOWED_EXPERIMENT_TRANSITIONS: Record<ExperimentStatus, ExperimentStatus[]> = {
  DRAFT: [
    ExperimentStatus.SCHEDULED,
    ExperimentStatus.RUNNING,
    ExperimentStatus.CANCELLED,
    ExperimentStatus.ARCHIVED,
  ],
  SCHEDULED: [
    ExperimentStatus.RUNNING,
    ExperimentStatus.CANCELLED,
    ExperimentStatus.ARCHIVED,
  ],
  RUNNING: [
    ExperimentStatus.PAUSED,
    ExperimentStatus.COMPLETED,
    ExperimentStatus.CANCELLED,
  ],
  PAUSED: [
    ExperimentStatus.RUNNING,
    ExperimentStatus.COMPLETED,
    ExperimentStatus.CANCELLED,
  ],
  COMPLETED: [ExperimentStatus.ARCHIVED],
  CANCELLED: [ExperimentStatus.ARCHIVED],
  ARCHIVED: [],
};

export function getAllowedNextExperimentStatuses(
  current: ExperimentStatus,
): ExperimentStatus[] {
  return ALLOWED_EXPERIMENT_TRANSITIONS[current] ?? [];
}

export function assertValidExperimentTransition(
  fromStatus: ExperimentStatus,
  toStatus: ExperimentStatus,
): void {
  if (fromStatus === toStatus) {
    throw new BadRequestError(`Experiment is already in ${toStatus} status`);
  }
  const allowed = ALLOWED_EXPERIMENT_TRANSITIONS[fromStatus] ?? [];
  if (!allowed.includes(toStatus)) {
    throw new BadRequestError(
      `Invalid experiment status transition from ${fromStatus} to ${toStatus}`,
    );
  }
}

export function getExperimentStatusEventType(
  fromStatus: ExperimentStatus,
  toStatus: ExperimentStatus,
): string {
  if (fromStatus === ExperimentStatus.PAUSED && toStatus === ExperimentStatus.RUNNING) {
    return 'EXPERIMENT_RESUMED';
  }
  switch (toStatus) {
    case ExperimentStatus.SCHEDULED:
      return 'EXPERIMENT_SCHEDULED';
    case ExperimentStatus.RUNNING:
      return 'EXPERIMENT_STARTED';
    case ExperimentStatus.PAUSED:
      return 'EXPERIMENT_PAUSED';
    case ExperimentStatus.COMPLETED:
      return 'EXPERIMENT_COMPLETED';
    case ExperimentStatus.CANCELLED:
      return 'EXPERIMENT_CANCELLED';
    case ExperimentStatus.ARCHIVED:
      return 'EXPERIMENT_ARCHIVED';
    default:
      return 'EXPERIMENT_UPDATED';
  }
}
