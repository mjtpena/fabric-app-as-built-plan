/**
 * App configuration. No React imports here: tools/seed-fabric.mjs loads this file in Node to export seed rows.
 */
import type { Persona } from '@x10/shared/identity';
import type { AppConfig } from '@x10/shared/runtime';

import { defs, type Schema } from './model';
import { seed } from './seed';

export const personas: Persona[] = [
  { sub: 'demo-lead', name: 'Hannah Bergstrom', email: 'hannah@example.com', isAdmin: true, role: 'Product lead' },
  { sub: 'demo-owner', name: 'Marcus Chen', email: 'marcus@example.com', isAdmin: false, role: 'Item owner' },
  { sub: 'demo-viewer', name: 'Priya Nair', email: 'priya@example.com', isAdmin: false, role: 'Viewer' },
];

export const config: AppConfig<Schema> = {
  appId: 'as-built-plan',
  title: 'As-Built Plan',
  tagline: 'roadmap promises versus shipped',
  accent: 'sky',
  logoPaths: [
    'M4 5h16v14H4z',
    'M4 10h16',
    'M10 10v9',
    'M14 5v5',
    'M13 14l4 3',
  ],
  defs,
  personas,
  seed,
  nav: [
    { to: '/', label: 'Blueprint', end: true },
    { to: '/timetable', label: 'Timetable' },
    { to: '/dispatcher', label: 'Dispatcher' },
    { to: '/arrivals', label: 'Arrivals' },
    { to: '/reliability', label: 'Reliability' },
    { to: '/about', label: 'About' },
  ],
};
