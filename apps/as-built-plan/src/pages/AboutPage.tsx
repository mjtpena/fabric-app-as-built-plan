import { AppShell } from '@x10/shared/runtime';
import { Callout, Card, PageHeader, Section, Table, TableWrap, Td, Th, Tr } from '@x10/shared/ui';

import {
  EARLY_WITHDRAW_DAYS,
  LATE_COMMIT_DAYS,
  RISK_DEVIATION,
} from '../domain/config';

export function AboutPage() {
  return (
    <AppShell>
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6">
        <PageHeader
          title="About As-Built Plan"
          subtitle="A roadmap promise ledger that freezes January commitments, records every revision, and scores confidence honestly."
        />

        <Section title="How it works">
          <Card className="space-y-3 text-sm text-muted">
            <p>
              As-Built Plan overlays a translucent tracing-vellum delivery sheet on top of your
              locked January cyanotype blueprint. Shipped items align flush over their promised
              quarterly rooms; slipped items cast redline displacement vectors into later quarters;
              dropped scope stays as dashed unbuilt outlines; and mid-quarter additions appear as
              pencilled annexes outside the original frame.
            </p>
            <p>
              Use <strong className="text-fg">Timetable</strong> to log and lock promises,{' '}
              <strong className="text-fg">Dispatcher</strong> to record revisions with reasons,{' '}
              <strong className="text-fg">Arrivals</strong> to log ship dates and checkpoints, and{' '}
              <strong className="text-fg">Reliability</strong> to print kept rates, Brier
              calibration, and planning-fallacy multipliers.
            </p>
          </Card>
        </Section>

        <Section title="Rules and thresholds">
          <TableWrap>
            <Table>
              <thead>
                <Tr>
                  <Th>Rule</Th>
                  <Th>Threshold / Formula</Th>
                </Tr>
              </thead>
              <tbody>
                <Tr>
                  <Td className="font-medium text-fg">1. Kept &amp; early withdrawal</Td>
                  <Td>
                    Kept when <code className="font-mono text-xs">shippedOn ≤ quarterEnd</code>.
                    Cancelled/descoped ≥ <span className="font-mono">{EARLY_WITHDRAW_DAYS}</span>{' '}
                    days before quarter end with a Revision reason counts as &ldquo;withdrawn
                    early&rdquo; and is reported separately.
                  </Td>
                </Tr>
                <Tr>
                  <Td className="font-medium text-fg">2. Calibration</Td>
                  <Td>
                    Brier score = mean of <code className="font-mono text-xs">(p − o)²</code>;
                    buckets (50–60%, 61–80%, 81–99%) compare mean stated confidence against actual
                    hit rate.
                  </Td>
                </Tr>
                <Tr>
                  <Td className="font-medium text-fg">3. Planning fallacy</Td>
                  <Td>
                    Per-team geometric mean of{' '}
                    <code className="font-mono text-xs">actualWeeks / effortWeeks</code> over
                    shipped items.
                  </Td>
                </Tr>
                <Tr>
                  <Td className="font-medium text-fg">4. Scope creep</Td>
                  <Td>
                    Items committed more than <span className="font-mono">{LATE_COMMIT_DAYS}</span>{' '}
                    days after quarter start are tagged &ldquo;added&rdquo;; kept rate is always
                    shown both with and without added items.
                  </Td>
                </Tr>
                <Tr>
                  <Td className="font-medium text-fg">5. Risk deviation</Td>
                  <Td>
                    In-progress items whose latest checkpoint trails linear expected progress by
                    more than <span className="font-mono">{RISK_DEVIATION}</span> percentage points
                    are flagged at risk.
                  </Td>
                </Tr>
              </tbody>
            </Table>
          </TableWrap>
        </Section>

        <Callout tone="neutral" title="Advisory note">
          As-Built Plan supports engineering and product delivery reviews; it is not formal audit,
          contractual, or compliance advice.
        </Callout>
      </div>
    </AppShell>
  );
}
