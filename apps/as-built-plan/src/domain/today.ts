import type { TodayItem } from '@x10/shared/ui';

import type { PlanSnapshot } from './plan';

export type PlanLens = 'status' | 'slip' | 'team' | 'churn' | 'quarter';
export type PlanRole = 'lead' | 'owner';

export interface PlanTodayItem extends TodayItem {
  targetLens: PlanLens;
  focusItemId: string | null;
}

export function buildTodayItems(
  snapshot: PlanSnapshot,
  role: PlanRole,
  viewerSub: string,
): PlanTodayItem[] {
  const pool =
    role === 'owner'
      ? snapshot.evaluations.filter((e) => e.item.ownerSub === viewerSub)
      : snapshot.evaluations;
  const scoped = pool.length > 0 ? pool : snapshot.evaluations;

  const items: PlanTodayItem[] = [];

  // 1. Biggest slip
  const worstSlip = [...scoped]
    .filter((e) => e.slipDays > 0)
    .sort((a, b) => b.slipDays - a.slipDays)[0];
  if (worstSlip) {
    items.push({
      id: `slip-${worstSlip.item.id}`,
      severity: 'bad',
      title: `${worstSlip.item.title} slipped ${worstSlip.slipDays}d`,
      meta: `${worstSlip.item.team} · promised ${worstSlip.quarterEnd} · ${snapshot.slippedItems.length} slipped total`,
      value: `+${worstSlip.slipDays}d`,
      lens: 'Slip',
      targetLens: 'slip',
      focusItemId: worstSlip.item.id,
    });
  }

  // 2. At-risk in-progress item
  const atRisk = scoped.find((e) => e.atRisk);
  if (atRisk) {
    items.push({
      id: `risk-${atRisk.item.id}`,
      severity: 'warn',
      title: `${atRisk.item.title} is ${atRisk.progressLag} pts behind`,
      meta: `Checkpoint ${atRisk.latestCheckpoint?.pctComplete ?? 0}% vs expected ${atRisk.expectedPct}%`,
      value: 'At risk',
      lens: 'Status',
      targetLens: 'status',
      focusItemId: atRisk.item.id,
    });
  }

  // 3. Silent scope drop or cancelled item
  const silent = scoped.find(
    (e) =>
      (e.item.status === 'cancelled' || e.item.status === 'descoped') &&
      e.revisions.length === 0,
  );
  if (silent) {
    items.push({
      id: `silent-${silent.item.id}`,
      severity: 'warn',
      title: `Silent drop: ${silent.item.title}`,
      meta: `${silent.item.status} with no recorded Revision reason`,
      value: 'No log',
      lens: 'Churn',
      targetLens: 'churn',
      focusItemId: silent.item.id,
    });
  }

  // 4. Unplanned work share (scope creep)
  items.push({
    id: 'creep-share',
    severity: 'info',
    title: `${snapshot.keptRates.addedCount} late additions (${Math.round(snapshot.keptRates.creepShare * 100)}% creep)`,
    meta: `Kept rate: ${Math.round(snapshot.keptRates.withoutAdded.rate * 100)}% original vs ${Math.round(snapshot.keptRates.withAdded.rate * 100)}% with added`,
    value: `${Math.round(snapshot.keptRates.creepShare * 100)}%`,
    lens: 'Churn',
    targetLens: 'churn',
    focusItemId: scoped.find((e) => e.isAdded)?.item.id ?? null,
  });

  // 5. Final promise-kept rate & Brier calibration
  items.push({
    id: 'kept-rate',
    severity: snapshot.keptRates.withoutAdded.rate >= 0.7 ? 'ok' : 'neutral',
    title: `Promise-kept rate at ${Math.round(snapshot.keptRates.withAdded.rate * 100)}%`,
    meta: `Brier ${snapshot.calibration.brierScore.toFixed(3)} · ${snapshot.keptRates.withdrawnEarlyCount} withdrawn early`,
    value: `${Math.round(snapshot.keptRates.withAdded.rate * 100)}%`,
    lens: 'Status',
    targetLens: 'status',
    focusItemId: scoped[0]?.item.id ?? null,
  });

  return items.slice(0, 5);
}
