import { date, entity, role, set, text, uuid } from '@microsoft/rayfin-core';

export type RevisionField = 'date' | 'scope' | 'confidence' | 'status';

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
export class Revision {
  @uuid()
  id!: string;

  @uuid()
  itemId!: string;

  @date()
  on!: Date;

  @set('date', 'scope', 'confidence', 'status')
  field!: RevisionField;

  @text({ max: 40 })
  fromValue!: string;

  @text({ max: 40 })
  toValue!: string;

  @text({ min: 3, max: 200 })
  reason!: string;

  @text({ max: 60 })
  ownerSub!: string;
}
