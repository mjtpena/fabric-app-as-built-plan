import { quarterNumber, type ItemEvaluation } from '../domain/rules';

export interface BlueprintRoom {
  eval: ItemEvaluation;
  quarter: 1 | 2 | 3 | 4;
  // Plan coordinates (in 1000 x 560 virtual drafting space)
  x: number;
  y: number;
  w: number;
  h: number;
  // As-built destination coordinates (shifted right for slipped items)
  builtX: number;
  builtY: number;
  isAnnex: boolean; // true for unplanned late additions (Rule 4)
}

export const BOARD_W = 1040;
export const BOARD_H = 560;
export const WING_PAD_X = 36;
export const WING_TOP = 64;
export const WING_H = 344;
export const ANNEX_TOP = 434;

export function layoutBlueprint(evaluations: ItemEvaluation[]): BlueprintRoom[] {
  const rooms: BlueprintRoom[] = [];
  const wingGap = 16;
  const wingW = (BOARD_W - WING_PAD_X * 2 - wingGap * 3) / 4;

  const byQuarter: Record<1 | 2 | 3 | 4, ItemEvaluation[]> = { 1: [], 2: [], 3: [], 4: [] };
  const annexes: ItemEvaluation[] = [];

  for (const ev of evaluations) {
    if (ev.isAdded) {
      annexes.push(ev);
    } else {
      byQuarter[quarterNumber(ev.item.promisedQuarter)].push(ev);
    }
  }

  for (const q of [1, 2, 3, 4] as const) {
    const list = byQuarter[q];
    const wingX = WING_PAD_X + (q - 1) * (wingW + wingGap);
    const cols = 2;
    const innerPad = 12;
    const cellGap = 8;
    const cellW = (wingW - innerPad * 2 - cellGap * (cols - 1)) / cols;
    const rows = Math.max(1, Math.ceil(list.length / cols));
    const cellH = Math.min(44, (WING_H - 36 - cellGap * (rows - 1)) / rows);

    list.forEach((ev, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = wingX + innerPad + col * (cellW + cellGap);
      const y = WING_TOP + 28 + row * (cellH + cellGap);

      // Slipped items cast an offset vector rightward into the next quarter wing
      const slipShiftX = ev.slipDays > 0 ? Math.min(wingW * 0.92, 26 + ev.slipDays * 2.4) : 0;
      const slipShiftY = ev.slipDays > 0 ? (idx % 2 === 0 ? -4 : 4) : 0;

      rooms.push({
        eval: ev,
        quarter: q,
        x,
        y,
        w: cellW,
        h: cellH,
        builtX: Math.min(BOARD_W - cellW - 14, x + slipShiftX),
        builtY: y + slipShiftY,
        isAnnex: false,
      });
    });
  }

  // Pencilled annexes along the south margin outside the original January frame
  const annexCount = Math.max(1, annexes.length);
  const annexGap = 10;
  const annexW = Math.min(118, (BOARD_W - WING_PAD_X * 2 - annexGap * (annexCount - 1)) / annexCount);

  annexes.forEach((ev, idx) => {
    const x = WING_PAD_X + idx * (annexW + annexGap);
    const y = ANNEX_TOP + 22;
    const slipShiftX = ev.slipDays > 0 ? Math.min(48, 16 + ev.slipDays) : 0;
    rooms.push({
      eval: ev,
      quarter: quarterNumber(ev.item.promisedQuarter),
      x,
      y,
      w: annexW,
      h: 44,
      builtX: Math.min(BOARD_W - annexW - 14, x + slipShiftX),
      builtY: y,
      isAnnex: true,
    });
  });

  return rooms;
}
