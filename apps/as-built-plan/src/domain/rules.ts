import type { Checkpoint, Revision, RoadmapItem } from '../model';
import {
  CALIBRATION_BUCKETS,
  EARLY_WITHDRAW_DAYS,
  LATE_COMMIT_DAYS,
  RISK_DEVIATION,
} from './config';

// ── Date & Quarter helpers ───────────────────────────────────────────────────

export function isoDay(iso: string): string {
  return iso.slice(0, 10);
}

export function daysBetween(aIso: string, bIso: string): number {
  const a = Date.parse(isoDay(aIso) + 'T00:00:00Z');
  const b = Date.parse(isoDay(bIso) + 'T00:00:00Z');
  return Math.round((b - a) / 86_400_000);
}

/** Returns 1..4 for the quarter of an ISO date. */
export function quarterNumber(iso: string): 1 | 2 | 3 | 4 {
  const m = Number(iso.slice(5, 7));
  if (m <= 3) return 1;
  if (m <= 6) return 2;
  if (m <= 9) return 3;
  return 4;
}

export function quarterLabel(iso: string): string {
  return `Q${quarterNumber(iso)} ${iso.slice(0, 4)}`;
}

/** First day (ISO YYYY-MM-DD) of the quarter containing `iso`. */
export function quarterStartIso(iso: string): string {
  const y = Number(iso.slice(0, 4));
  const q = quarterNumber(iso);
  const startMonth = (q - 1) * 3 + 1;
  return `${y}-${String(startMonth).padStart(2, '0')}-01`;
}

/** Last day (ISO YYYY-MM-DD) of the quarter containing `iso`. */
export function quarterEndIso(iso: string): string {
  const y = Number(iso.slice(0, 4));
  const q = quarterNumber(iso);
  if (q === 1) return `${y}-03-31`;
  if (q === 2) return `${y}-06-30`;
  if (q === 3) return `${y}-09-30`;
  return `${y}-12-31`;
}

// ── Rule 1: Kept, slip days, withdrawn early ─────────────────────────────────

export type PromiseOutcome = 'kept' | 'broken' | 'withdrawn_early' | 'in_flight';

export interface ItemEvaluation {
  item: RoadmapItem;
  quarterStart: string;
  quarterEnd: string;
  outcome: PromiseOutcome;
  slipDays: number;
  isAdded: boolean; // Rule 4
  expectedPct: number | null; // Rule 5
  latestCheckpoint: Checkpoint | null;
  progressLag: number | null;
  atRisk: boolean; // Rule 5
  revisions: Revision[];
  actualWeeks: number | null; // Rule 3
  effortRatio: number | null; // Rule 3
}

/**
 * Rule 1:
 * - Shipped on or before quarterEnd => 'kept' (slipDays = 0).
 * - Shipped after quarterEnd => 'broken' (slipDays = days past quarterEnd).
 * - Cancelled or descoped >= EARLY_WITHDRAW_DAYS (28) before quarterEnd WITH a Revision reason => 'withdrawn_early'.
 * - Cancelled or descoped later (or without a Revision reason) => 'broken'.
 * - Not shipped and quarterEnd has passed => 'broken' (slipDays = days past quarterEnd).
 * - Planned/in_progress while quarterEnd >= now => 'in_flight'.
 */
export function evaluatePromiseOutcome(
  item: RoadmapItem,
  revisions: Revision[],
  nowIso: string,
): { outcome: PromiseOutcome; slipDays: number } {
  const qEnd = quarterEndIso(item.promisedQuarter);

  if (item.shippedOn) {
    const diff = daysBetween(qEnd, item.shippedOn);
    if (diff <= 0) {
      return { outcome: 'kept', slipDays: 0 };
    }
    return { outcome: 'broken', slipDays: diff };
  }

  if (item.status === 'cancelled' || item.status === 'descoped') {
    const withdrawRev = [...revisions]
      .filter(
        (r) =>
          (r.field === 'status' || r.field === 'scope') &&
          r.reason.trim().length >= 3,
      )
      .sort((a, b) => b.on.localeCompare(a.on))[0];

    if (withdrawRev) {
      const daysBeforeEnd = daysBetween(withdrawRev.on, qEnd);
      if (daysBeforeEnd >= EARLY_WITHDRAW_DAYS) {
        return { outcome: 'withdrawn_early', slipDays: 0 };
      }
    }
    return { outcome: 'broken', slipDays: 0 };
  }

  const pastEnd = daysBetween(qEnd, nowIso);
  if (pastEnd > 0) {
    return { outcome: 'broken', slipDays: pastEnd };
  }
  return { outcome: 'in_flight', slipDays: 0 };
}

