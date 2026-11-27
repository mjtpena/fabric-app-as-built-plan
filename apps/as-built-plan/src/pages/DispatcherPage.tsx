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
  Section,
  Select,
  Table,
  TableWrap,
  Td,
  TextArea,
  Th,
  Toast,
  Tr,
} from '@x10/shared/ui';

import { dispatchRevision, loadPlanSnapshot } from '../domain/plan';
import { EARLY_WITHDRAW_DAYS, REVISION_FIELD_LABELS } from '../domain/config';
import { REVISION_FIELDS, type RevisionField, type Schema } from '../model';

export function DispatcherPage() {
  const { store, me } = useApp<Schema>();
  const loader = useCallback(() => loadPlanSnapshot(store), [store]);
  const state = useAsync(loader, [loader]);

  const [itemId, setItemId] = useState('');
  const [field, setField] = useState<RevisionField>('status');
  const [toValue, setToValue] = useState('cancelled');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemId) {
      setError('Select a roadmap item first.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await dispatchRevision(store, me, { itemId, field, toValue, reason });
      setReason('');
      setToast('Revision logged to the promise ledger.');
      await state.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to record revision.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        <PageHeader
          title="Dispatcher"
          subtitle={`Re-date, adjust confidence, descope, or cancel with a recorded reason (≥ ${EARLY_WITHDRAW_DAYS}d before quarter end = withdrawn early).`}
        />

        <DataState state={state}>
          {(snapshot) => {
            const titleById = new Map(snapshot.items.map((i) => [i.id, i.title]));
            return (
              <div className="grid gap-6 lg:grid-cols-5">
                <Section title="Record a revision" className="lg:col-span-2">
                  <Card>
                    <form onSubmit={handleSubmit} className="space-y-4">
                      <Field label="Roadmap item" htmlFor="rev-item">
                        <Select
                          id="rev-item"
                          value={itemId}
                          onChange={(e) => setItemId(e.target.value)}
                          required
                        >
                          <option value="">Choose an item…</option>
                          {snapshot.items.map((it) => (
                            <option key={it.id} value={it.id}>
                              {it.title} ({it.team})
                            </option>
                          ))}
                        </Select>
                      </Field>

                      <div className="grid grid-cols-2 gap-3">
                        <Field label="Field" htmlFor="rev-field">
                          <Select
                            id="rev-field"
                            value={field}
                            onChange={(e) => {
                              const next = e.target.value as RevisionField;
                              setField(next);
                              setToValue(next === 'status' ? 'cancelled' : next === 'confidence' ? '70' : '');
                            }}
                          >
                            {REVISION_FIELDS.map((f) => (
                              <option key={f} value={f}>
                                {REVISION_FIELD_LABELS[f]}
                              </option>
                            ))}
                          </Select>
                        </Field>

                        <Field label="New value" htmlFor="rev-to">
                          {field === 'status' ? (
                            <Select
                              id="rev-to"
                              value={toValue}
                              onChange={(e) => setToValue(e.target.value)}
                            >
                              <option value="cancelled">cancelled</option>
                              <option value="descoped">descoped</option>
                              <option value="slipped">slipped</option>
                              <option value="in_progress">in_progress</option>
                            </Select>
                          ) : (
                            <Input
                              id="rev-to"
                              value={toValue}
                              onChange={(e) => setToValue(e.target.value)}
                              placeholder={field === 'date' ? 'YYYY-MM-DD' : 'e.g. 75'}
                              required
                            />
                          )}
                        </Field>
                      </div>

                      <Field label="Reason (required)" htmlFor="rev-reason">
                        <TextArea
                          id="rev-reason"
                          rows={3}
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                          placeholder="Explain why the commitment changed…"
                          required
                        />
                      </Field>

                      {error && <InlineError error={error} />}

                      <Button type="submit" disabled={busy} className="w-full">
                        {busy ? 'Recording…' : 'Record revision'}
                      </Button>
                    </form>
                  </Card>
                </Section>

                <Section title={`Revision log (${snapshot.revisions.length})`} className="lg:col-span-3">
                  <TableWrap>
                    <Table>
                      <thead>
                        <Tr>
                          <Th>Date</Th>
                          <Th>Item</Th>
                          <Th>Change</Th>
                          <Th>Reason</Th>
                        </Tr>
                      </thead>
                      <tbody>
                        {snapshot.revisions.map((r) => (
                          <Tr key={r.id}>
                            <Td className="whitespace-nowrap font-mono text-xs text-muted">
                              {r.on.slice(0, 10)}
                            </Td>
                            <Td className="font-medium text-fg">
                              {titleById.get(r.itemId) ?? r.itemId}
                            </Td>
                            <Td className="whitespace-nowrap">
                              <Badge tone="brand">{REVISION_FIELD_LABELS[r.field]}</Badge>
                              <div className="mt-1 font-mono text-[11px] text-muted">
                                {r.fromValue} → {r.toValue}
                              </div>
                            </Td>
                            <Td className="text-xs text-muted">{r.reason}</Td>
                          </Tr>
                        ))}
                      </tbody>
                    </Table>
                  </TableWrap>
                </Section>
              </div>
            );
          }}
        </DataState>
      </div>
      {toast && <Toast message={toast} onDone={() => setToast(null)} />}
    </AppShell>
  );
}
