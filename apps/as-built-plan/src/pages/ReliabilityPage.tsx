import { useCallback } from 'react';
import { Printer } from 'lucide-react';
import { AppShell, useApp } from '@x10/shared/runtime';
import { useAsync } from '@x10/shared/lib';
import { SimpleBarChart } from '@x10/shared/charts';
import {
  Badge,
  Button,
  Card,
  DataState,
  PageHeader,
  Section,
  Stat,
  StatStrip,
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import { loadPlanSnapshot } from '../domain/plan';
import type { Schema } from '../model';

export function ReliabilityPage() {
  const { store } = useApp<Schema>();
  const loader = useCallback(() => loadPlanSnapshot(store), [store]);
  const state = useAsync(loader, [loader]);

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        <PageHeader
          title="Reliability report"
          subtitle="Honest kept rates (with and without late additions), Brier calibration, and planning-fallacy multipliers."
          actions={
            <Button
              variant="secondary"
              icon={<Printer size={15} />}
              onClick={() => window.print()}
            >
              Print report
            </Button>
          }
        />

        <DataState state={state}>
          {(snapshot) => (
            <>
              <StatStrip>
                <Stat
                  label="Kept rate (all)"
                  value={`${Math.round(snapshot.keptRates.withAdded.rate * 100)}%`}
                  hint={`${snapshot.keptRates.withAdded.kept}/${snapshot.keptRates.withAdded.decided} incl. added`}
                />
                <Stat
                  label="Kept rate (excl. added)"
                  value={`${Math.round(snapshot.keptRates.withoutAdded.rate * 100)}%`}
                  hint={`${snapshot.keptRates.withoutAdded.kept}/${snapshot.keptRates.withoutAdded.decided} original baseline`}
                />
                <Stat
                  label="Brier score"
                  value={snapshot.calibration.brierScore.toFixed(3)}
                  hint={`Lower is better · ${snapshot.calibration.scoredCount} decided items`}
                />
                <Stat
                  label="Withdrawn early"
                  value={String(snapshot.keptRates.withdrawnEarlyCount)}
                  hint="Reported separately (≥ 28d before quarter end)"
                />
              </StatStrip>

              <div className="grid gap-6 lg:grid-cols-2">
                <Section title="Confidence calibration buckets">
                  <TableWrap>
                    <Table>
                      <thead>
                        <Tr>
                          <Th>Bucket</Th>
                          <Th numeric>Items</Th>
                          <Th numeric>Mean stated</Th>
                          <Th numeric>Actual hit rate</Th>
                          <Th numeric>Overconfidence</Th>
                        </Tr>
                      </thead>
                      <tbody>
                        {snapshot.calibration.buckets.map((b) => (
                          <Tr key={b.id}>
                            <Td className="font-medium text-fg">{b.label}</Td>
                            <Td numeric>{b.count}</Td>
                            <Td numeric>{Math.round(b.meanConfidence * 100)}%</Td>
                            <Td numeric>{Math.round(b.hitRate * 100)}%</Td>
                            <Td numeric>
                              <Badge tone={b.overconfidence > 0.1 ? 'warn' : 'ok'}>
                                {b.overconfidence >= 0 ? '+' : ''}
                                {Math.round(b.overconfidence * 100)} pts
                              </Badge>
                            </Td>
                          </Tr>
                        ))}
                      </tbody>
                    </Table>
                  </TableWrap>
                </Section>

                <Section title="Planning fallacy multipliers (next year)">
                  <TableWrap>
                    <Table>
                      <thead>
                        <Tr>
                          <Th>Team</Th>
                          <Th numeric>Shipped items</Th>
                          <Th numeric>Geometric mean</Th>
                          <Th>Suggested multiplier</Th>
                        </Tr>
                      </thead>
                      <tbody>
                        {snapshot.multipliers.map((m) => (
                          <Tr key={m.team}>
                            <Td className="font-medium text-fg">{m.team}</Td>
                            <Td numeric>{m.shippedCount}</Td>
                            <Td numeric>{m.multiplier.toFixed(2)}×</Td>
                            <Td className="text-xs text-muted">
                              Multiply next year&apos;s effort estimates by{' '}
                              <span className="font-mono font-medium text-fg">
                                {m.multiplier.toFixed(2)}×
                              </span>
                            </Td>
                          </Tr>
                        ))}
                      </tbody>
                    </Table>
                  </TableWrap>
                </Section>
              </div>

              <Section title="Stated confidence vs actual hit rate">
                <Card>
                  <SimpleBarChart
                    title="Calibration comparison"
                    summary="Mean stated confidence compared with actual kept hit rate across three confidence buckets"
                    data={snapshot.calibration.buckets.map((b) => ({
                      bucket: b.label,
                      stated: Math.round(b.meanConfidence * 100),
                      actual: Math.round(b.hitRate * 100),
                    }))}
                    xKey="bucket"
                    series={[
                      { key: 'stated', label: 'Mean stated %' },
                      { key: 'actual', label: 'Actual kept %' },
                    ]}
                    height={240}
                  />
                </Card>
              </Section>
            </>
          )}
        </DataState>
      </div>
    </AppShell>
  );
}
