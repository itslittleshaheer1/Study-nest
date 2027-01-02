import { useCallback, useEffect, useState } from 'react';
import { ProtectedView } from './components/ProtectedView';
import { AuthProvider } from './context/AuthContext';
import { useTheme } from './hooks/useTheme';
import { MainLayout } from './layouts/MainLayout';
import { AuthPage } from './pages/AuthPage';
import { CourseDetailPage } from './pages/CourseDetailPage';
import { HomePage } from './pages/HomePage';
import { InstructorStudioPage } from './pages/InstructorStudioPage';
import { StudentDashboardPage } from './pages/StudentDashboardPage';
import type { AppView } from './types/auth';

interface RouteState {
  view: AppView;
  courseSlug: string | null;
}

function resolveRouteFromHash(): RouteState {
  if (typeof window === 'undefined') {
    return { view: 'catalog', courseSlug: null };
  }
  const hash = window.location.hash;
  if (hash.startsWith('#/courses/')) {
    const rawSlug = hash.slice('#/courses/'.length).replace(/\/+$/, '');
    if (rawSlug) {
      return { view: 'course', courseSlug: decodeURIComponent(rawSlug) };
    }
  }
  switch (hash) {
    case '#/login':
      return { view: 'login', courseSlug: null };
    case '#/register':
      return { view: 'register', courseSlug: null };
    case '#/student':
      return { view: 'student', courseSlug: null };
    case '#/instructor':
      return { view: 'instructor', courseSlug: null };
    default:
      return { view: 'catalog', courseSlug: null };
  }
}

function StudyNestRouter() {
  const { theme, toggleTheme } = useTheme();
  const [route, setRoute] = useState<RouteState>(resolveRouteFromHash);

  useEffect(() => {
    const handleHashChange = () => {
      setRoute(resolveRouteFromHash());
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigate = useCallback((view: AppView, anchorId?: string) => {
    setRoute({ view, courseSlug: null });
    const targetHash = view === 'catalog' || view === 'course' ? '' : `#/${view}`;
    if (window.location.hash !== targetHash) {
      window.history.pushState(null, '', targetHash || window.location.pathname);
    }

    if (anchorId) {
      window.setTimeout(() => {
        document.getElementById(anchorId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const openCourse = useCallback((slug: string) => {
    setRoute({ view: 'course', courseSlug: slug });
    const targetHash = `#/courses/${encodeURIComponent(slug)}`;
    if (window.location.hash !== targetHash) {
      window.history.pushState(null, '', targetHash);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <MainLayout
      theme={theme}
      onToggleTheme={toggleTheme}
      activeView={route.view}
      onNavigate={navigate}
    >
      {route.view === 'catalog' && (
        <HomePage onNavigate={navigate} onOpenCourse={openCourse} />
      )}

      {route.view === 'course' && route.courseSlug && (
        <CourseDetailPage slug={route.courseSlug} onNavigate={navigate} />
      )}

      {(route.view === 'login' || route.view === 'register') && (
        <AuthPage
          mode={route.view}
          onModeChange={(nextMode) => navigate(nextMode)}
          onSuccess={(destination) => navigate(destination)}
        />
      )}

      {route.view === 'student' && (
        <ProtectedView
          allowedRoles={['STUDENT']}
          areaLabel="the Student Learning Portal"
          onNavigate={navigate}
        >
          <StudentDashboardPage onNavigate={navigate} />
        </ProtectedView>
      )}

      {route.view === 'instructor' && (
        <ProtectedView
          allowedRoles={['INSTRUCTOR', 'ADMIN']}
          areaLabel="the Instructor Studio"
          onNavigate={navigate}
        >
          <InstructorStudioPage onOpenCourse={openCourse} />
        </ProtectedView>
      )}
    </MainLayout>
  );
}

export function App() {
  return (
    <AuthProvider>
      <StudyNestRouter />
    </AuthProvider>
  );
}

export default App;
