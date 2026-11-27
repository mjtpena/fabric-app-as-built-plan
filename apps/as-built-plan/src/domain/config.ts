import type { RevisionField, RoadmapStatus } from '../model';

/** Rule 1: Days before quarter end required for a cancelled/descoped item with a reason to count as "withdrawn early". */
export const EARLY_WITHDRAW_DAYS = 28;

/** Rule 4: Days after quarter start after which a newly committed item is classified as "added" (scope creep). */
export const LATE_COMMIT_DAYS = 14;

/** Rule 5: Percentage-point lag behind linear expected progress that flags an in-progress item as at risk. */
export const RISK_DEVIATION = 20;

/** Confidence bucket boundaries for Rule 2 calibration. */
export const CALIBRATION_BUCKETS = [
  { id: 'low', label: '50–60%', min: 50, max: 60 },
  { id: 'mid', label: '61–80%', min: 61, max: 80 },
  { id: 'high', label: '81–99%', min: 81, max: 99 },
] as const;

export const LOCK_MARKER_KEY = 'as-built-plan:locked';

export const STATUS_LABELS: Record<RoadmapStatus, string> = {
  planned: 'Planned',
  in_progress: 'In progress',
  shipped: 'Shipped',
  slipped: 'Slipped',
  cancelled: 'Cancelled',
  descoped: 'Descoped',
};

export const REVISION_FIELD_LABELS: Record<RevisionField, string> = {
  date: 'Date',
  scope: 'Scope',
  confidence: 'Confidence',
  status: 'Status',
};
