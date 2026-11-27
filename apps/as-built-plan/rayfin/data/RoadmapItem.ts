import { date, entity, int, role, set, text, uuid } from '@microsoft/rayfin-core';

export type RoadmapStatus =
  | 'planned'
  | 'in_progress'
  | 'shipped'
  | 'slipped'
  | 'cancelled'
  | 'descoped';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', {
  policy: (claims, item) => claims.sub.eq(item.ownerSub),
})
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.ownerSub),
  exclude: ['ownerSub'],
})
@role('authenticated', 'delete', {
  policy: (claims, item) => claims.sub.eq(item.ownerSub),
})
export class RoadmapItem {
  @uuid()
  id!: string;

  @text({ min: 3, max: 100 })
  title!: string;

  @text({ max: 40 })
  team!: string;

  @date()
  promisedQuarter!: Date;

  @date()
  promisedOn!: Date;

  @date()
  plannedStart!: Date;

  @int()
  confidence!: number;

  @int()
  effortWeeks!: number;

  @set('planned', 'in_progress', 'shipped', 'slipped', 'cancelled', 'descoped')
  status!: RoadmapStatus;

  @date({ optional: true })
  startedOn?: Date;

  @date({ optional: true })
  shippedOn?: Date;

  @text({ max: 60 })
  ownerSub!: string;

  @text({ max: 100 })
  ownerName!: string;
}
