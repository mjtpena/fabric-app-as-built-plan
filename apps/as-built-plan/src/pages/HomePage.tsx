import { useCallback, useEffect, useMemo, useState } from 'react';
import { HelpCircle } from 'lucide-react';
import { AppShell, useApp } from '@x10/shared/runtime';
import { useAsync, usePolling } from '@x10/shared/lib';
import {
  Dialog,
  FloatingPanel,
  IconButton,
  Kbd,
  Legend,
  LensBar,
  StageMessage,
  StagePage,
  TodayPanel,
  ViewAsSwitch,
  ViewToggle,
  supportsWebGL,
  useHotkeys,
  useReducedMotion,
  useThemeColors,
  type LegendItem,
  type LensOption,
} from '@x10/shared/ui';

import { BlueprintCanvas } from '../blueprint/BlueprintCanvas';
import { BlueprintInspector } from '../blueprint/BlueprintInspector';
import { BlueprintList } from '../blueprint/BlueprintList';
import { BlueprintSvg } from '../blueprint/BlueprintSvg';
import { buildBlueprintPalette } from '../blueprint/theme';
import { loadPlanSnapshot } from '../domain/plan';
import {
  buildTodayItems,
  type PlanLens,
  type PlanRole,
  type PlanTodayItem,
} from '../domain/today';
import type { Schema } from '../model';

const LENSES: LensOption<PlanLens>[] = [
  { value: 'status', label: 'Status', description: 'Kept, slipped, dropped, withdrawn early, and in-progress' },
  { value: 'slip', label: 'Slip', description: 'Redline displacement vectors by slip magnitude' },
  { value: 'team', label: 'Team', description: 'Core Platform, Data Mesh, and Studio UX' },
  { value: 'churn', label: 'Churn', description: 'Revised items and late-added annexes' },
  { value: 'quarter', label: 'Quarter', description: 'Quarterly wings Q1–Q4' },
];

const ROLES: { value: PlanRole; label: string }[] = [
  { value: 'lead', label: 'Lead' },
  { value: 'owner', label: 'Owner' },
];

