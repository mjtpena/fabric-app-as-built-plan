import { date, entity, int, role, text, uuid } from '@microsoft/rayfin-core';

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
export class Checkpoint {
  @uuid()
  id!: string;

  @uuid()
  itemId!: string;

  @date()
  on!: Date;

  @int()
  pctComplete!: number;

  @text({ max: 60 })
  ownerSub!: string;
}
