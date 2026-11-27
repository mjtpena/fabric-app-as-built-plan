/**
 * App data types and runtime entity definitions. Keep these in step with rayfin/data/*.ts.
 */
import type { EntityDefs } from '@x10/shared/data';
import { AppMarkerDef, PersonDef, type AppMarker, type Person } from '@x10/shared/identity';

export type RoadmapStatus =
  | 'planned'
  | 'in_progress'
  | 'shipped'
  | 'slipped'
  | 'cancelled'
  | 'descoped';

export type RevisionField = 'date' | 'scope' | 'confidence' | 'status';

export const ROADMAP_STATUSES: RoadmapStatus[] = [
  'planned',
  'in_progress',
  'shipped',
  'slipped',
  'cancelled',
  'descoped',
];

export const REVISION_FIELDS: RevisionField[] = ['date', 'scope', 'confidence', 'status'];

export const limits = {
  itemTitle: { min: 3, max: 100 },
  team: { min: 2, max: 40 },
  confidence: { min: 50, max: 99 },
  effortWeeks: { min: 1, max: 52 },
  revisionReason: { min: 3, max: 200 },
  revisionValue: { max: 40 },
} as const;

export interface RoadmapItem {
  id: string;
  title: string;
  team: string;
  promisedQuarter: string;
  promisedOn: string;
  plannedStart: string;
  confidence: number;
  effortWeeks: number;
  status: RoadmapStatus;
  startedOn: string | null;
  shippedOn: string | null;
  ownerSub: string;
  ownerName: string;
}

export interface Revision {
  id: string;
  itemId: string;
  on: string;
  field: RevisionField;
  fromValue: string;
  toValue: string;
  reason: string;
  ownerSub: string;
}

export interface Checkpoint {
  id: string;
  itemId: string;
  on: string;
  pctComplete: number;
  ownerSub: string;
}

export type Schema = {
  Person: Person;
  AppMarker: AppMarker;
  RoadmapItem: RoadmapItem;
  Revision: Revision;
  Checkpoint: Checkpoint;
};

export const defs: EntityDefs<Schema> = {
  Person: PersonDef,
  AppMarker: AppMarkerDef,
  RoadmapItem: {
    name: 'RoadmapItem',
    fields: {
      id: 'uuid',
      title: 'text',
      team: 'text',
      promisedQuarter: 'date',
      promisedOn: 'date',
      plannedStart: 'date',
      confidence: 'int',
      effortWeeks: 'int',
      status: 'set',
      startedOn: 'date',
      shippedOn: 'date',
      ownerSub: 'text',
      ownerName: 'text',
    },
  },
  Revision: {
    name: 'Revision',
    fields: {
      id: 'uuid',
      itemId: 'uuid',
      on: 'date',
      field: 'set',
      fromValue: 'text',
      toValue: 'text',
      reason: 'text',
      ownerSub: 'text',
    },
  },
  Checkpoint: {
    name: 'Checkpoint',
    fields: {
      id: 'uuid',
      itemId: 'uuid',
      on: 'date',
      pctComplete: 'int',
      ownerSub: 'text',
    },
  },
};
