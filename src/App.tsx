import type { ReactNode } from 'react';
import { MotionConfig } from 'framer-motion';
import { Route, Routes } from 'react-router-dom';
import AppShell from './components/AppShell';
import Landing from './pages/Landing';
import Dashboard from './pages/Dashboard';
import Languages from './pages/Languages';
import LanguageDetail from './pages/LanguageDetail';
import Roadmap from './pages/Roadmap';
import ComingSoon from './pages/ComingSoon';
import Settings from './pages/Settings';
import NotFound from './pages/NotFound';
import Lesson from './pages/Lesson';
import Practice from './pages/Practice';
import Quiz from './pages/Quiz';
import Projects from './pages/Projects';
import Achievements from './pages/Achievements';
import { NAV } from './data/nav';
import { PrefsProvider, usePrefs } from './lib/prefs';
import { ProgressProvider } from './lib/progress-context';
import { ToastProvider } from './lib/toast';

function Motion({ children }: { children: ReactNode }) {
  const { prefs } = usePrefs();
  const mode = prefs.motion === 'reduce' ? 'always' : prefs.motion === 'full' ? 'never' : 'user';
  return <MotionConfig reducedMotion={mode}>{children}</MotionConfig>;
}

export function Providers({ children }: { children: ReactNode }) {
  return (
    <PrefsProvider>
      <Motion>
        <ToastProvider>
          <ProgressProvider>{children}</ProgressProvider>
        </ToastProvider>
      </Motion>
    </PrefsProvider>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route element={<AppShell />}>
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="languages" element={<Languages />} />
        <Route path="languages/:languageId" element={<LanguageDetail />} />
        <Route path="roadmap" element={<Roadmap />} />
        <Route path="learn/:lessonId" element={<Lesson />} />
        <Route path="practice" element={<Practice />} />
        <Route path="practice/quiz/:quizId" element={<Quiz />} />
        <Route path="projects" element={<Projects />} />
        <Route path="achievements" element={<Achievements />} />
        {NAV.filter((n) => n.milestone).map((n) => <Route key={n.path} path={n.path.slice(1)} element={<ComingSoon path={n.path} />} />)}
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
