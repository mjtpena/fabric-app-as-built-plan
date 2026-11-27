import { Badge, Table, TableWrap, Td, Th, Tr } from '@x10/shared/ui';

import { STATUS_LABELS } from '../domain/config';
import type { ItemEvaluation } from '../domain/rules';

export interface BlueprintListProps {
  evaluations: ItemEvaluation[];
  focusItemId: string | null;
  onSelect(itemId: string): void;
}

export function BlueprintList({ evaluations, focusItemId, onSelect }: BlueprintListProps) {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-12 pt-24 sm:px-6">
      <TableWrap>
        <Table>
          <thead>
            <Tr>
              <Th>Item</Th>
              <Th>Team</Th>
              <Th>Promised by</Th>
              <Th>Actual ship</Th>
              <Th>Outcome</Th>
              <Th numeric>Slip</Th>
              <Th numeric>Confidence</Th>
            </Tr>
          </thead>
          <tbody>
            {evaluations.map((ev) => {
              const selected = ev.item.id === focusItemId;
              const tone =
                ev.outcome === 'kept'
                  ? 'ok'
                  : ev.slipDays > 0 || ev.atRisk
                    ? 'warn'
                    : ev.outcome === 'withdrawn_early'
                      ? 'info'
                      : ev.outcome === 'broken'
                        ? 'bad'
                        : 'neutral';
              return (
                <Tr
                  key={ev.item.id}
                  className={selected ? 'bg-accent-3/60' : undefined}
                  onClick={() => onSelect(ev.item.id)}
                >
                  <Td>
                    <button
                      type="button"
                      className="text-left font-medium text-fg hover:text-accent-11 focus:underline"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelect(ev.item.id);
                      }}
                    >
                      {ev.item.title}
                    </button>
                    {ev.isAdded && (
                      <span className="ml-2 font-mono text-[11px] text-accent-11">ADDED</span>
                    )}
                  </Td>
                  <Td className="text-muted">{ev.item.team}</Td>
                  <Td className="whitespace-nowrap font-mono text-xs">{ev.quarterEnd}</Td>
                  <Td className="whitespace-nowrap font-mono text-xs">
                    {ev.item.shippedOn ? ev.item.shippedOn.slice(0, 10) : '—'}
                  </Td>
                  <Td>
                    <Badge tone={tone}>
                      {ev.outcome === 'withdrawn_early'
                        ? 'Withdrawn early'
                        : STATUS_LABELS[ev.item.status]}
                    </Badge>
                  </Td>
                  <Td numeric>{ev.slipDays > 0 ? `+${ev.slipDays}d` : '0d'}</Td>
                  <Td numeric>{ev.item.confidence}%</Td>
                </Tr>
              );
            })}
          </tbody>
        </Table>
      </TableWrap>
    </div>
  );
}