// ── Rule 4: Scope creep ("added" late) ───────────────────────────────────────

export function isAddedLate(item: RoadmapItem): boolean {
  const qStart = quarterStartIso(item.promisedQuarter);
  return daysBetween(qStart, item.promisedOn) > LATE_COMMIT_DAYS;
}

// ── Rule 5: Risk (linear expected progress vs latest checkpoint) ─────────────

export function expectedProgressPct(
  plannedStart: string,
  quarterEnd: string,
  nowIso: string,
): number {
  const totalDays = Math.max(1, daysBetween(plannedStart, quarterEnd));
  const elapsed = daysBetween(plannedStart, nowIso);
  const raw = (elapsed / totalDays) * 100;
  return Math.max(0, Math.min(100, raw));
}

export function evaluateRisk(
  item: RoadmapItem,
  checkpoints: Checkpoint[],
  nowIso: string,
): {
  expectedPct: number | null;
  latestCheckpoint: Checkpoint | null;
  progressLag: number | null;
  atRisk: boolean;
} {
  const latest =
    [...checkpoints].sort((a, b) => b.on.localeCompare(a.on))[0] ?? null;

  if (item.status !== 'in_progress') {
    return { expectedPct: null, latestCheckpoint: latest, progressLag: null, atRisk: false };
  }

  const qEnd = quarterEndIso(item.promisedQuarter);
  const expected = expectedProgressPct(item.plannedStart, qEnd, nowIso);
  const actual = latest ? latest.pctComplete : 0;
  const lag = expected - actual;

  return {
    expectedPct: Math.round(expected),
    latestCheckpoint: latest,
    progressLag: Math.round(lag),
    atRisk: lag > RISK_DEVIATION,
  };
}

// ── Rule 2: Calibration (Brier score & overconfidence buckets) ───────────────

export interface CalibrationBucket {
  id: string;
  label: string;
  count: number;
  meanConfidence: number; // 0..1
  hitRate: number; // 0..1
  overconfidence: number; // meanP - hitRate
}

export interface CalibrationResult {
  scoredCount: number;
  brierScore: number;
  buckets: CalibrationBucket[];
}

export function computeCalibration(evaluations: ItemEvaluation[]): CalibrationResult {
  const decided = evaluations.filter(
    (e) => e.outcome === 'kept' || e.outcome === 'broken',
  );

  if (decided.length === 0) {
    return {
      scoredCount: 0,
      brierScore: 0,
      buckets: CALIBRATION_BUCKETS.map((b) => ({
        id: b.id,
        label: b.label,
        count: 0,
        meanConfidence: 0,
        hitRate: 0,
        overconfidence: 0,
      })),
    };
  }

  let brierSum = 0;
  for (const e of decided) {
    const p = e.item.confidence / 100;
    const o = e.outcome === 'kept' ? 1 : 0;
    brierSum += (p - o) * (p - o);
  }
  const brierScore = brierSum / decided.length;

  const buckets: CalibrationBucket[] = CALIBRATION_BUCKETS.map((b) => {
    const inBucket = decided.filter(
      (e) => e.item.confidence >= b.min && e.item.confidence <= b.max,
    );
    if (inBucket.length === 0) {
      return {
        id: b.id,
        label: b.label,
        count: 0,
        meanConfidence: 0,
        hitRate: 0,
        overconfidence: 0,
      };
    }
    const meanConfidence =
      inBucket.reduce((s, e) => s + e.item.confidence / 100, 0) / inBucket.length;
    const hitRate =
      inBucket.filter((e) => e.outcome === 'kept').length / inBucket.length;
    return {
      id: b.id,
      label: b.label,
      count: inBucket.length,
      meanConfidence,
      hitRate,
      overconfidence: meanConfidence - hitRate,
    };
  });

  return { scoredCount: decided.length, brierScore, buckets };
}

// ── Rule 3: Planning fallacy (geometric mean actualWeeks / plannedWeeks) ─────

export interface TeamMultiplier {
  team: string;
  shippedCount: number;
  multiplier: number; // geometric mean of actualWeeks / effortWeeks
}

