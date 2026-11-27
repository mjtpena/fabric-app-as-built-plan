import { describe, expect, it } from 'vitest';

import type { Checkpoint, Revision, RoadmapItem } from '../model';
import {
  computeCalibration,
  computeKeptRates,
  computeTeamMultipliers,
  evaluateAllItems,
  evaluatePromiseOutcome,
  evaluateRisk,
  isAddedLate,
} from './rules';

function makeItem(overrides: Partial<RoadmapItem>): RoadmapItem {
  return {
    id: 'item-1',
    title: 'Sample promise',
    team: 'Core Platform',
    promisedQuarter: '2026-01-01T00:00:00.000Z',
    promisedOn: '2026-01-05T00:00:00.000Z',
    plannedStart: '2026-01-12T00:00:00.000Z',
    confidence: 80,
    effortWeeks: 6,
    status: 'shipped',
    startedOn: '2026-01-12T00:00:00.000Z',
    shippedOn: '2026-03-20T00:00:00.000Z',
    ownerSub: 'u1',
    ownerName: 'Marcus Chen',
    ...overrides,
  };
}

describe('Rule 1: Kept, slip days, and early withdrawal', () => {
  it('AC1: shipped on last day of quarter is kept; day after quarter end is broken with 1 slip day', () => {
    const onLastDay = makeItem({ shippedOn: '2026-03-31T12:00:00.000Z' });
    expect(evaluatePromiseOutcome(onLastDay, [], '2026-12-01T00:00:00Z')).toEqual({
      outcome: 'kept',
      slipDays: 0,
    });

    const dayAfter = makeItem({ shippedOn: '2026-04-01T12:00:00.000Z', status: 'slipped' });
    expect(evaluatePromiseOutcome(dayAfter, [], '2026-12-01T00:00:00Z')).toEqual({
      outcome: 'broken',
      slipDays: 1,
    });
  });

  it('AC2: cancelled 30 days before quarter end with reason is withdrawn_early; 20 days before is broken', () => {
    const cancelled = makeItem({
      status: 'cancelled',
      shippedOn: null,
      promisedQuarter: '2026-01-01T00:00:00.000Z', // quarter ends 2026-03-31
    });
    const rev30DaysBefore: Revision = {
      id: 'r1',
      itemId: cancelled.id,
      on: '2026-03-01T12:00:00.000Z', // 30 days before 2026-03-31
      field: 'status',
      fromValue: 'in_progress',
      toValue: 'cancelled',
      reason: 'Superseded by upstream API change',
      ownerSub: 'u1',
    };
    expect(evaluatePromiseOutcome(cancelled, [rev30DaysBefore], '2026-12-01T00:00:00Z')).toEqual({
      outcome: 'withdrawn_early',
      slipDays: 0,
    });

    const rev20DaysBefore: Revision = {
      ...rev30DaysBefore,
      id: 'r2',
      on: '2026-03-11T12:00:00.000Z', // 20 days before 2026-03-31 (< 28)
    };
    expect(evaluatePromiseOutcome(cancelled, [rev20DaysBefore], '2026-12-01T00:00:00Z')).toEqual({
      outcome: 'broken',
      slipDays: 0,
    });
  });
});

describe('Rule 2: Calibration (Brier score & bucket overconfidence)', () => {
  it('AC3: Brier score and bucket overconfidence equal hand-computed values', () => {
    // 4 items:
    // - 90% kept (o=1): (0.9 - 1)^2 = 0.01
    // - 90% broken (o=0): (0.9 - 0)^2 = 0.81
    // - 70% kept (o=1): (0.7 - 1)^2 = 0.09
    // - 60% broken (o=0): (0.6 - 0)^2 = 0.36
    // Mean Brier = (0.01 + 0.81 + 0.09 + 0.36) / 4 = 1.27 / 4 = 0.3175
    const items: RoadmapItem[] = [
      makeItem({ id: 'a', confidence: 90, shippedOn: '2026-03-10T00:00:00Z' }),
      makeItem({ id: 'b', confidence: 90, status: 'slipped', shippedOn: '2026-04-20T00:00:00Z' }),
      makeItem({ id: 'c', confidence: 70, shippedOn: '2026-03-15T00:00:00Z' }),
      makeItem({ id: 'd', confidence: 60, status: 'cancelled', shippedOn: null }),
    ];
    const evals = evaluateAllItems(items, [], [], '2026-12-01T00:00:00Z');
    const cal = computeCalibration(evals);

    expect(cal.scoredCount).toBe(4);
    expect(cal.brierScore).toBeCloseTo(0.3175, 6);

    const high = cal.buckets.find((b) => b.id === 'high')!;
    // 2 items at 90%, 1 kept => meanP = 0.90, hitRate = 0.50, overconfidence = +0.40
    expect(high.meanConfidence).toBeCloseTo(0.9, 6);
    expect(high.hitRate).toBeCloseTo(0.5, 6);
    expect(high.overconfidence).toBeCloseTo(0.4, 6);
  });
});

