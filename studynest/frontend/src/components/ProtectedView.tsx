import type { ReactNode } from 'react';
import { Lock, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { AppView, UserRole } from '../types/auth';

interface ProtectedViewProps {
  allowedRoles: UserRole[];
  areaLabel: string;
  onNavigate: (view: AppView) => void;
  children: ReactNode;
}

export function ProtectedView({
  allowedRoles,
  areaLabel,
  onNavigate,
  children,
}: ProtectedViewProps) {
  const { user, isAuthenticated } = useAuth();

  if (!isAuthenticated || !user) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-20 sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-10 dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-400">
            <Lock className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-5 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Sign in required
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-[15px] dark:text-slate-400">
            Please sign in with an authorized StudyNest account to access {areaLabel}.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => onNavigate('register')}
              className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Create account
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (!allowedRoles.includes(user.role)) {
    const homeView: AppView = user.role === 'STUDENT' ? 'student' : 'instructor';
    const homeLabel = user.role === 'STUDENT' ? 'Go to My Learning' : 'Go to Instructor Studio';

    return (
      <section className="mx-auto max-w-2xl px-4 py-20 sm:px-6">
        <div
          role="alert"
          className="rounded-2xl border border-amber-200 bg-amber-50/70 p-8 text-center sm:p-10 dark:border-amber-900/60 dark:bg-amber-950/30"
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-5 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Access restricted
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-700 sm:text-[15px] dark:text-slate-300">
            You are signed in as <strong>{user.name}</strong> ({user.role.toLowerCase()}). Only{' '}
            {allowedRoles.map((r) => r.toLowerCase()).join(' or ')} accounts can view {areaLabel}.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate(homeView)}
              className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              {homeLabel}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('catalog')}
              className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Browse catalog
            </button>
          </div>
        </div>
      </section>
    );
  }

  return <>{children}</>;
}
