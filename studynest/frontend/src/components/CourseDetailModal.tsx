import { useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, ExternalLink, Loader2, Users, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { enrollInCourse, fetchCourseBySlug } from '../services/api';
import type { AppView } from '../types/auth';
import type { CourseDetail, CourseSummary } from '../types/course';
import {
  formatDifficultyLabel,
  formatEnrollmentCount,
  formatLessonCount,
  formatPrice,
  isSafeHttpUrl,
} from '../utils/formatters';
import { CourseThumbnail } from './CourseThumbnail';

interface CourseDetailModalProps {
  course: CourseSummary | null;
  onClose: () => void;
  onNavigate?: (view: AppView) => void;
  enrolledCourseIds?: string[];
  onEnrolled?: (courseId: string) => void;
}

export function CourseDetailModal({
  course,
  onClose,
  onNavigate,
  enrolledCourseIds = [],
  onEnrolled,
}: CourseDetailModalProps) {
  const { user, isAuthenticated } = useAuth();
  const [detail, setDetail] = useState<CourseDetail | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [isEnrolling, setIsEnrolling] = useState<boolean>(false);
  const [enrollMessage, setEnrollMessage] = useState<string | null>(null);
  const [justEnrolled, setJustEnrolled] = useState<boolean>(false);

  useEffect(() => {
    setEnrollMessage(null);
    setJustEnrolled(false);
    if (!course) {
      setDetail(null);
      setError(null);
      return;
    }

    const controller = new AbortController();
    setIsLoading(true);
    setError(null);

    async function loadDetail(slug: string) {
      try {
        const result = await fetchCourseBySlug(slug, controller.signal);
        setDetail(result);
      } catch (err) {
        if (controller.signal.aborted) {
          return;
        }
        setError(err instanceof Error ? err.message : 'Unable to load course syllabus.');
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadDetail(course.slug);
    return () => controller.abort();
  }, [course]);

  useEffect(() => {
    if (!course) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [course, onClose]);

  if (!course) {
    return null;
  }

  const displayed = detail ?? null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="course-modal-title"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header Artwork */}
        <div className="relative h-44 shrink-0 overflow-hidden sm:h-52">
          <CourseThumbnail
            slug={course.slug}
            category={course.category}
            title={course.title}
            className="h-full w-full"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close course details"
            className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-slate-950/60 text-white backdrop-blur-sm transition-colors hover:bg-slate-950/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
          <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-blue-200">
              <span>{course.category}</span>
              <span aria-hidden="true">·</span>
              <span>{formatDifficultyLabel(course.level)}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{formatLessonCount(course.lessonCount)}</span>
            </div>
            <h2
              id="course-modal-title"
              className="mt-1.5 text-xl font-bold tracking-tight text-white sm:text-2xl"
            >
              {course.title}
            </h2>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-600 dark:text-slate-300">
              <span>
                Instructor:{' '}
                <strong className="font-semibold text-slate-900 dark:text-white">
                  {course.instructor.name}
                </strong>
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Users className="h-4 w-4 text-slate-400" aria-hidden="true" />
                {formatEnrollmentCount(course.enrollmentCount)}
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <BookOpen className="h-4 w-4 text-slate-400" aria-hidden="true" />
                {formatLessonCount(course.lessonCount)}
              </span>
            </div>
            <div className="font-mono text-2xl font-bold tabular-nums text-blue-700 dark:text-blue-400">
              {formatPrice(course.price)}
            </div>
          </div>

          <p className="mt-5 text-sm leading-relaxed text-slate-700 sm:text-[15px] dark:text-slate-300">
            {course.description}
          </p>

          <div className="mt-7">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Course Syllabus
            </h3>

            {isLoading && (
              <div className="mt-4 flex items-center gap-2.5 text-sm text-slate-500 dark:text-slate-400">
                <Loader2 className="h-4 w-4 animate-spin text-blue-600" aria-hidden="true" />
                Loading lesson sequence from API...
              </div>
            )}

            {error && !isLoading && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
                {error}
              </div>
            )}

            {!isLoading && !error && displayed && (
              <ol className="mt-4 divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                {displayed.lessons.map((lesson) => {
                  const hasSafeVideo =
                    !lesson.contentLocked && Boolean(lesson.videoUrl) && isSafeHttpUrl(lesson.videoUrl!);
                  return (
                    <li
                      key={lesson.id}
                      className="flex flex-col gap-2 bg-white p-4 sm:flex-row sm:items-start sm:justify-between dark:bg-slate-900/60"
                    >
                      <div className="flex gap-3.5">
                        <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-blue-50 font-mono text-xs font-semibold tabular-nums text-blue-700 dark:bg-blue-950/70 dark:text-blue-300">
                          {String(lesson.order).padStart(2, '0')}
                        </span>
                        <div>
                          <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {lesson.title}
                          </h4>
                          {lesson.content && (
                            <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-400">
                              {lesson.content}
                            </p>
                          )}
                        </div>
                      </div>
                      {hasSafeVideo && lesson.videoUrl && (
                        <a
                          href={lesson.videoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex shrink-0 items-center gap-1 self-start whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium text-blue-700 transition-colors hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/60"
                        >
                          Preview
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      )}
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-5 py-4 sm:px-6 dark:border-slate-800 dark:bg-slate-900/90">
          <div className="min-w-0 text-xs text-slate-600 dark:text-slate-400">
            {enrollMessage && (
              <span
                className={
                  justEnrolled
                    ? 'inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-400'
                    : 'font-medium text-red-700 dark:text-red-400'
                }
              >
                {justEnrolled && <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />}
                {enrollMessage}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {!isAuthenticated && onNavigate && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate('login');
                }}
                className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
              >
                Sign in to enroll
              </button>
            )}

            {isAuthenticated && user?.role === 'STUDENT' && (
              <>
                {enrolledCourseIds.includes(course.id) || justEnrolled ? (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigate?.('student');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Go to My Learning
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isEnrolling}
                    onClick={async () => {
                      setIsEnrolling(true);
                      setEnrollMessage(null);
                      try {
                        await enrollInCourse(course.id);
                        setJustEnrolled(true);
                        setEnrollMessage('Enrolled! Track progress in My Learning.');
                        onEnrolled?.(course.id);
                      } catch (err) {
                        const msg =
                          err instanceof Error ? err.message : 'Unable to complete enrollment.';
                        setEnrollMessage(msg);
                        if (msg.toLowerCase().includes('already enrolled')) {
                          setJustEnrolled(true);
                        }
                      } finally {
                        setIsEnrolling(false);
                      }
                    }}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
                  >
                    {isEnrolling && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                    Enroll now
                  </button>
                )}
              </>
            )}

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:bg-slate-800 dark:hover:bg-slate-700 dark:focus-visible:ring-offset-slate-900"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
