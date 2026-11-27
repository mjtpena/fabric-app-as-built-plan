import { AppMarker } from './AppMarker.js';
import { Checkpoint } from './Checkpoint.js';
import { Person } from './Person.js';
import { Revision } from './Revision.js';
import { RoadmapItem } from './RoadmapItem.js';

export type AppSchema = {
  Person: Person;
  AppMarker: AppMarker;
  RoadmapItem: RoadmapItem;
  Revision: Revision;
  Checkpoint: Checkpoint;
};

export const schema = [Person, AppMarker, RoadmapItem, Revision, Checkpoint];
