import { useCallback, useState } from 'react';
import { Lock, LockOpen } from 'lucide-react';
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
  Section,
  Select,
  Stat,
  StatStrip,
  Table,
  TableWrap,
  Td,
  Th,
  Toast,
  Tr,
} from '@x10/shared/ui';

import { loadPlanSnapshot, logRoadmapPromise, setPlanLocked } from '../domain/plan';
import { LATE_COMMIT_DAYS } from '../domain/config';
import type { Schema } from '../model';

export function TimetablePage() {
  const { store, me } = useApp<Schema>();
  const loader = useCallback(() => loadPlanSnapshot(store), [store]);
  const state = useAsync(loader, [loader]);

  const year = new Date().getUTCFullYear();
  const [title, setTitle] = useState('');
  const [team, setTeam] = useState('Core Platform');
  const [promisedQuarter, setPromisedQuarter] = useState(`${year}-04-01`);
  const [promisedOn, setPromisedOn] = useState(`${year}-04-21`);
  const [plannedStart, setPlannedStart] = useState(`${year}-04-22`);
  const [confidence, setConfidence] = useState('80');
  const [effortWeeks, setEffortWeeks] = useState('5');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await logRoadmapPromise(store, me, {
        title,
        team,
        promisedQuarter,
        promisedOn,
        plannedStart,
        confidence: Number(confidence) || 75,
        effortWeeks: Number(effortWeeks) || 4,
      });
      setTitle('');
      setToast('Promise recorded on the timetable.');
      await state.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to log promise.');
    } finally {
      setBusy(false);
    }
  };

  const toggleLock = async (locked: boolean) => {
    setError(null);
    try {
      await setPlanLocked(store, me, !locked);
      setToast(!locked ? 'Year promise set locked.' : 'Promise set unlocked for edits.');
      await state.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to change lock.');
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        <PageHeader
          title="Timetable"
          subtitle="Log roadmap promises with confidence and effort, then freeze the year's baseline."
          actions={
            state.data && me.isAdmin ? (
              <Button
                variant="secondary"
                icon={state.data.locked ? <LockOpen size={15} /> : <Lock size={15} />}
                onClick={() => toggleLock(state.data!.locked)}
              >
                {state.data.locked ? 'Unlock set' : 'Lock promise set'}
              </Button>
            ) : undefined
          }
        />

        <DataState state={state}>
          {(snapshot) => (
            <>
              <StatStrip>
                <Stat
                  label="Baseline status"
                  value={snapshot.locked ? 'LOCKED' : 'OPEN'}
                  hint="Locked items change only via Dispatcher revisions"
                />
                <Stat
                  label="Total promises"
                  value={String(snapshot.items.length)}
                  hint={`Across ${snapshot.teams.length} teams`}
                />
                <Stat
                  label="Added late"
                  value={String(snapshot.keptRates.addedCount)}
                  hint={`Committed > ${LATE_COMMIT_DAYS}d after quarter start`}
                />
                <Stat
                  label="Scope creep share"
                  value={`${Math.round(snapshot.keptRates.creepShare * 100)}%`}
                  hint="Late additions / total promised"
                />
              </StatStrip>

              <div className="grid gap-6 lg:grid-cols-5">
                <Section title="Log a promise" className="lg:col-span-2">
                  <Card>
                    <form onSubmit={handleSubmit} className="space-y-4">
                      <Field label="Promise title" htmlFor="p-title">
                        <Input
                          id="p-title"
                          value={title}
                          onChange={(e) => setTitle(e.target.value)}
                          placeholder="e.g. Streaming Schema Validator"
                          required
                        />
                      </Field>

                      <div className="grid grid-cols-2 gap-3">
                        <Field label="Team" htmlFor="p-team">
                          <Select
                            id="p-team"
                            value={team}
                            onChange={(e) => setTeam(e.target.value)}
                          >
                            <option value="Core Platform">Core Platform</option>
                            <option value="Data Mesh">Data Mesh</option>
                            <option value="Studio UX">Studio UX</option>
                          </Select>
                        </Field>
                        <Field label="Promised quarter" htmlFor="p-quarter">
                          <Select
                            id="p-quarter"
                            value={promisedQuarter}
                            onChange={(e) => setPromisedQuarter(e.target.value)}
                          >
                            <option value={`${year}-01-01`}>Q1 {year}</option>
                            <option value={`${year}-04-01`}>Q2 {year}</option>
                            <option value={`${year}-07-01`}>Q3 {year}</option>
                            <option value={`${year}-10-01`}>Q4 {year}</option>
                          </Select>
                        </Field>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <Field label="Promised on" htmlFor="p-promised-on">
                          <Input
                            id="p-promised-on"
                            type="date"
                            value={promisedOn}
                            onChange={(e) => setPromisedOn(e.target.value)}
                            required
                          />
                        </Field>
                        <Field label="Planned start" htmlFor="p-start">
                          <Input
                            id="p-start"
                            type="date"
                            value={plannedStart}
                            onChange={(e) => setPlannedStart(e.target.value)}
                            required
                          />
                        </Field>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <Field label="Confidence (50–99%)" htmlFor="p-conf">
                          <Input
                            id="p-conf"
                            type="number"
                            min={50}
                            max={99}
                            value={confidence}
                            onChange={(e) => setConfidence(e.target.value)}
                            required
                          />
                        </Field>
                        <Field label="Effort (weeks)" htmlFor="p-effort">
                          <Input
                            id="p-effort"
                            type="number"
                            min={1}
                            max={52}
                            value={effortWeeks}
                            onChange={(e) => setEffortWeeks(e.target.value)}
                            required
                          />
                        </Field>
                      </div>

                      {error && <InlineError error={error} />}

                      <Button type="submit" disabled={busy} className="w-full">
                        {busy ? 'Saving…' : 'Log promise'}
                      </Button>
                    </form>
                  </Card>
                </Section>

                <Section title="Promised timetable" className="lg:col-span-3">
                  <TableWrap>
                    <Table>
                      <thead>
                        <Tr>
                          <Th>Promise</Th>
                          <Th>Team</Th>
                          <Th>Quarter end</Th>
                          <Th>Class</Th>
                          <Th numeric>Conf</Th>
                          <Th numeric>Effort</Th>
                        </Tr>
                      </thead>
                      <tbody>
                        {[...snapshot.evaluations]
                          .sort((a, b) => b.item.promisedOn.localeCompare(a.item.promisedOn))
                          .map((ev) => (
                          <Tr key={ev.item.id}>
                            <Td className="font-medium text-fg">{ev.item.title}</Td>
                            <Td className="text-muted">{ev.item.team}</Td>
                            <Td className="whitespace-nowrap font-mono text-xs">{ev.quarterEnd}</Td>
                            <Td>
                              <Badge tone={ev.isAdded ? 'brand' : 'neutral'}>
                                {ev.isAdded ? 'Added' : 'Baseline'}
                              </Badge>
                            </Td>
                            <Td numeric>{ev.item.confidence}%</Td>
                            <Td numeric>{ev.item.effortWeeks}w</Td>
                          </Tr>
                        ))}
                      </tbody>
                    </Table>
                  </TableWrap>
                </Section>
              </div>
            </>
          )}
        </DataState>
      </div>
      {toast && <Toast message={toast} onDone={() => setToast(null)} />}
    </AppShell>
  );
}
