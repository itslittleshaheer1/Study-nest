import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, GraduationCap, Loader2, Presentation, ShieldCheck } from 'lucide-react';
import { StudyNestLogo } from '../components/StudyNestLogo';
import { useAuth } from '../context/AuthContext';
import type { AppView, SelfRegisterRole } from '../types/auth';

interface AuthPageProps {
  mode: 'login' | 'register';
  onModeChange: (mode: 'login' | 'register') => void;
  onSuccess: (destination: AppView) => void;
}

export function AuthPage({ mode, onModeChange, onSuccess }: AuthPageProps) {
  const { login, register } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<SelfRegisterRole>('STUDENT');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isRegister = mode === 'register';

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    if (isRegister) {
      if (name.trim().length < 2) {
        setError('Please enter your full name (at least 2 characters).');
        return;
      }
      if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
        setError('Password must be at least 8 characters and include a letter and a number.');
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const user = isRegister
        ? await register({
            name: name.trim(),
            email: email.trim(),
            password,
            role,
          })
        : await login(email.trim(), password);

      onSuccess(user.role === 'STUDENT' ? 'student' : 'instructor');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to complete authentication. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div className="grid grid-cols-1 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:grid-cols-12 dark:border-slate-800 dark:bg-slate-900">
        {/* Editorial Side Panel */}
        <div className="flex flex-col justify-between bg-gradient-to-br from-blue-700 via-indigo-700 to-violet-800 p-8 text-white lg:col-span-5 lg:p-10">
          <div>
            <div className="flex items-center gap-2.5">
              <StudyNestLogo className="h-8 w-8 shrink-0" />
              <span className="font-display text-lg font-bold tracking-tight">StudyNest</span>
            </div>
            <h1 className="headline-balance mt-8 text-2xl font-bold tracking-tight sm:text-3xl">
              {isRegister ? 'Create your learning workspace' : 'Welcome back to StudyNest'}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-blue-100">
              {isRegister
                ? 'Choose a student account to track enrolled courses and progress, or an instructor account to publish curricula.'
                : 'Sign in to access your role-specific dashboard, track course progress, or manage published tracks.'}
            </p>
          </div>

          <div className="mt-10 space-y-4 border-t border-white/20 pt-6 text-xs text-blue-100">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-200" aria-hidden="true" />
              <p className="leading-relaxed">
                Passwords are salted and hashed on the server. Session tokens stay strictly in
                memory and are revoked immediately when you sign out.
              </p>
            </div>
            <div className="rounded-xl bg-white/10 p-3.5 text-xs leading-relaxed text-blue-50">
              <p className="font-semibold text-white">Local seeded test accounts</p>
              <p className="mt-1 font-mono text-[11px] text-blue-100">
                Student: aria.patel@example.edu
              </p>
              <p className="font-mono text-[11px] text-blue-100">
                Instructor: maya.chen@studynest.edu
              </p>
              <p className="mt-1 text-[11px] text-blue-100">
                Seed password matches <code className="font-mono">SEED_DEFAULT_PASSWORD</code>{' '}
                (default: <code className="font-mono">StudyNestDemo#2026</code>).
              </p>
            </div>
          </div>
        </div>

        {/* Form Column */}
        <div className="p-6 sm:p-8 lg:col-span-7 lg:p-10">
          {/* Segmented Mode Switch */}
          <div
            className="inline-flex w-full rounded-xl bg-slate-100 p-1 sm:w-auto dark:bg-slate-800"
            role="tablist"
            aria-label="Authentication mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={!isRegister}
              onClick={() => {
                setError(null);
                onModeChange('login');
              }}
              className={`flex-1 whitespace-nowrap rounded-lg px-5 py-2 text-sm font-medium transition-colors sm:flex-none ${
                !isRegister
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isRegister}
              onClick={() => {
                setError(null);
                onModeChange('register');
              }}
              className={`flex-1 whitespace-nowrap rounded-lg px-5 py-2 text-sm font-medium transition-colors sm:flex-none ${
                isRegister
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              Create account
            </button>
          </div>

          <h2 className="mt-6 text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            {isRegister ? 'Register a new account' : 'Sign in with email'}
          </h2>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
              >
                {error}
              </div>
            )}

            {isRegister && (
              <>
                <fieldset>
                  <legend className="text-sm font-medium text-slate-800 dark:text-slate-200">
                    I am joining as a
                  </legend>
                  <div className="mt-2 grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setRole('STUDENT')}
                      aria-pressed={role === 'STUDENT'}
                      className={`flex items-center gap-2.5 rounded-xl border p-3.5 text-left transition-colors ${
                        role === 'STUDENT'
                          ? 'border-blue-600 bg-blue-50/70 text-blue-900 dark:border-blue-500 dark:bg-blue-950/40 dark:text-blue-100'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300'
                      }`}
                    >
                      <GraduationCap className="h-5 w-5 shrink-0" aria-hidden="true" />
                      <div>
                        <p className="text-sm font-semibold">Student</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Enroll & track progress
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setRole('INSTRUCTOR')}
                      aria-pressed={role === 'INSTRUCTOR'}
                      className={`flex items-center gap-2.5 rounded-xl border p-3.5 text-left transition-colors ${
                        role === 'INSTRUCTOR'
                          ? 'border-violet-600 bg-violet-50/70 text-violet-900 dark:border-violet-500 dark:bg-violet-950/40 dark:text-violet-100'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300'
                      }`}
                    >
                      <Presentation className="h-5 w-5 shrink-0" aria-hidden="true" />
                      <div>
                        <p className="text-sm font-semibold">Instructor</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Publish & manage courses
                        </p>
                      </div>
                    </button>
                  </div>
                </fieldset>

                <div>
                  <label
                    htmlFor="auth-name"
                    className="block text-sm font-medium text-slate-800 dark:text-slate-200"
                  >
                    Full name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    autoComplete="name"
                    required
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Alex Rivera"
                    className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500"
                  />
                </div>
              </>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-sm font-medium text-slate-800 dark:text-slate-200"
              >
                Email address
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.edu"
                className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500"
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-sm font-medium text-slate-800 dark:text-slate-200"
              >
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder={isRegister ? 'At least 8 characters with letters & numbers' : 'Enter your password'}
                  className="h-11 w-full rounded-xl border border-slate-300 bg-white pl-3.5 pr-11 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-white"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {isRegister && (
                <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                  Minimum 8 characters including at least one letter and one number.
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 text-sm font-semibold text-white transition-all hover:from-blue-700 hover:to-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:opacity-60 dark:focus-visible:ring-offset-slate-900"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {isRegister ? 'Create Account' : 'Sign In'}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
