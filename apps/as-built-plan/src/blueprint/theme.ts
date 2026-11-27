import type { ThemeColors } from '@x10/shared/ui';

import type { ItemEvaluation } from '../domain/rules';
import type { PlanLens } from '../domain/today';

export interface BlueprintPalette {
  isDark: boolean;
  tableBg: string;
  cyanotypeBg: string;
  cyanotypeGrid: string;
  cyanotypeLine: string;
  cyanotypeText: string;
  vellumBg: string;
  vellumEdge: string;
  vellumGrid: string;
  vellumInk: string;
  keptFill: string;
  keptStroke: string;
  slippedVector: string;
  slippedFill: string;
  droppedStroke: string;
  withdrawnStroke: string;
  addedFill: string;
  addedStroke: string;
  inFlightFill: string;
  atRiskStroke: string;
  focusStroke: string;
  teamColors: Record<string, string>;
}

/**
 * Architect's drafting table palette (dark: midnight cyanotype + warm drafting vellum;
 * light: classic Prussian-blue cyanotype + crisp translucent architectural vellum).
 * Zero red+green pairing: sky-blue cyanotype, warm ochre/amber redlines, and slate ink.
 */
export function buildBlueprintPalette(colors: ThemeColors): BlueprintPalette {
  if (colors.dark) {
    return {
      isDark: true,
      tableBg: '#0b1420',
      cyanotypeBg: '#0c233a',
      cyanotypeGrid: 'rgba(116, 189, 232, 0.12)',
      cyanotypeLine: '#5cb4e4',
      cyanotypeText: '#cbe9fa',
      vellumBg: 'rgba(26, 36, 48, 0.88)',
      vellumEdge: '#7dd3fc',
      vellumGrid: 'rgba(148, 184, 212, 0.1)',
      vellumInk: '#e8f2f9',
      keptFill: '#38bdf8',
      keptStroke: '#bae6fd',
      slippedVector: '#f59e0b',
      slippedFill: '#fbbf24',
      droppedStroke: '#64748b',
      withdrawnStroke: '#94a3b8',
      addedFill: '#a78bfa',
      addedStroke: '#ddd6fe',
      inFlightFill: '#2dd4bf',
      atRiskStroke: '#f59e0b',
      focusStroke: '#ffffff',
      teamColors: {
        'Core Platform': '#38bdf8',
        'Data Mesh': '#a78bfa',
        'Studio UX': '#f59e0b',
      },
    };
  }

  return {
    isDark: false,
    tableBg: '#e7eef4',
    cyanotypeBg: '#123b63',
    cyanotypeGrid: 'rgba(186, 230, 253, 0.16)',
    cyanotypeLine: '#7dd3fc',
    cyanotypeText: '#e0f2fe',
    vellumBg: 'rgba(250, 248, 243, 0.90)',
    vellumEdge: '#0284c7',
    vellumGrid: 'rgba(15, 45, 74, 0.08)',
    vellumInk: '#0f2537',
    keptFill: '#0284c7',
    keptStroke: '#075985',
    slippedVector: '#d97706',
    slippedFill: '#f59e0b',
    droppedStroke: '#64748b',
    withdrawnStroke: '#94a3b8',
    addedFill: '#7c3aed',
    addedStroke: '#5b21b6',
    inFlightFill: '#0d9488',
    atRiskStroke: '#d97706',
    focusStroke: '#0369a1',
    teamColors: {
      'Core Platform': '#0284c7',
      'Data Mesh': '#7c3aed',
      'Studio UX': '#c98216',
    },
  };
}

export function roomColorForLens(
  ev: ItemEvaluation,
  lens: PlanLens,
  palette: BlueprintPalette,
): string {
  switch (lens) {
    case 'status':
      if (ev.outcome === 'kept') return palette.keptFill;
      if (ev.slipDays > 0) return palette.slippedFill;
      if (ev.outcome === 'in_flight') return ev.atRisk ? palette.atRiskStroke : palette.inFlightFill;
      if (ev.outcome === 'withdrawn_early') return palette.withdrawnStroke;
      return palette.droppedStroke;
    case 'slip':
      if (ev.slipDays >= 21) return palette.slippedVector;
      if (ev.slipDays > 0) return palette.slippedFill;
      return palette.keptFill;
    case 'team':
      return palette.teamColors[ev.item.team] ?? palette.keptFill;
    case 'churn':
      if (ev.isAdded) return palette.addedFill;
      if (ev.revisions.length > 0) return palette.slippedFill;
      return palette.keptFill;
    case 'quarter':
      return palette.keptFill;
  }
}