describe('Rule 3: Planning fallacy geometric mean multiplier', () => {
  it('computes geometric mean of actualWeeks / plannedWeeks per team', () => {
    // Item 1: planned 4w, actual 8w (56d) => ratio 2.0
    // Item 2: planned 4w, actual 2w (14d) => ratio 0.5
    // Geometric mean = sqrt(2.0 * 0.5) = 1.0
    const items = [
      makeItem({ id: 'a', team: 'Studio UX', effortWeeks: 4, startedOn: '2026-01-01T00:00:00Z', shippedOn: '2026-02-26T00:00:00Z' }),
      makeItem({ id: 'b', team: 'Studio UX', effortWeeks: 4, startedOn: '2026-01-01T00:00:00Z', shippedOn: '2026-01-15T00:00:00Z' }),
    ];
    const evals = evaluateAllItems(items, [], [], '2026-12-01T00:00:00Z');
    const mults = computeTeamMultipliers(evals);
    expect(mults[0].team).toBe('Studio UX');
    expect(mults[0].multiplier).toBeCloseTo(1.0, 4);
  });
});

describe('Rule 4: Scope creep ("added" late) & dual kept rate', () => {
  it('AC4: item committed 20 days into quarter is added, and kept rate shows with and without it', () => {
    const origKept = makeItem({ id: '1', promisedOn: '2026-01-05T00:00:00Z', shippedOn: '2026-03-10T00:00:00Z' });
    const origBroken = makeItem({ id: '2', promisedOn: '2026-01-05T00:00:00Z', status: 'slipped', shippedOn: '2026-04-15T00:00:00Z' });
    const addedKept = makeItem({ id: '3', promisedOn: '2026-01-21T00:00:00Z', shippedOn: '2026-03-20T00:00:00Z' }); // 20 days after Jan 1

    expect(isAddedLate(origKept)).toBe(false);
    expect(isAddedLate(addedKept)).toBe(true);

    const evals = evaluateAllItems([origKept, origBroken, addedKept], [], [], '2026-12-01T00:00:00Z');
    const rates = computeKeptRates(evals);
    // Without added: 1 / 2 = 50%; With added: 2 / 3 = 66.7%
    expect(rates.withoutAdded.rate).toBeCloseTo(0.5, 6);
    expect(rates.withAdded.rate).toBeCloseTo(2 / 3, 6);
    expect(rates.addedCount).toBe(1);
  });
});

describe('Rule 5: In-progress risk deviation', () => {
  it('flags an in-progress item more than 20 points behind linear expected progress', () => {
    const item = makeItem({
      id: 'ip1',
      status: 'in_progress',
      promisedQuarter: '2026-10-01T00:00:00Z', // Q4 ends 2026-12-31
      plannedStart: '2026-10-01T00:00:00Z',
      shippedOn: null,
    });
    const cp: Checkpoint = {
      id: 'cp1',
      itemId: 'ip1',
      on: '2026-12-01T00:00:00Z',
      pctComplete: 35,
      ownerSub: 'u1',
    };
    // On Dec 1 (~66% through Q4), 35% is ~31 pts behind (> 20) => atRisk
    const res = evaluateRisk(item, [cp], '2026-12-01T00:00:00Z');
    expect(res.atRisk).toBe(true);
    expect(res.progressLag).toBeGreaterThan(20);
  });
});
