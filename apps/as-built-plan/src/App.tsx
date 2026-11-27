import { Route, Routes } from 'react-router-dom';

import { AboutPage } from './pages/AboutPage';
import { ArrivalsPage } from './pages/ArrivalsPage';
import { DispatcherPage } from './pages/DispatcherPage';
import { HomePage } from './pages/HomePage';
import { ReliabilityPage } from './pages/ReliabilityPage';
import { TimetablePage } from './pages/TimetablePage';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/timetable" element={<TimetablePage />} />
      <Route path="/dispatcher" element={<DispatcherPage />} />
      <Route path="/arrivals" element={<ArrivalsPage />} />
      <Route path="/reliability" element={<ReliabilityPage />} />
      <Route path="/about" element={<AboutPage />} />
    </Routes>
  );
}
