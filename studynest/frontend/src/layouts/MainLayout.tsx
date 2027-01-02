import { useState, type ReactNode } from 'react';
import { LogOut, Menu, X } from 'lucide-react';
import { StudyNestLogo } from '../components/StudyNestLogo';
import { ThemeToggle } from '../components/ThemeToggle';
import { useAuth } from '../context/AuthContext';
import type { Theme } from '../hooks/useTheme';
import type { AppView } from '../types/auth';

interface MainLayoutProps {
  theme: Theme;
  onToggleTheme: () => void;
  activeView: AppView;
  onNavigate: (view: AppView, anchorId?: string) => void;
  children: ReactNode;
}

export function MainLayout({
  theme,
  onToggleTheme,
  activeView,
  onNavigate,
  children,
}: MainLayoutProps) {
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    setMobileMenuOpen(false);
    await logout();
    onNavigate('catalog');
  };

  const roleNav =
    isAuthenticated && user
      ? user.role === 'STUDENT'
        ? { label: 'My Learning', view: 'student' as AppView }
        : { label: 'Instructor Studio', view: 'instructor' as AppView }
      : null;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 transition-colors duration-200 dark:bg-[#0B1120] dark:text-slate-100">
      {/* Clean 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0B1120]/90">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('catalog')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 rounded-lg text-lg font-bold tracking-tight text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:text-white dark:focus-visible:ring-offset-slate-950"
          >
            <StudyNestLogo className="h-8 w-8 shrink-0" />
            <span className="font-display">StudyNest</span>
          </button>

          {/* Zone 2: Single-line Nav Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300"
          >
            <button
              type="button"
              onClick={() => onNavigate('catalog', 'courses')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-blue-700 hover:underline hover:underline-offset-4 dark:hover:text-blue-400 ${
                activeView === 'catalog' ? 'text-slate-900 dark:text-white' : ''
              }`}
            >
              Courses
            </button>
            <button
              type="button"
              onClick={() => onNavigate('catalog', 'featured')}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-blue-700 hover:underline hover:underline-offset-4 dark:hover:text-blue-400"
            >
              Featured
            </button>
            <button
              type="button"
              onClick={() => onNavigate('catalog', 'paths')}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-blue-700 hover:underline hover:underline-offset-4 dark:hover:text-blue-400"
            >
              Paths
            </button>
            {roleNav && (
              <button
                type="button"
                onClick={() => onNavigate(roleNav.view)}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-blue-700 hover:underline hover:underline-offset-4 dark:hover:text-blue-400 ${
                  activeView === roleNav.view
                    ? 'font-semibold text-blue-700 dark:text-blue-400'
                    : ''
                }`}
              >
                {roleNav.label}
              </button>
            )}
          </nav>

          {/* Zone 3: Theme Switch & Account Controls */}
          <div className="flex items-center gap-3 shrink-0">
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />

            {isAuthenticated && user ? (
              <div className="hidden sm:flex items-center gap-3">
                <span className="max-w-[140px] truncate text-sm font-medium text-slate-700 dark:text-slate-300">
                  {user.name}
                </span>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Sign out
                </button>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="whitespace-nowrap shrink-0 px-2 py-2 text-sm font-medium text-slate-700 transition-colors hover:text-blue-700 dark:text-slate-200 dark:hover:text-blue-400"
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('register')}
                  className="inline-flex h-10 items-center justify-center whitespace-nowrap shrink-0 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:hover:bg-blue-500 dark:focus-visible:ring-offset-slate-950"
                >
                  Get Started
                </button>
              </div>
            )}

            <button
              type="button"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((open) => !open)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-100 md:hidden dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="border-t border-slate-200 bg-white px-4 py-4 md:hidden dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex flex-col gap-1">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigate('catalog', 'courses');
                }}
                className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-blue-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Courses
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigate('catalog', 'featured');
                }}
                className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-blue-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Featured
              </button>
              {roleNav && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onNavigate(roleNav.view);
                  }}
                  className="rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-blue-700 hover:bg-slate-100 dark:text-blue-400 dark:hover:bg-slate-800"
                >
                  {roleNav.label}
                </button>
              )}

              <div className="mt-2 border-t border-slate-200 pt-3 dark:border-slate-800">
                {isAuthenticated && user ? (
                  <div className="flex items-center justify-between px-3">
                    <span className="truncate text-sm font-medium text-slate-700 dark:text-slate-300">
                      {user.name} ({user.role.toLowerCase()})
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleLogout()}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
                    >
                      Sign out
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        onNavigate('login');
                      }}
                      className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-800 dark:border-slate-700 dark:text-slate-200"
                    >
                      Sign in
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        onNavigate('register');
                      }}
                      className="flex-1 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white"
                    >
                      Get Started
                    </button>
                  </div>
                )}
              </div>
            </div>
          </nav>
        )}
      </header>

      <main id="top" className="flex-1">
        {children}
      </main>

      {/* Clean Footer */}
      <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
            <div className="max-w-sm">
              <div className="flex items-center gap-2.5">
                <StudyNestLogo className="h-7 w-7 shrink-0" />
                <span className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-white">
                  StudyNest
                </span>
              </div>
              <p className="mt-2 text-sm font-medium text-blue-700 dark:text-blue-400">
                Learn. Grow. Succeed.
              </p>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Structured engineering, security, AI, and cloud curricula crafted for ambitious
                learners and builders.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-10 sm:gap-16">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Platform</h3>
                <ul className="mt-3 space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
                  <li>
                    <button
                      type="button"
                      onClick={() => onNavigate('catalog', 'featured')}
                      className="transition-colors hover:text-blue-700 dark:hover:text-blue-400"
                    >
                      Featured Tracks
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => onNavigate('catalog', 'courses')}
                      className="transition-colors hover:text-blue-700 dark:hover:text-blue-400"
                    >
                      Course Catalog
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => onNavigate('student')}
                      className="transition-colors hover:text-blue-700 dark:hover:text-blue-400"
                    >
                      Student Portal
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => onNavigate('instructor')}
                      className="transition-colors hover:text-blue-700 dark:hover:text-blue-400"
                    >
                      Instructor Studio
                    </button>
                  </li>
                </ul>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Disciplines</h3>
                <ul className="mt-3 space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
                  <li>Web Development</li>
                  <li>Cybersecurity</li>
                  <li>Artificial Intelligence</li>
                  <li>Cloud Computing</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-col gap-2 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:text-slate-400">
            <p>© {new Date().getFullYear()} StudyNest. All rights reserved.</p>
            <p>Full-stack educational platform built with React, Express, Prisma & PostgreSQL.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
