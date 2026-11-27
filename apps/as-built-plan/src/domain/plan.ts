import { PermissionError, RuleError, type DataStore } from '@x10/shared/data';
import type { Person } from '@x10/shared/identity';

import type {
  Checkpoint,
  Revision,
  RevisionField,
  RoadmapItem,
  RoadmapStatus,
  Schema,
} from '../model';
import { limits } from '../model';
import { LOCK_MARKER_KEY } from './config';
import {
  computeCalibration,
  computeKeptRates,
  computeTeamMultipliers,
  evaluateAllItems,
  type CalibrationResult,
  type ItemEvaluation,
  type KeptRateSummary,
  type TeamMultiplier,
} from './rules';

export interface PlanSnapshot {
  nowIso: string;
  locked: boolean;
  items: RoadmapItem[];
  revisions: Revision[];
  checkpoints: Checkpoint[];
  evaluations: ItemEvaluation[];
  keptRates: KeptRateSummary;
  calibration: CalibrationResult;
  multipliers: TeamMultiplier[];
  teams: string[];
  atRiskItems: ItemEvaluation[];
  slippedItems: ItemEvaluation[];
  silentDrops: ItemEvaluation[];
}

export async function loadPlanSnapshot(
  store: DataStore<Schema>,
  nowIso: string = new Date().toISOString(),
): Promise<PlanSnapshot> {
  const [itemsRaw, revisions, checkpoints, markers] = await Promise.all([
    store.repo('RoadmapItem').list({ orderBy: { field: 'promisedQuarter', dir: 'asc' } }),
    store.repo('Revision').list({ orderBy: { field: 'on', dir: 'desc' } }),
    store.repo('Checkpoint').list({ orderBy: { field: 'on', dir: 'desc' } }),
    store.repo('AppMarker').list({ where: { key: LOCK_MARKER_KEY } }),
  ]);

  const locked = markers.length > 0;
  const items = [...itemsRaw].sort(
    (a, b) => a.promisedQuarter.localeCompare(b.promisedQuarter) || a.title.localeCompare(b.title),
  );
  const evaluations = evaluateAllItems(items, revisions, checkpoints, nowIso);
  const keptRates = computeKeptRates(evaluations);
  const calibration = computeCalibration(evaluations);
  const multipliers = computeTeamMultipliers(evaluations);
  const teams = Array.from(new Set(items.map((i) => i.team))).sort();

  const atRiskItems = evaluations.filter((e) => e.atRisk);
  const slippedItems = evaluations
    .filter((e) => e.slipDays > 0)
    .sort((a, b) => b.slipDays - a.slipDays);
  const silentDrops = evaluations.filter(
    (e) =>
      (e.item.status === 'cancelled' || e.item.status === 'descoped') &&
      e.revisions.length === 0,
  );

  return {
    nowIso,
    locked,
    items,
    revisions,
    checkpoints,
    evaluations,
    keptRates,
    calibration,
    multipliers,
    teams,
    atRiskItems,
    slippedItems,
    silentDrops,
  };
}

export async function setPlanLocked(
  store: DataStore<Schema>,
  actor: Person,
  locked: boolean,
): Promise<void> {
  if (!actor.isAdmin) {
    throw new PermissionError('Only the Product lead (admin) can lock or unlock the promise set.');
  }
  const repo = store.repo('AppMarker');
  const existing = await repo.list({ where: { key: LOCK_MARKER_KEY } });
  if (locked) {
    if (existing.length === 0) {
      await repo.create({
        key: LOCK_MARKER_KEY,
        createdAt: new Date().toISOString(),
      });
    }
  } else {
    for (const row of existing) {
      await repo.remove(row.id);
    }
  }
}

export interface CreatePromiseInput {
  title: string;
  team: string;
  promisedQuarter: string; // YYYY-MM-DD (first day of quarter)
  promisedOn: string; // YYYY-MM-DD
  plannedStart: string; // YYYY-MM-DD
  confidence: number;
  effortWeeks: number;
}

export async function logRoadmapPromise(
  store: DataStore<Schema>,
  actor: Person,
  input: CreatePromiseInput,
): Promise<RoadmapItem> {
  const title = input.title.trim();
  const team = input.team.trim();
  if (title.length < limits.itemTitle.min || title.length > limits.itemTitle.max) {
    throw new RuleError(`Title must be ${limits.itemTitle.min}–${limits.itemTitle.max} characters.`);
  }
  if (team.length < limits.team.min || team.length > limits.team.max) {
    throw new RuleError(`Team must be ${limits.team.min}–${limits.team.max} characters.`);
  }
  if (input.confidence < limits.confidence.min || input.confidence > limits.confidence.max) {
    throw new RuleError(`Confidence must be ${limits.confidence.min}–${limits.confidence.max}%.`);
  }
  if (input.effortWeeks < limits.effortWeeks.min || input.effortWeeks > limits.effortWeeks.max) {
    throw new RuleError(`Effort must be ${limits.effortWeeks.min}–${limits.effortWeeks.max} weeks.`);
  }

  const toIso = (d: string) => (d.includes('T') ? d : `${d}T00:00:00.000Z`);

  return store.repo('RoadmapItem').create({
    title,
    team,
    promisedQuarter: toIso(input.promisedQuarter),
    promisedOn: toIso(input.promisedOn),
    plannedStart: toIso(input.plannedStart),
    confidence: Math.round(input.confidence),
    effortWeeks: Math.round(input.effortWeeks),
    status: 'planned',
    startedOn: null,
    shippedOn: null,
    ownerSub: actor.sub,
    ownerName: actor.displayName,
  });
}

