import { BarChart3, CalendarClock, CheckSquare, Compass, GitBranch, Info } from 'lucide-react';
import { mountApp } from '@x10/shared/runtime';

import { App } from './App';
import { config } from './app.config';
import './index.css';

const icons: Record<string, React.ReactNode> = {
  '/': <Compass size={16} />,
  '/timetable': <CalendarClock size={16} />,
  '/dispatcher': <GitBranch size={16} />,
  '/arrivals': <CheckSquare size={16} />,
  '/reliability': <BarChart3 size={16} />,
  '/about': <Info size={16} />,
};

mountApp(
  {
    ...config,
    nav: config.nav.map((item) => ({ ...item, icon: icons[item.to] })),
  },
  <App />,
);
