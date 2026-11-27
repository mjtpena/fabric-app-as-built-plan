import { useCallback, useState } from 'react';
import { AppShell, useApp } from '@x10/shared/runtime';
import { useAsync } from '@x10/shared/lib';
import {
  Badge,
  Button,
  Card,
  DataState,
  Field,
  InlineError,
  Input,
  PageHeader,
  Progress,
  Section,
  Select,
  Table,
  TableWrap,
  Td,
  Th,
  Toast,
  Tr,
} from '@x10/shared/ui';

import { addCheckpoint, loadPlanSnapshot, recordArrival } from '../domain/plan';
import type { Schema } from '../model';

export function ArrivalsPage() {
  const { store, me } = useApp<Schema>();
  const loader = useCallback(() => loadPlanSnapshot(store), [store]);
  const state = useAsync(loader, [loader]);

  const [shipItemId, setShipItemId] = useState('');
  const [shippedOn, setShippedOn] = useState(new Date().toISOString().slice(0, 10));
  const [cpItemId, setCpItemId] = useState('');
  const [pctComplete, setPctComplete] = useState('60');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const handleShip = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shipItemId) return;
    setError(null);
    setBusy(true);
    try {
      await recordArrival(store, me, shipItemId, shippedOn);
      setToast('Arrival date recorded.');
      await state.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to mark shipped.');
    } finally {
      setBusy(false);
    }
  };

  const handleCheckpoint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cpItemId) return;
    setError(null);
    setBusy(true);
    try {
      await addCheckpoint(store, me, cpItemId, Number(pctComplete) || 0);
      setToast('Checkpoint logged.');
      await state.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add checkpoint.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        <PageHeader
          title="Arrivals"
          subtitle="Mark promised items shipped and log progress checkpoints for in-flight work."
        />

        <DataState state={state}>
          {(snapshot) => {
            const active = snapshot.evaluations.filter(
              (e) => e.item.status === 'planned' || e.item.status === 'in_progress',
            );
            return (
              <>
                {error && <InlineError error={error} />}

                <div className="grid gap-6 md:grid-cols-2">
                  <Section title="Mark item shipped">
                    <Card>
                      <form onSubmit={handleShip} className="space-y-4">
                        <Field label="Item" htmlFor="ship-item">
                          <Select
                            id="ship-item"
                            value={shipItemId}
                            onChange={(e) => setShipItemId(e.target.value)}
                            required
                          >
                            <option value="">Choose an open item…</option>
                            {active.map((e) => (
                              <option key={e.item.id} value={e.item.id}>
                                {e.item.title} (due {e.quarterEnd})
                              </option>
                            ))}
                          </Select>
                        </Field>
                        <Field label="Shipped date" htmlFor="ship-date">
                          <Input
                            id="ship-date"
                            type="date"
                            value={shippedOn}
                            onChange={(e) => setShippedOn(e.target.value)}
                            required
                          />
                        </Field>
                        <Button type="submit" disabled={busy} className="w-full">
                          Record arrival
                        </Button>
                      </form>
                    </Card>
                  </Section>

                  <Section title="Log checkpoint">
                    <Card>
                      <form onSubmit={handleCheckpoint} className="space-y-4">
                        <Field label="Item" htmlFor="cp-item">
                          <Select
                            id="cp-item"
                            value={cpItemId}
                            onChange={(e) => setCpItemId(e.target.value)}
                            required
                          >
                            <option value="">Choose an item…</option>
                            {active.map((e) => (
                              <option key={e.item.id} value={e.item.id}>
                                {e.item.title} ({e.latestCheckpoint?.pctComplete ?? 0}%)
                              </option>
                            ))}
                          </Select>
                        </Field>
                        <Field label="Percent complete (0–100)" htmlFor="cp-pct">
                          <Input
                            id="cp-pct"
                            type="number"
                            min={0}
                            max={100}
                            value={pctComplete}
                            onChange={(e) => setPctComplete(e.target.value)}
                            required
                          />
                        </Field>
                        <Button type="submit" variant="secondary" disabled={busy} className="w-full">
                          Add checkpoint
                        </Button>
                      </form>
                    </Card>
                  </Section>
                </div>

                <Section title="In-progress & risk monitor">
                  <TableWrap>
                    <Table>
                      <thead>
                        <Tr>
                          <Th>Item</Th>
                          <Th>Team</Th>
                          <Th>Due</Th>
                          <Th>Progress vs expected</Th>
                          <Th>Risk</Th>
                        </Tr>
                      </thead>
                      <tbody>
                        {active.map((ev) => {
                          const actual = ev.latestCheckpoint?.pctComplete ?? 0;
                          return (
                            <Tr key={ev.item.id}>
                              <Td className="font-medium text-fg">{ev.item.title}</Td>
                              <Td className="text-muted">{ev.item.team}</Td>
                              <Td className="font-mono text-xs">{ev.quarterEnd}</Td>
                              <Td className="w-56">
                                <Progress value={actual} max={100} />
                                <div className="mt-1 font-mono text-[11px] text-muted">
                                  Actual {actual}% · Expected {ev.expectedPct ?? 0}%
                                </div>
                              </Td>
                              <Td>
                                <Badge tone={ev.atRisk ? 'warn' : 'ok'}>
                                  {ev.atRisk ? `At risk (-${ev.progressLag} pts)` : 'On track'}
                                </Badge>
                              </Td>
                            </Tr>
                          );
                        })}
                      </tbody>
                    </Table>
                  </TableWrap>
                </Section>
              </>
            );
          }}
        </DataState>
      </div>
      {toast && <Toast message={toast} onDone={() => setToast(null)} />}
    </AppShell>
  );
}
