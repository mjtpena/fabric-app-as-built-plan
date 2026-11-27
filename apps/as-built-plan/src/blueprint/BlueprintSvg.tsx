import { useMemo } from 'react';
import { useThemeColors } from '@x10/shared/ui';

import type { PlanSnapshot } from '../domain/plan';
import type { PlanLens } from '../domain/today';
import {
  ANNEX_TOP,
  BOARD_H,
  BOARD_W,
  layoutBlueprint,
  WING_H,
  WING_PAD_X,
  WING_TOP,
} from './layout';
import { buildBlueprintPalette, roomColorForLens } from './theme';

export interface BlueprintSvgProps {
  snapshot: PlanSnapshot;
  lens: PlanLens;
  focusItemId: string | null;
  label: string;
  onPickItem(itemId: string | null): void;
}

/**
 * Complete SVG fallback (?nowebgl / reduced-motion): renders the cyanotype plan
 * and vellum as-built displacement overlay cleanly in accessible vector graphics.
 */
export function BlueprintSvg({
  snapshot,
  lens,
  focusItemId,
  label,
  onPickItem,
}: BlueprintSvgProps) {
  const colors = useThemeColors();
  const palette = useMemo(() => buildBlueprintPalette(colors), [colors]);
  const rooms = useMemo(() => layoutBlueprint(snapshot.evaluations), [snapshot.evaluations]);

  const wingGap = 16;
  const wingW = (BOARD_W - WING_PAD_X * 2 - wingGap * 3) / 4;

  return (
    <div
      className="flex h-full w-[calc(100%-var(--side-w,0px))] items-center justify-center overflow-hidden p-4 pt-20 pb-24 sm:p-6 sm:pt-24"
      data-testid="blueprint-svg"
      data-renderer="svg"
    >
      <svg
        viewBox={`0 0 ${BOARD_W} ${BOARD_H}`}
        role="img"
        aria-label={label}
        className="max-h-full max-w-full rounded-xl shadow-lg select-none"
        onClick={(e) => {
          if (e.target === e.currentTarget) onPickItem(null);
        }}
      >
        <rect x="0" y="0" width={BOARD_W} height={BOARD_H} fill={palette.cyanotypeBg} />
        <rect
          x="20"
          y="20"
          width={BOARD_W - 40}
          height={BOARD_H - 40}
          fill={palette.vellumBg}
          stroke={palette.cyanotypeLine}
          strokeWidth="1.5"
        />

        <text x="36" y="46" fontSize="11" fontFamily="monospace" fontWeight="600" fill={palette.vellumInk}>
          AS-BUILT BLUEPRINT (SVG) · PLAN VS SHIPPED OVERLAY
        </text>

        {[1, 2, 3, 4].map((q) => {
          const wx = WING_PAD_X + (q - 1) * (wingW + wingGap);
          return (
            <g key={q}>
              <rect
                x={wx}
                y={WING_TOP}
                width={wingW}
                height={WING_H}
                fill="none"
                stroke={palette.cyanotypeLine}
                strokeWidth="1"
              />
              <text x={wx + 10} y={WING_TOP + 18} fontSize="11" fontFamily="monospace" fontWeight="600" fill={palette.vellumInk}>
                WING Q{q}
              </text>
            </g>
          );
        })}

        <rect
          x={WING_PAD_X}
          y={ANNEX_TOP}
          width={BOARD_W - WING_PAD_X * 2}
          height={76}
          fill="none"
          stroke={palette.addedStroke}
          strokeDasharray="5 4"
        />
        <text x={WING_PAD_X + 10} y={ANNEX_TOP + 15} fontSize="10" fontFamily="monospace" fontWeight="600" fill={palette.vellumInk}>
          PENCILLED ANNEXES · LATE ADDITIONS (&gt;14d)
        </text>

        {rooms.map((r) => {
          const ev = r.eval;
          const color = roomColorForLens(ev, lens, palette);
          const focused = ev.item.id === focusItemId;
          const dropped = ev.item.status === 'cancelled' || ev.item.status === 'descoped';
          const short = ev.item.title.length > 15 ? ev.item.title.slice(0, 14) + '…' : ev.item.title;
          return (
            <g
              key={ev.item.id}
              role="button"
              tabIndex={0}
              aria-label={`${ev.item.title}: promised ${ev.quarterEnd}, actual ${ev.item.shippedOn ? ev.item.shippedOn.slice(0, 10) : ev.item.status}`}
              className="cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                onPickItem(ev.item.id);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onPickItem(ev.item.id);
                }
              }}
            >
              {ev.slipDays > 0 && (
                <line
                  x1={r.x + r.w / 2}
                  y1={r.y + r.h / 2}
                  x2={r.builtX + r.w / 2}
                  y2={r.builtY + r.h / 2}
                  stroke={palette.slippedVector}
                  strokeWidth={focused ? 2.5 : 1.5}
                />
              )}
              <rect
                x={dropped ? r.x : r.builtX}
                y={dropped ? r.y : r.builtY}
                width={r.w}
                height={r.h}
                fill={dropped ? 'none' : color}
                fillOpacity={dropped ? 0 : 0.28}
                stroke={focused ? palette.focusStroke : dropped ? palette.droppedStroke : color}
                strokeWidth={focused ? 2.5 : 1.3}
                strokeDasharray={dropped || r.isAnnex ? '4 3' : undefined}
              />
              <text
                x={(dropped ? r.x : r.builtX) + 5}
                y={(dropped ? r.y : r.builtY) + 15}
                fontSize="9.5"
                fontWeight="600"
                fill={palette.vellumInk}
              >
                {short}
              </text>
              <text
                x={(dropped ? r.x : r.builtX) + 5}
                y={(dropped ? r.y : r.builtY) + 28}
                fontSize="8.5"
                fontFamily="monospace"
                fill={palette.vellumInk}
                opacity="0.78"
              >
                {ev.slipDays > 0 ? `+${ev.slipDays}d slip` : ev.outcome.replace('_', ' ')}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
