import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Lock,
  SearchX,
  UserCheck,
  Users,
} from 'lucide-react';
import { CourseThumbnail } from '../components/CourseThumbnail';
import { ErrorState } from '../components/ErrorState';
import { useAuth } from '../context/AuthContext';
import { ApiError, enrollInCourse, fetchCourseBySlug } from '../services/api';
import type { AppView } from '../types/auth';
import type { CourseDetail } from '../types/course';
import { formatDifficultyLabel, formatLessonCount, formatPrice } from '../utils/formatters';

interface CourseDetailPageProps {
  slug: string;
  onNavigate: (view: AppView, anchorId?: string) => void;
}

export function CourseDetailPage({ slug, onNavigate }: CourseDetailPageProps) {
  const { user, isAuthenticated } = useAuth();
  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enrollBusy, setEnrollBusy] = useState(false);
  const [enrollError, setEnrollError] = useState<string | null>(null);

  const loadCourse = useCallback(
    async (signal?: AbortSignal) => {
      setIsLoading(true);
      setNotFound(false);
      setError(null);
      setEnrollError(null);
      try {
        const data = await fetchCourseBySlug(slug, signal);
        setCourse(data);
      } catch (err) {
        if (signal?.aborted) {
          return;
        }
        if (err instanceof ApiError && (err.status === 404 || err.status === 400)) {
          setNotFound(true);
          setCourse(null);
        } else {
          setError(err instanceof Error ? err.message : 'Unable to load course details.');
        }
      } finally {
        if (!signal?.aborted) {
          setIsLoading(false);
        }
      }
    },
    [slug],
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadCourse(controller.signal);
    return () => controller.abort();
  }, [loadCourse, user?.id]);

  const handleEnroll = async () => {
    if (!course) return;
    setEnrollBusy(true);
    setEnrollError(null);
    try {
      await enrollInCourse(course.id);
      // Refetch so server unlocks full lesson content & video URLs cleanly
      await loadCourse();
    } catch (err) {
      setEnrollError(err instanceof Error ? err.message : 'Unable to enroll in this course.');
    } finally {
      setEnrollBusy(false);
    }
  };

  if (isLoading) {
    return (
      <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-400">
          <Loader2 className="h-5 w-5 animate-spin text-blue-600" aria-hidden="true" />
          Loading course syllabus...
        </div>
      </section>
    );
  }

  if (notFound) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-24 text-center sm:px-6 lg:px-8">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
          <SearchX className="h-7 w-7" aria-hidden="true" />
        </div>
        <p className="mt-6 font-mono text-xs font-semibold tracking-wider text-blue-700 dark:text-blue-400">
          404 · Course Not Found
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          We couldn’t find that course
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          No published course exists at <code className="font-mono text-xs">{slug}</code>. It may
          have been moved, unpublished as a draft, or the URL may contain a typo.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('catalog', 'courses')}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Course Catalog
          </button>
        </div>
      </section>
    );
  }

  if (error || !course) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <ErrorState message={error ?? 'Unable to load course.'} onRetry={() => void loadCourse()} />
      </section>
    );
  }

  const isOwner = Boolean(user && (user.role === 'ADMIN' || user.id === course.instructor.id));

  return (
    <article className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <button
        type="button"
        onClick={() => onNavigate('catalog', 'courses')}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-blue-700 dark:text-slate-400 dark:hover:text-blue-400"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        All courses
      </button>

      {/* Draft Banner when previewed by owning instructor or admin */}
      {course.status === 'DRAFT' && (
        <div className="mt-6 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
          <strong>Draft Preview:</strong> This course is currently unpublished and hidden from
          students and guests. Publish it in Instructor Studio when ready.
        </div>
      )}

      {/* Hero Card */}
      <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="h-48 w-full overflow-hidden border-b border-slate-200 sm:h-56 dark:border-slate-800">
          <CourseThumbnail
            slug={course.slug}
            category={course.category}
            title={course.title}
            className="h-full w-full"
          />
        </div>

        <div className="p-6 sm:p-8 lg:p-10">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-blue-700 dark:text-blue-400">
                  {course.category}
                </span>
                <span aria-hidden="true">·</span>
                <span>{formatDifficultyLabel(course.level)}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{formatLessonCount(course.lessonCount)}</span>
                {course.status === 'DRAFT' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-amber-700 dark:text-amber-400">Draft</span>
                  </>
                )}
              </div>

              <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
                {course.title}
              </h1>

              <p className="mt-4 max-w-3xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
                {course.description}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-slate-700 dark:text-slate-300">
                <span className="inline-flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                  Instructor: <strong>{course.instructor.name}</strong>
                </span>
                <span className="inline-flex items-center gap-2 tabular-nums">
                  <Users className="h-4 w-4 text-violet-600 dark:text-violet-400" aria-hidden="true" />
                  {course.enrollmentCount} enrolled
                </span>
              </div>
            </div>

            {/* Enrollment Box */}
            <aside className="w-full shrink-0 rounded-xl border border-slate-200 bg-slate-50 p-5 lg:w-64 dark:border-slate-800 dark:bg-slate-800/50">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Course tuition</p>
              <p className="mt-1 font-mono text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
                {formatPrice(course.price)}
              </p>

              {enrollError && (
                <p role="alert" className="mt-3 text-xs font-medium text-red-700 dark:text-red-400">
                  {enrollError}
                </p>
              )}

              <div className="mt-5">
                {isOwner ? (
                  <button
                    type="button"
                    onClick={() => onNavigate('instructor')}
                    className="inline-flex w-full items-center justify-center rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                  >
                    Manage in Studio
                  </button>
                ) : course.isEnrolled ? (
                  <div className="space-y-2.5">
                    <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Enrolled — full access unlocked
                    </p>
                    <button
                      type="button"
                      onClick={() => onNavigate('student')}
                      className="inline-flex w-full items-center justify-center rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                    >
                      Go to My Learning
                    </button>
                  </div>
                ) : isAuthenticated && user?.role === 'STUDENT' ? (
                  <button
                    type="button"
                    disabled={enrollBusy}
                    onClick={() => void handleEnroll()}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:from-blue-700 hover:to-violet-700 disabled:opacity-60"
                  >
                    {enrollBusy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                    Enroll Now
                  </button>
                ) : !isAuthenticated ? (
                  <button
                    type="button"
                    onClick={() => onNavigate('login')}
                    className="inline-flex w-full items-center justify-center rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                  >
                    Sign in to Enroll
                  </button>
                ) : (
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    Signed in as an instructor. Switch to a student account to enroll.
                  </p>
                )}
              </div>
            </aside>
          </div>
        </div>
      </div>

      {/* Curriculum Section */}
      <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-2 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              Course Curriculum
            </h2>
          </div>
          {!course.canViewLessonContent && course.lessons.length > 0 && (
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              Lesson titles preview — enroll to unlock full content & video links
            </p>
          )}
        </div>

        {course.lessons.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No lessons have been added to this course yet.
          </p>
        ) : (
          <ol className="divide-y divide-slate-200 dark:divide-slate-800">
            {course.lessons.map((lesson) => {
              const locked = lesson.contentLocked || !course.canViewLessonContent;
              return (
                <li key={lesson.id} className="flex items-start gap-4 py-5">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 font-mono text-xs font-semibold tabular-nums text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {lesson.order}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                        {lesson.title}
                      </h3>
                      {locked && (
                        <Lock
                          className="h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500"
                          aria-label="Enrolled access required"
                        />
                      )}
                    </div>

                    {!locked && lesson.content && (
                      <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                        {lesson.content}
                      </p>
                    )}

                    {!locked && lesson.videoUrl && (
                      <a
                        href={lesson.videoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:underline dark:text-blue-400"
                      >
                        Watch lesson video
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </article>
  );
}