export function HomePage() {
  const { store, me } = useApp<Schema>();
  const colors = useThemeColors();
  const palette = useMemo(() => buildBlueprintPalette(colors), [colors]);
  const reduced = useReducedMotion();

  const [view, setView] = useState<'stage' | 'list'>('stage');
  const [lens, setLens] = useState<PlanLens>('status');
  const [role, setRole] = useState<PlanRole>(me.isAdmin ? 'lead' : 'owner');
  const [peelPct, setPeelPct] = useState<number>(82);
  const [focusItemId, setFocusItemId] = useState<string | null>(null);
  const [sideOpen, setSideOpen] = useState(true);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  useEffect(() => {
    setRole(me.isAdmin ? 'lead' : 'owner');
  }, [me.isAdmin]);

  const loader = useCallback(() => loadPlanSnapshot(store), [store]);
  const state = useAsync(loader, [loader]);
  usePolling(state.reload, 5000);

  const snapshot = state.data ?? null;
  const effectiveRole: PlanRole = me.isAdmin ? role : 'owner';
  const effectiveViewerSub = effectiveRole === 'owner' && me.isAdmin ? 'demo-owner' : me.sub;

  const today = useMemo(
    () => (snapshot ? buildTodayItems(snapshot, effectiveRole, effectiveViewerSub) : []),
    [snapshot, effectiveRole, effectiveViewerSub],
  );

  const focusedEval = useMemo(
    () =>
      snapshot && focusItemId
        ? snapshot.evaluations.find((e) => e.item.id === focusItemId) ?? null
        : null,
    [snapshot, focusItemId],
  );

  // Use Canvas normally; ?nowebgl switches cleanly to the complete SVG fallback
  const useCanvas = supportsWebGL();

  const clearFocus = useCallback(() => setFocusItemId(null), []);

  useHotkeys({
    escape: () => {
      if (shortcutsOpen) setShortcutsOpen(false);
      else clearFocus();
    },
    'shift+?': () => setShortcutsOpen((o) => !o),
  });

  const legendItems = useMemo<LegendItem[]>(() => {
    switch (lens) {
      case 'status':
        return [
          { label: 'Kept (flush over plan)', color: palette.keptFill, shape: 'square' },
          { label: 'Slipped (redline vector)', color: palette.slippedVector, shape: 'line' },
          { label: 'Dropped / cancelled', color: palette.droppedStroke, shape: 'ring' },
          { label: 'Late annex (>14d)', color: palette.addedFill, shape: 'square' },
        ];
      case 'slip':
        return [
          { label: '21+ days slipped', color: palette.slippedVector, shape: 'line' },
          { label: '1–20 days slipped', color: palette.slippedFill, shape: 'line' },
          { label: 'On time (0d slip)', color: palette.keptFill, shape: 'square' },
        ];
      case 'team':
        return [
          { label: 'Core Platform', color: palette.teamColors['Core Platform'], shape: 'dot' },
          { label: 'Data Mesh', color: palette.teamColors['Data Mesh'], shape: 'dot' },
          { label: 'Studio UX', color: palette.teamColors['Studio UX'], shape: 'dot' },
        ];
      case 'churn':
        return [
          { label: 'Late addition (annex)', color: palette.addedFill, shape: 'square' },
          { label: 'Revised commitment', color: palette.slippedFill, shape: 'dot' },
          { label: 'Unchanged baseline', color: palette.keptFill, shape: 'dot' },
        ];
      case 'quarter':
        return [
          { label: 'Quarterly wing Q1–Q4', color: palette.cyanotypeLine, shape: 'square' },
          { label: 'Vellum peel edge', color: palette.vellumEdge, shape: 'line' },
        ];
    }
  }, [lens, palette]);

  const handleTodaySelect = (item: PlanTodayItem) => {
    setLens(item.targetLens);
    setFocusItemId(item.focusItemId);
    if (view === 'list') setView('stage');
  };

  const metaText = snapshot
    ? `${snapshot.items.length} promises · ${Math.round(snapshot.keptRates.withAdded.rate * 100)}% kept (${Math.round(snapshot.keptRates.withoutAdded.rate * 100)}% excl. added) · Brier ${snapshot.calibration.brierScore.toFixed(3)}`
    : 'Unrolling the blueprint…';

  const stageNode =
    state.loading && !snapshot ? (
      <StageMessage title="Unrolling the blueprint…">
        Loading locked January commitments, revisions, checkpoints, and ship dates.
      </StageMessage>
    ) : state.error ? (
      <StageMessage title="Unable to load As-Built Plan">{state.error.message}</StageMessage>
    ) : !snapshot ? null : (
      <div className="relative h-full w-full">
        {useCanvas && !reduced ? (
          <BlueprintCanvas
            snapshot={snapshot}
            lens={lens}
            peelPct={peelPct}
            focusItemId={focusItemId}
            label="Vellum blueprint overlay comparing January roadmap promises against as-built shipped items"
            onPickItem={setFocusItemId}
          />
        ) : (
          <BlueprintSvg
            snapshot={snapshot}
            lens={lens}
            focusItemId={focusItemId}
            label="Vellum blueprint overlay comparing January roadmap promises against as-built shipped items"
            onPickItem={setFocusItemId}
          />
        )}

        {useCanvas && !reduced && (
          <FloatingPanel className="pointer-events-auto absolute left-4 top-24 z-10 flex items-center gap-3 px-3 py-1.5 sm:left-6 sm:top-28">
            <label htmlFor="vellum-peel" className="text-[11px] font-medium uppercase tracking-wider text-muted">
              Vellum peel
            </label>
            <input
              id="vellum-peel"
              data-testid="vellum-slider"
              type="range"
              min={0}
              max={100}
              value={peelPct}
              onChange={(e) => setPeelPct(Number(e.target.value))}
              className="w-28 accent-[var(--accent-9)] sm:w-36"
            />
            <span className="w-8 text-right font-mono text-xs text-fg">{peelPct}%</span>
          </FloatingPanel>
        )}

        {focusedEval && (
          <div className="pointer-events-auto absolute left-4 top-36 z-20 sm:left-6 sm:top-40">
            <BlueprintInspector evaluation={focusedEval} onClose={clearFocus} />
          </div>
        )}
      </div>
    );

  return (
    <AppShell immersive>
      <StagePage
        label="Vellum blueprint overlay"
        view={view}
        background={palette.tableBg}
        title="The vellum blueprint"
        meta={metaText}
        breadcrumb={
          focusedEval
            ? [
                { label: 'Blueprint', onClick: clearFocus },
                { label: focusedEval.item.team },
                { label: focusedEval.item.title },
              ]
            : [{ label: 'Blueprint', onClick: clearFocus }, { label: snapshot?.locked ? 'Locked baseline' : 'Draft baseline' }]
        }
        topRight={
          <div className="flex items-center gap-1.5">
            <IconButton
              label="Keyboard shortcuts"
              icon={<HelpCircle size={15} />}
              size="sm"
              variant="secondary"
              onClick={() => setShortcutsOpen(true)}
            />
            <ViewToggle
              value={view}
              onChange={setView}
              stageLabel="Blueprint"
              listLabel="Ledger"
              glass={view === 'stage'}
            />
          </div>
        }
        lenses={<LensBar lenses={LENSES} value={lens} onChange={setLens} />}
        legend={<Legend title="Drafting key" items={legendItems} collapsible />}
        bottomRight={
          me.isAdmin ? <ViewAsSwitch options={ROLES} value={role} onChange={setRole} /> : undefined
        }
        side={
          <TodayPanel
            bare
            items={today}
            activeId={
              focusItemId ? today.find((t) => t.focusItemId === focusItemId)?.id ?? null : null
            }
            onSelect={(it) => handleTodaySelect(it as PlanTodayItem)}
          />
        }
        sideTitle="Today"
        sideCount={today.length}
        sideOpen={sideOpen}
        onSideOpenChange={setSideOpen}
        stage={stageNode}
        list={
          snapshot ? (
            <BlueprintList
              evaluations={snapshot.evaluations}
              focusItemId={focusItemId}
              onSelect={(id) => {
                setFocusItemId(id);
                setView('stage');
              }}
            />
          ) : null
        }
      />

      <Dialog open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} title="Keyboard shortcuts">
        <div className="space-y-2 text-sm">
          <div className="flex items-center justify-between py-1">
            <span className="text-muted">Switch lens (Status, Slip, Team, Churn, Quarter)</span>
            <span className="flex gap-1"><Kbd>1</Kbd>–<Kbd>5</Kbd></span>
          </div>
          <div className="flex items-center justify-between py-1">
            <span className="text-muted">Toggle View as (Lead / Owner)</span>
            <Kbd>V</Kbd>
          </div>
          <div className="flex items-center justify-between py-1">
            <span className="text-muted">Clear focused room</span>
            <Kbd>Esc</Kbd>
          </div>
          <div className="flex items-center justify-between py-1">
            <span className="text-muted">Show shortcuts</span>
            <Kbd>?</Kbd>
          </div>
        </div>
      </Dialog>
    </AppShell>
  );
}