export function computeTeamMultipliers(evaluations: ItemEvaluation[]): TeamMultiplier[] {
  const byTeam = new Map<string, number[]>();
  for (const e of evaluations) {
    if (e.effortRatio !== null && e.effortRatio > 0) {
      const list = byTeam.get(e.item.team) ?? [];
      list.push(e.effortRatio);
      byTeam.set(e.item.team, list);
    }
  }

  return Array.from(byTeam.entries())
    .map(([team, ratios]) => {
      const meanLog = ratios.reduce((s, r) => s + Math.log(r), 0) / ratios.length;
      return {
        team,
        shippedCount: ratios.length,
        multiplier: Math.exp(meanLog),
      };
    })
    .sort((a, b) => a.team.localeCompare(b.team));
}

// ── Rule 4: Scope creep & kept rates with/without added items ────────────────

export interface KeptRateSummary {
  withAdded: { kept: number; decided: number; rate: number };
  withoutAdded: { kept: number; decided: number; rate: number };
  withdrawnEarlyCount: number;
  addedCount: number;
  totalCount: number;
  creepShare: number;
}

export function computeKeptRates(evaluations: ItemEvaluation[]): KeptRateSummary {
  const decidedAll = evaluations.filter(
    (e) => e.outcome === 'kept' || e.outcome === 'broken',
  );
  const keptAll = decidedAll.filter((e) => e.outcome === 'kept').length;

  const decidedOrig = decidedAll.filter((e) => !e.isAdded);
  const keptOrig = decidedOrig.filter((e) => e.outcome === 'kept').length;

  const withdrawnEarlyCount = evaluations.filter(
    (e) => e.outcome === 'withdrawn_early',
  ).length;
  const addedCount = evaluations.filter((e) => e.isAdded).length;

  return {
    withAdded: {
      kept: keptAll,
      decided: decidedAll.length,
      rate: decidedAll.length > 0 ? keptAll / decidedAll.length : 0,
    },
    withoutAdded: {
      kept: keptOrig,
      decided: decidedOrig.length,
      rate: decidedOrig.length > 0 ? keptOrig / decidedOrig.length : 0,
    },
    withdrawnEarlyCount,
    addedCount,
    totalCount: evaluations.length,
    creepShare: evaluations.length > 0 ? addedCount / evaluations.length : 0,
  };
}

// ── Full evaluation helper ───────────────────────────────────────────────────

export function evaluateAllItems(
  items: RoadmapItem[],
  revisions: Revision[],
  checkpoints: Checkpoint[],
  nowIso: string,
): ItemEvaluation[] {
  const revByItem = new Map<string, Revision[]>();
  for (const r of revisions) {
    const arr = revByItem.get(r.itemId) ?? [];
    arr.push(r);
    revByItem.set(r.itemId, arr);
  }

  const cpByItem = new Map<string, Checkpoint[]>();
  for (const c of checkpoints) {
    const arr = cpByItem.get(c.itemId) ?? [];
    arr.push(c);
    cpByItem.set(c.itemId, arr);
  }

  return items.map((item) => {
    const qStart = quarterStartIso(item.promisedQuarter);
    const qEnd = quarterEndIso(item.promisedQuarter);
    const itemRevs = (revByItem.get(item.id) ?? []).sort((a, b) => a.on.localeCompare(b.on));
    const itemCps = cpByItem.get(item.id) ?? [];

    const { outcome, slipDays } = evaluatePromiseOutcome(item, itemRevs, nowIso);
    const isAdded = isAddedLate(item);
    const risk = evaluateRisk(item, itemCps, nowIso);

    let actualWeeks: number | null = null;
    let effortRatio: number | null = null;
    if (item.shippedOn) {
      const startRef = item.startedOn ?? item.plannedStart;
      const days = Math.max(3, daysBetween(startRef, item.shippedOn));
      actualWeeks = days / 7;
      effortRatio = item.effortWeeks > 0 ? actualWeeks / item.effortWeeks : null;
    }

    return {
      item,
      quarterStart: qStart,
      quarterEnd: qEnd,
      outcome,
      slipDays,
      isAdded,
      expectedPct: risk.expectedPct,
      latestCheckpoint: risk.latestCheckpoint,
      progressLag: risk.progressLag,
      atRisk: risk.atRisk,
      revisions: itemRevs,
      actualWeeks,
      effortRatio,
    };
  });
}
