import { useEffect, useMemo, useRef } from 'react';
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

export interface BlueprintCanvasProps {
  snapshot: PlanSnapshot;
  lens: PlanLens;
  peelPct: number; // 0..100 (0 = pure January cyanotype, 100 = full vellum as-built)
  focusItemId: string | null;
  label: string;
  onPickItem(itemId: string | null): void;
}

export function BlueprintCanvas({
  snapshot,
  lens,
  peelPct,
  focusItemId,
  label,
  onPickItem,
}: BlueprintCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const colors = useThemeColors();
  const palette = useMemo(() => buildBlueprintPalette(colors), [colors]);
  const rooms = useMemo(() => layoutBlueprint(snapshot.evaluations), [snapshot.evaluations]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = BOARD_W * dpr;
    canvas.height = BOARD_H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 1. Architect's drafting table background + cyanotype sheet
    ctx.fillStyle = palette.tableBg;
    ctx.fillRect(0, 0, BOARD_W, BOARD_H);

    // Cyanotype frame
    ctx.fillStyle = palette.cyanotypeBg;
    ctx.fillRect(18, 18, BOARD_W - 36, BOARD_H - 36);

    // Subtle blueprint grid
    ctx.strokeStyle = palette.cyanotypeGrid;
    ctx.lineWidth = 1;
    for (let x = 24; x < BOARD_W - 18; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, 18);
      ctx.lineTo(x, BOARD_H - 18);
      ctx.stroke();
    }
    for (let y = 24; y < BOARD_H - 18; y += 24) {
      ctx.beginPath();
      ctx.moveTo(18, y);
      ctx.lineTo(BOARD_W - 18, y);
      ctx.stroke();
    }

    // Outer double border
    ctx.strokeStyle = palette.cyanotypeLine;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(24, 24, BOARD_W - 48, BOARD_H - 48);

    // Sheet header stamp
    ctx.fillStyle = palette.cyanotypeText;
    ctx.font = '600 11px ui-monospace, monospace';
    ctx.fillText('SHEET A-01 · LOCKED JANUARY ROADMAP (CYANOTYPE PLAN)', 36, 46);
    ctx.fillText(snapshot.locked ? 'STATUS: FROZEN' : 'STATUS: DRAFT', BOARD_W - 148, 46);

    // Quarterly wings
    const wingGap = 16;
    const wingW = (BOARD_W - WING_PAD_X * 2 - wingGap * 3) / 4;
    for (let q = 1; q <= 4; q++) {
      const wx = WING_PAD_X + (q - 1) * (wingW + wingGap);
      ctx.strokeStyle = palette.cyanotypeLine;
      ctx.lineWidth = 1;
      ctx.strokeRect(wx, WING_TOP, wingW, WING_H);
      ctx.fillStyle = palette.cyanotypeText;
      ctx.font = '600 11px ui-monospace, monospace';
      ctx.fillText(`WING Q${q}`, wx + 10, WING_TOP + 18);
    }

    // Cyanotype room footprints (promised baseline)
    for (const r of rooms) {
      if (r.isAnnex) continue;
      ctx.save();
      ctx.strokeStyle = palette.cyanotypeLine;
      ctx.lineWidth = r.eval.item.id === focusItemId ? 2 : 1;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(r.x, r.y, r.w, r.h);
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(125, 211, 252, 0.10)';
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.fillStyle = palette.cyanotypeText;
      ctx.font = '500 9.5px system-ui, sans-serif';
      const short = r.eval.item.title.length > 15 ? r.eval.item.title.slice(0, 14) + '…' : r.eval.item.title;
      ctx.fillText(short, r.x + 5, r.y + 15);
      ctx.fillStyle = 'rgba(203, 233, 250, 0.72)';
      ctx.font = '9px ui-monospace, monospace';
      ctx.fillText(`${r.eval.item.confidence}% · ${r.eval.item.effortWeeks}w`, r.x + 5, r.y + 28);
      ctx.restore();
    }

    // 2. Translucent tracing-vellum "as-built" overlay clipped by peelPct
    const peelX = 18 + ((BOARD_W - 36) * peelPct) / 100;
    if (peelPct > 1) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(18, 18, peelX - 18, BOARD_H - 36);
      ctx.clip();

      // Vellum sheet wash
      ctx.fillStyle = palette.vellumBg;
      ctx.fillRect(18, 18, BOARD_W - 36, BOARD_H - 36);

      // Fine vellum drafting grid
      ctx.strokeStyle = palette.vellumGrid;
      ctx.lineWidth = 1;
      for (let x = 24; x < BOARD_W - 18; x += 24) {
        ctx.beginPath();
        ctx.moveTo(x, 18);
        ctx.lineTo(x, BOARD_H - 18);
        ctx.stroke();
      }

      ctx.fillStyle = palette.vellumInk;
      ctx.font = '600 11px ui-monospace, monospace';
      ctx.fillText('VELLUM OVERLAY · AS-BUILT DELIVERY & REDLINE DISPLACEMENT', 36, 46);

      // Annex zone label
      ctx.strokeStyle = palette.addedStroke;
      ctx.setLineDash([5, 4]);
      ctx.strokeRect(WING_PAD_X, ANNEX_TOP, BOARD_W - WING_PAD_X * 2, 76);
      ctx.setLineDash([]);
      ctx.fillStyle = palette.vellumInk;
      ctx.font = '600 10px ui-monospace, monospace';
      ctx.fillText('PENCILLED ANNEXES · ADDED > 14 DAYS AFTER QUARTER START', WING_PAD_X + 10, ANNEX_TOP + 15);

      // Draw rooms on vellum
      for (const r of rooms) {
        const ev = r.eval;
        const color = roomColorForLens(ev, lens, palette);
        const focused = ev.item.id === focusItemId;

        if (ev.item.status === 'cancelled' || ev.item.status === 'descoped') {
          // Dashed unbuilt outline
          ctx.save();
          ctx.strokeStyle =
            ev.outcome === 'withdrawn_early' ? palette.withdrawnStroke : palette.droppedStroke;
          ctx.lineWidth = focused ? 2.5 : 1.2;
          ctx.setLineDash([4, 3]);
          ctx.strokeRect(r.x, r.y, r.w, r.h);
          ctx.setLineDash([]);
          ctx.fillStyle = palette.vellumInk;
          ctx.globalAlpha = 0.6;
          ctx.font = '500 9px system-ui, sans-serif';
          const short = ev.item.title.length > 15 ? ev.item.title.slice(0, 14) + '…' : ev.item.title;
          ctx.fillText(short, r.x + 5, r.y + 15);
          ctx.font = '8.5px ui-monospace, monospace';
          ctx.fillText(ev.outcome === 'withdrawn_early' ? 'EARLY WITHDRAW' : 'DROPPED', r.x + 5, r.y + 28);
          ctx.restore();
          continue;
        }

        // Redline displacement vector for slipped items
        if (ev.slipDays > 0) {
          ctx.save();
          ctx.strokeStyle = palette.slippedVector;
          ctx.lineWidth = focused ? 2.4 : 1.5;
          ctx.beginPath();
          ctx.moveTo(r.x + r.w / 2, r.y + r.h / 2);
          ctx.lineTo(r.builtX + r.w / 2, r.builtY + r.h / 2);
          ctx.stroke();
          // Origin anchor dot
          ctx.fillStyle = palette.slippedVector;
          ctx.beginPath();
          ctx.arc(r.x + r.w / 2, r.y + r.h / 2, 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Built room block
        ctx.save();
        ctx.fillStyle = color;
        ctx.globalAlpha = r.isAnnex ? 0.24 : ev.outcome === 'kept' ? 0.28 : 0.34;
        ctx.fillRect(r.builtX, r.builtY, r.w, r.h);
        ctx.globalAlpha = 1;
        ctx.strokeStyle = focused ? palette.focusStroke : color;
        ctx.lineWidth = focused ? 2.6 : r.isAnnex ? 1.4 : 1.5;
        if (r.isAnnex) ctx.setLineDash([3, 2]);
        ctx.strokeRect(r.builtX, r.builtY, r.w, r.h);
        ctx.setLineDash([]);

        // Progress bar for in-progress items
        if (ev.item.status === 'in_progress') {
          const pct = ev.latestCheckpoint?.pctComplete ?? 0;
          ctx.fillStyle = ev.atRisk ? palette.atRiskStroke : palette.inFlightFill;
          ctx.fillRect(r.builtX + 3, r.builtY + r.h - 6, ((r.w - 6) * pct) / 100, 3);
        }

        ctx.fillStyle = palette.vellumInk;
        ctx.font = '600 9.5px system-ui, sans-serif';
        const short = ev.item.title.length > 15 ? ev.item.title.slice(0, 14) + '…' : ev.item.title;
        ctx.fillText(short, r.builtX + 5, r.builtY + 15);
        ctx.font = '9px ui-monospace, monospace';
        const sub =
          ev.slipDays > 0
            ? `+${ev.slipDays}d slip`
            : ev.item.status === 'in_progress'
              ? `${ev.latestCheckpoint?.pctComplete ?? 0}%${ev.atRisk ? ' RISK' : ''}`
              : r.isAnnex
                ? `ADDED · ${ev.item.confidence}%`
                : `KEPT · ${ev.item.confidence}%`;
        ctx.fillText(sub, r.builtX + 5, r.builtY + 28);
        ctx.restore();
      }

      ctx.restore();

      // Vellum peel fold edge line
      if (peelPct < 99.5) {
        ctx.save();
        ctx.strokeStyle = palette.vellumEdge;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(peelX, 18);
        ctx.lineTo(peelX, BOARD_H - 18);
        ctx.stroke();
        ctx.restore();
      }
    }
  }, [palette, rooms, lens, peelPct, focusItemId, snapshot.locked]);

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * BOARD_W;
    const y = ((e.clientY - rect.top) / rect.height) * BOARD_H;

    // Check built positions first, then planned positions
    for (let i = rooms.length - 1; i >= 0; i--) {
      const r = rooms[i];
      if (
        (x >= r.builtX && x <= r.builtX + r.w && y >= r.builtY && y <= r.builtY + r.h) ||
        (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h)
      ) {
        onPickItem(r.eval.item.id);
        return;
      }
    }
    onPickItem(null);
  };

  return (
    <div
      className="flex h-full w-[calc(100%-var(--side-w,0px))] items-center justify-center overflow-hidden p-4 pt-20 pb-24 sm:p-6 sm:pt-24"
      data-testid="blueprint-canvas-wrap"
      data-renderer="canvas"
    >
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={label}
        onClick={handleClick}
        className="max-h-full max-w-full cursor-pointer rounded-xl shadow-lg"
        style={{ aspectRatio: `${BOARD_W} / ${BOARD_H}` }}
      />
    </div>
  );
}