export interface RecordRevisionInput {
  itemId: string;
  field: RevisionField;
  toValue: string;
  reason: string;
  on?: string;
}

export async function dispatchRevision(
  store: DataStore<Schema>,
  actor: Person,
  input: RecordRevisionInput,
): Promise<Revision> {
  const item = await store.repo('RoadmapItem').get(input.itemId);
  if (!item) throw new RuleError('Roadmap item not found.');

  const reason = input.reason.trim();
  if (reason.length < limits.revisionReason.min || reason.length > limits.revisionReason.max) {
    throw new RuleError(`Reason must be ${limits.revisionReason.min}–${limits.revisionReason.max} characters.`);
  }

  if (
    (input.field === 'status' && (input.toValue === 'cancelled' || input.toValue === 'descoped')) &&
    !actor.isAdmin
  ) {
    throw new PermissionError('Only the Product lead (admin) can approve cancellations or descoping.');
  }

  if (!actor.isAdmin && item.ownerSub !== actor.sub) {
    throw new PermissionError('You can only revise items you own.');
  }

  const onIso = input.on
    ? input.on.includes('T')
      ? input.on
      : `${input.on}T12:00:00.000Z`
    : new Date().toISOString();

  let fromValue = '';
  const patch: Partial<RoadmapItem> = {};

  if (input.field === 'date') {
    fromValue = item.promisedQuarter.slice(0, 10);
    patch.promisedQuarter = input.toValue.includes('T')
      ? input.toValue
      : `${input.toValue}T00:00:00.000Z`;
  } else if (input.field === 'confidence') {
    const num = Number(input.toValue);
    if (Number.isNaN(num) || num < limits.confidence.min || num > limits.confidence.max) {
      throw new RuleError(`Confidence must be ${limits.confidence.min}–${limits.confidence.max}%.`);
    }
    fromValue = `${item.confidence}%`;
    patch.confidence = Math.round(num);
  } else if (input.field === 'status') {
    fromValue = item.status;
    patch.status = input.toValue as RoadmapStatus;
  } else {
    fromValue = `${item.effortWeeks}w`;
    const num = Number(input.toValue);
    if (!Number.isNaN(num) && num >= 1 && num <= 52) {
      patch.effortWeeks = Math.round(num);
    }
  }

  const rev = await store.repo('Revision').create({
    itemId: item.id,
    on: onIso,
    field: input.field,
    fromValue: fromValue.slice(0, limits.revisionValue.max),
    toValue: input.toValue.slice(0, limits.revisionValue.max),
    reason,
    ownerSub: actor.sub,
  });

  if (Object.keys(patch).length > 0) {
    await store.repo('RoadmapItem').update(item.id, patch);
  }
  return rev;
}

export async function recordArrival(
  store: DataStore<Schema>,
  actor: Person,
  itemId: string,
  shippedOn: string,
): Promise<RoadmapItem> {
  const item = await store.repo('RoadmapItem').get(itemId);
  if (!item) throw new RuleError('Roadmap item not found.');
  if (!actor.isAdmin && item.ownerSub !== actor.sub) {
    throw new PermissionError('You can only mark your own items shipped.');
  }
  const iso = shippedOn.includes('T') ? shippedOn : `${shippedOn}T12:00:00.000Z`;
  const qEnd = `${item.promisedQuarter.slice(0, 4)}-${String(
    Math.ceil(Number(item.promisedQuarter.slice(5, 7)) / 3) * 3,
  ).padStart(2, '0')}`;
  const isLate = iso.slice(0, 7) > qEnd;

  return store.repo('RoadmapItem').update(item.id, {
    shippedOn: iso,
    startedOn: item.startedOn ?? item.plannedStart,
    status: isLate ? 'slipped' : 'shipped',
  });
}

export async function addCheckpoint(
  store: DataStore<Schema>,
  actor: Person,
  itemId: string,
  pctComplete: number,
  on?: string,
): Promise<Checkpoint> {
  const item = await store.repo('RoadmapItem').get(itemId);
  if (!item) throw new RuleError('Roadmap item not found.');
  if (!actor.isAdmin && item.ownerSub !== actor.sub) {
    throw new PermissionError('You can only log checkpoints on your own items.');
  }
  if (pctComplete < 0 || pctComplete > 100) {
    throw new RuleError('Progress percentage must be 0–100.');
  }
  const iso = on ? (on.includes('T') ? on : `${on}T12:00:00.000Z`) : new Date().toISOString();
  if (item.status === 'planned') {
    await store.repo('RoadmapItem').update(item.id, {
      status: 'in_progress',
      startedOn: item.startedOn ?? iso,
    });
  }
  return store.repo('Checkpoint').create({
    itemId: item.id,
    on: iso,
    pctComplete: Math.round(pctComplete),
    ownerSub: actor.sub,
  });
}
