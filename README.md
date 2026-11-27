# As-Built Plan

A roadmap promise ledger that freezes what was committed in January, records every re-date and scope change with a reason, measures the kept rate honestly with and without late additions, and scores how well stated confidence matched outcomes.

![Screenshot](apps/as-built-plan/docs/screenshot.png)


## This repository

```text
apps/as-built-plan/   the app: React + Vite frontend, Rayfin data model (rayfin/), tests, demo walkthrough
shared/         shared package (@x10/shared): data store, sign-in runtime, UI kit, charts
tools/          deploy, seed, SQL and secrets-check scripts
```

Quick start (no Fabric tenant needed, runs in demo mode with sample data):

```bash
npm install
npm run dev
```

## The problem

In January the roadmap says what will ship and when. By December nobody agrees on how much of it did: slipped items get quietly re-dated, cancelled ones vanish, mid-quarter additions inflate the kept rate, and "90% confident" is never checked against reality.

As-Built Plan enforces five transparent delivery rules:
1. **Kept & early withdrawal:** `shippedOn ≤ quarterEnd` is kept (`slipDays` = days past quarter end). Items cancelled or descoped at least **28 days** (`EARLY_WITHDRAW_DAYS`) before quarter end with a `Revision` reason are reported separately as `"withdrawn early"`.
2. **Calibration:** Brier score = mean of `(p − o)²` where `p = confidence/100` and `o = 1` if kept else `0`; three buckets (`50–60%`, `61–80%`, `81–99%`) measure overconfidence (`mean p − hit rate`).
3. **Planning fallacy:** per-team geometric mean of `actualWeeks / effortWeeks` over shipped items, suggested as next year's estimate multiplier.
4. **Scope creep:** items with `promisedOn` more than **14 days** (`LATE_COMMIT_DAYS`) after their quarter started are tagged `"added"`; kept rate is always shown **with and without** added items.
5. **Risk:** in-progress items whose latest checkpoint trails linear expected progress by more than **20 percentage points** (`RISK_DEVIATION`) are flagged at risk.

## What it looks like

The home screen is **the vellum blueprint overlay**—an architect's drafting table rendered in HTML5 Canvas with an interactive **vellum-peel slider** (and a complete SVG overlay fallback via `?nowebgl` and reduced-motion). Underneath sits the frozen January cyanotype floorplan grouped into quarterly wings (`Q1`–`Q4`); over it slides the translucent as-built vellum sheet where shipped rooms align flush, slipped items cast amber redline displacement vectors into later quarters, dropped scope remains dashed unbuilt outlines, and late additions appear as pencilled annexes outside the frame.

- **Lenses (`1`–`5`):** Status, Slip, Team, Churn, Quarter.
- **View as (`V`):** Lead (Product lead / admin), Owner (Item owner).
- **Tools:** **Timetable** (log promises and lock/unlock the baseline), **Dispatcher** (re-date, descope, or cancel with a reason), **Arrivals** (mark shipped and log progress checkpoints), **Reliability** (printable kept rates, Brier calibration, and planning-fallacy multipliers), **About**.
- **Fallback:** `ViewToggle` switches to the promised-vs-shipped Ledger table; `?nowebgl` renders the complete SVG blueprint.

## Prerequisites

- Microsoft Fabric workspace on a capacity with the Fabric Apps workload enabled and Edit permission.
- Node.js 20+ (monorepo root dependencies installed).

## Run locally

From the monorepo root:

```bash
npm install
npm --workspace @x10/as-built-plan run dev
```

`npm run dev` starts demo mode on port `5351` with deterministic seed data and the persona switcher. To run against a live Fabric backend:

```bash
npm --workspace @x10/as-built-plan run dev:fabric
```

## Deploy to Microsoft Fabric

```bash
cd apps/as-built-plan
npx rayfin up --workspace-id <your-workspace-id>
```

## Seed and making an admin

After deploying:

```bash
npm --workspace @x10/as-built-plan run seed:fabric -- --admin-email you@org.com
```

The user passed to `--admin-email` receives `isAdmin: true` in `Person` (the Product lead role).

## How it works

### Entities

| Entity | Purpose | Row-level security (Rayfin `@role`) |
| --- | --- | --- |
| `RoadmapItem` | Promised quarter, promised date, planned start, confidence, effort, status, actual ship date | Read: authenticated; Create/Update/Delete: `claims.sub.eq(item.ownerSub)` (`ownerSub` excluded on update) |
| `Revision` | Audit trail of date, scope, confidence, or status changes with mandatory reason | Read: authenticated; Create/Update/Delete: `claims.sub.eq(item.ownerSub)` |
| `Checkpoint` | In-progress completion percentage readings (`pctComplete`) | Read: authenticated; Create/Update/Delete: `claims.sub.eq(item.ownerSub)` |

### Enforced in domain (`src/domain/`)

- Product lead (admin) approval for cancellations, descoping, and locking/unlocking the year's promise set throws `PermissionError` for non-admin actors.
- Revisions require a non-empty reason (`3–200` chars) and automatically update the target `RoadmapItem` while preserving the audit trail.

## Known limits

- Rayfin `@role` policies enforce row ownership (`ownerSub`); Product lead (admin) approval for cancellations and promise-set locking is enforced in `src/domain/plan.ts`.
- Planning-fallacy multipliers rely on `startedOn` (falling back to `plannedStart`) and `shippedOn` dates; items without ship dates are excluded from the geometric mean.

## Later

- CSV export of the promised-vs-shipped ledger and revision log.
- Multi-year calibration trend comparing Brier scores across consecutive annual plans.

## Gallery

- **Title:** `12 Days of Fabric Apps: Day 12.9 – As-Built Plan`
- **Blurb:** Built for AI at Work, As-Built Plan compares January roadmap promises against December reality on an architect's drafting table. Slide a translucent tracing-vellum overlay across the frozen cyanotype floorplan to see shipped rooms align flush, slipped commitments cast redline displacement vectors into later quarters, dropped items remain dashed outlines, and mid-quarter additions sit outside the frame as pencilled annexes. Measure kept rates with and without late additions, score confidence with Brier calibration, and compute team planning-fallacy multipliers.
- **Tags:** `Partner | 12 Days of Fabric Apps`

## License

MIT. See [LICENSE](LICENSE).
