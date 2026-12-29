import { useState, type ReactNode } from 'react';
import { Menu, X } from 'lucide-react';
import { StudyNestLogo } from '../components/StudyNestLogo';
import { ThemeToggle } from '../components/ThemeToggle';
import type { Theme } from '../hooks/useTheme';

interface MainLayoutProps {
  theme: Theme;
  onToggleTheme: () => void;
  children: ReactNode;
}

const NAV_LINKS = [
  { label: 'Courses', href: '#courses' },
  { label: 'Featured', href: '#featured' },
  { label: 'Paths', href: '#paths' },
  { label: 'About', href: '#about' },
];

export function MainLayout({ theme, onToggleTheme, children }: MainLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 transition-colors duration-200 dark:bg-[#0B1120] dark:text-slate-100">
      {/* Clean 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0B1120]/90">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#top"
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-lg font-bold tracking-tight text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 rounded-lg dark:text-white dark:focus-visible:ring-offset-slate-950"
          >
            <StudyNestLogo className="h-8 w-8 shrink-0" />
            <span className="font-display">StudyNest</span>
          </a>

          {/* Zone 2: Single-line Nav Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="whitespace-nowrap shrink-0 transition-colors hover:text-blue-700 hover:underline hover:underline-offset-4 dark:hover:text-blue-400"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Zone 3: Theme Switch & Primary Action */}
          <div className="flex items-center gap-3 shrink-0">
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
            <a
              href="#courses"
              className="hidden sm:inline-flex items-center justify-center whitespace-nowrap shrink-0 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:bg-blue-600 dark:hover:bg-blue-500 dark:focus-visible:ring-offset-slate-950"
            >
              Explore Courses
            </a>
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
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-blue-700 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-blue-400"
                >
                  {link.label}
                </a>
              ))}
              <a
                href="#courses"
                onClick={() => setMobileMenuOpen(false)}
                className="mt-2 inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700"
              >
                Explore Courses
              </a>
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
                    <a href="#featured" className="transition-colors hover:text-blue-700 dark:hover:text-blue-400">
                      Featured Tracks
                    </a>
                  </li>
                  <li>
                    <a href="#courses" className="transition-colors hover:text-blue-700 dark:hover:text-blue-400">
                      Course Catalog
                    </a>
                  </li>
                  <li>
                    <a href="#paths" className="transition-colors hover:text-blue-700 dark:hover:text-blue-400">
                      Learning Paths
                    </a>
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
