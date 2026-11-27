import { X } from 'lucide-react';
import { Badge, FloatingPanel, IconButton } from '@x10/shared/ui';

import { STATUS_LABELS } from '../domain/config';
import type { ItemEvaluation } from '../domain/rules';

export interface BlueprintInspectorProps {
  evaluation: ItemEvaluation;
  onClose(): void;
}

export function BlueprintInspector({ evaluation, onClose }: BlueprintInspectorProps) {
  const { item } = evaluation;
  const tone =
    evaluation.outcome === 'kept'
      ? 'ok'
      : evaluation.slipDays > 0 || evaluation.atRisk
        ? 'warn'
        : evaluation.outcome === 'withdrawn_early'
          ? 'info'
          : evaluation.outcome === 'broken'
            ? 'bad'
            : 'neutral';

  return (
    <FloatingPanel className="w-76 p-3.5 sm:w-84" data-testid="blueprint-inspector">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted">
            {item.team} · {item.ownerName}
          </p>
          <h3 className="mt-0.5 text-sm font-semibold text-fg">{item.title}</h3>
        </div>
        <IconButton label="Close inspector" icon={<X size={14} />} size="sm" onClick={onClose} />
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <Badge tone={tone}>{STATUS_LABELS[item.status]}</Badge>
        {evaluation.isAdded && <Badge tone="brand">Added late</Badge>}
        {evaluation.outcome === 'withdrawn_early' && <Badge tone="info">Withdrawn early</Badge>}
        {evaluation.atRisk && <Badge tone="warn">At risk</Badge>}
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
        <div className="flex justify-between">
          <dt className="text-muted">Promised by</dt>
          <dd className="font-mono font-medium text-fg" data-testid="inspector-promised">
            {evaluation.quarterEnd}
          </dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted">Actual ship</dt>
          <dd className="font-mono font-medium text-fg" data-testid="inspector-actual">
            {item.shippedOn ? item.shippedOn.slice(0, 10) : '—'}
          </dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted">Slip days</dt>
          <dd className="font-mono font-medium text-fg">{evaluation.slipDays}d</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted">Confidence</dt>
          <dd className="font-mono font-medium text-fg">{item.confidence}%</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted">Planned effort</dt>
          <dd className="font-mono font-medium text-fg">{item.effortWeeks}w</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted">Revisions</dt>
          <dd className="font-mono font-medium text-fg">{evaluation.revisions.length}</dd>
        </div>
      </dl>

      {evaluation.revisions.length > 0 && (
        <div className="mt-2.5 border-t border-line pt-2 text-xs text-muted">
          Latest revision: {evaluation.revisions[evaluation.revisions.length - 1].reason}
        </div>
      )}
    </FloatingPanel>
  );
}
