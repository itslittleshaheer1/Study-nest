import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Loader2 } from 'lucide-react';
import { CourseDetailModal } from '../components/CourseDetailModal';
import { CourseThumbnail } from '../components/CourseThumbnail';
import { ErrorState } from '../components/ErrorState';
import { useAuth } from '../context/AuthContext';
import { fetchStudentEnrollments, updateEnrollmentProgress } from '../services/api';
import type { AppView, StudentEnrollment } from '../types/auth';
import type { CourseSummary } from '../types/course';
import { formatDifficultyLabel, formatLessonCount } from '../utils/formatters';

interface StudentDashboardPageProps {
  onNavigate: (view: AppView) => void;
}

export function StudentDashboardPage({ onNavigate }: StudentDashboardPageProps) {
  const { user } = useAuth();
  const [enrollments, setEnrollments] = useState<StudentEnrollment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingCourseId, setSavingCourseId] = useState<string | null>(null);
  const [activeCourse, setActiveCourse] = useState<CourseSummary | null>(null);

  const loadEnrollments = useCallback(async (signal?: AbortSignal) => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchStudentEnrollments(signal);
      setEnrollments(data);
    } catch (err) {
      if (signal?.aborted) {
        return;
      }
      setError(err instanceof Error ? err.message : 'Unable to load your enrolled courses.');
    } finally {
      if (!signal?.aborted) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadEnrollments(controller.signal);
    return () => controller.abort();
  }, [loadEnrollments]);

  const handleProgressCommit = async (courseId: string, nextValue: number) => {
    setSavingCourseId(courseId);
    try {
      const result = await updateEnrollmentProgress(courseId, nextValue);
      setEnrollments((prev) =>
        prev.map((item) =>
          item.courseId === result.courseId
            ? { ...item, progressPercentage: result.progressPercentage }
            : item,
        ),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update course progress.');
    } finally {
      setSavingCourseId(null);
    }
  };

  const averageProgress = useMemo(() => {
    if (enrollments.length === 0) return 0;
    const sum = enrollments.reduce((acc, item) => acc + item.progressPercentage, 0);
    return Math.round(sum / enrollments.length);
  }, [enrollments]);

  const completedCount = useMemo(
    () => enrollments.filter((item) => item.progressPercentage === 100).length,
    [enrollments],
  );

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-8 sm:flex-row sm:items-end sm:justify-between dark:border-slate-800">
        <div>
          <p className="text-xs font-semibold tracking-wide text-blue-700 dark:text-blue-400">
            Student Workspace
          </p>
          <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Welcome back, {user?.name}
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Track your active courses and update completion progress between 0% and 100%.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('catalog')}
          className="inline-flex shrink-0 items-center gap-2 self-start whitespace-nowrap rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 sm:self-auto dark:bg-blue-600 dark:hover:bg-blue-500"
        >
          Browse Catalog
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Metrics Strip */}
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Enrolled courses</p>
          <p className="mt-1 font-mono text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
            {enrollments.length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Average progress</p>
          <p className="mt-1 font-mono text-3xl font-bold tabular-nums text-blue-700 dark:text-blue-400">
            {averageProgress}%
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Completed tracks</p>
          <p className="mt-1 font-mono text-3xl font-bold tabular-nums text-violet-700 dark:text-violet-400">
            {completedCount}
          </p>
        </div>
      </div>

      {/* Content States */}
      <div className="mt-10">
        {isLoading && (
          <div className="flex items-center gap-2.5 text-sm text-slate-600 dark:text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin text-blue-600" aria-hidden="true" />
            Loading your enrollments...
          </div>
        )}

        {!isLoading && error && (
          <ErrorState message={error} onRetry={() => void loadEnrollments()} />
        )}

        {!isLoading && !error && enrollments.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-slate-900/60">
            <BookOpen className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
            <h2 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">
              You haven&apos;t enrolled in any courses yet
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400">
              Explore the StudyNest catalog, open any course syllabus, and click Enroll to start
              tracking your progress here.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('catalog')}
              className="mt-6 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
            >
              Explore courses
            </button>
          </div>
        )}

        {!isLoading && !error && enrollments.length > 0 && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {enrollments.map((enrollment) => {
              const { course } = enrollment;
              const isCompleted = enrollment.progressPercentage === 100;
              const isSaving = savingCourseId === enrollment.courseId;

              return (
                <article
                  key={enrollment.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex flex-col sm:flex-row">
                    <div className="h-36 shrink-0 sm:h-auto sm:w-44">
                      <CourseThumbnail
                        slug={course.slug}
                        category={course.category}
                        title={course.title}
                        className="h-full w-full"
                      />
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                        <span className="text-blue-700 dark:text-blue-400">{course.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatDifficultyLabel(course.level)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{formatLessonCount(course.lessonCount)}</span>
                      </div>
                      <h2 className="mt-2 text-lg font-semibold leading-snug text-slate-900 dark:text-white">
                        {course.title}
                      </h2>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        Instructor: {course.instructor.name}
                      </p>

                      {/* Progress Control */}
                      <div className="mt-5">
                        <div className="flex items-center justify-between text-xs font-medium">
                          <label
                            htmlFor={`progress-${enrollment.courseId}`}
                            className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300"
                          >
                            {isCompleted && (
                              <CheckCircle2
                                className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
                                aria-hidden="true"
                              />
                            )}
                            {isCompleted ? 'Completed' : 'Course progress'}
                          </label>
                          <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                            {isSaving ? 'Saving...' : `${enrollment.progressPercentage}%`}
                          </span>
                        </div>
                        <input
                          id={`progress-${enrollment.courseId}`}
                          type="range"
                          min={0}
                          max={100}
                          step={5}
                          value={enrollment.progressPercentage}
                          onChange={(event) => {
                            const val = Number(event.target.value);
                            setEnrollments((prev) =>
                              prev.map((item) =>
                                item.courseId === enrollment.courseId
                                  ? { ...item, progressPercentage: val }
                                  : item,
                              ),
                            );
                          }}
                          onMouseUp={(event) =>
                            void handleProgressCommit(
                              enrollment.courseId,
                              Number((event.target as HTMLInputElement).value),
                            )
                          }
                          onTouchEnd={(event) =>
                            void handleProgressCommit(
                              enrollment.courseId,
                              Number((event.target as HTMLInputElement).value),
                            )
                          }
                          onKeyUp={(event) =>
                            void handleProgressCommit(
                              enrollment.courseId,
                              Number((event.target as HTMLInputElement).value),
                            )
                          }
                          className="mt-2 h-2 w-full cursor-pointer accent-blue-600"
                        />
                      </div>

                      <div className="mt-4 flex items-center justify-end">
                        <button
                          type="button"
                          onClick={() => setActiveCourse(course)}
                          className="text-xs font-semibold text-blue-700 hover:underline dark:text-blue-400"
                        >
                          View syllabus
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <CourseDetailModal
        course={activeCourse}
        onClose={() => setActiveCourse(null)}
        onNavigate={onNavigate}
        enrolledCourseIds={enrollments.map((item) => item.courseId)}
      />
    </section>
  );
}
