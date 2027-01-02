import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { CourseThumbnail } from '../components/CourseThumbnail';
import { ErrorState } from '../components/ErrorState';
import { useAuth } from '../context/AuthContext';
import {
  ApiError,
  createInstructorCourse,
  createInstructorLesson,
  deleteInstructorCourse,
  deleteInstructorLesson,
  fetchInstructorCourseLessons,
  fetchInstructorCourses,
  reorderInstructorLessons,
  updateInstructorCourse,
  updateInstructorCourseStatus,
  updateInstructorLesson,
} from '../services/api';
import type { CourseSummary, DifficultyLevel, FullLesson } from '../types/course';
import { formatDifficultyLabel, formatLessonCount, formatPrice } from '../utils/formatters';

const CATEGORIES = [
  'Web Development',
  'Cybersecurity',
  'Artificial Intelligence',
  'Cloud Computing',
];

interface InstructorStudioPageProps {
  onOpenCourse?: (slug: string) => void;
}

function mapDetailsToRecord(err: unknown): Record<string, string> {
  if (!(err instanceof ApiError)) {
    return {};
  }
  const map: Record<string, string> = {};
  for (const detail of err.details) {
    if (detail.field) {
      map[detail.field] = detail.message;
    }
  }
  return map;
}

export function InstructorStudioPage({ onOpenCourse }: InstructorStudioPageProps) {
  const { user } = useAuth();
  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Course create / edit form state
  const [formMode, setFormMode] = useState<'closed' | 'create' | 'edit'>('closed');
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [level, setLevel] = useState<DifficultyLevel>('BEGINNER');
  const [price, setPrice] = useState('49.00');
  const [description, setDescription] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSavingCourse, setIsSavingCourse] = useState(false);

  // Course delete & publish state
  const [confirmDeleteCourseId, setConfirmDeleteCourseId] = useState<string | null>(null);
  const [deletingCourseId, setDeletingCourseId] = useState<string | null>(null);
  const [togglingStatusId, setTogglingStatusId] = useState<string | null>(null);

  // Lesson Manager state
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [lessons, setLessons] = useState<FullLesson[]>([]);
  const [lessonsLoading, setLessonsLoading] = useState(false);
  const [lessonsError, setLessonsError] = useState<string | null>(null);
  const [lessonFormMode, setLessonFormMode] = useState<'closed' | 'create' | 'edit'>('closed');
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonVideoUrl, setLessonVideoUrl] = useState('');
  const [lessonContent, setLessonContent] = useState('');
  const [lessonFieldErrors, setLessonFieldErrors] = useState<Record<string, string>>({});
  const [lessonFormError, setLessonFormError] = useState<string | null>(null);
  const [isSavingLesson, setIsSavingLesson] = useState(false);
  const [isReordering, setIsReordering] = useState(false);
  const [confirmDeleteLessonId, setConfirmDeleteLessonId] = useState<string | null>(null);
  const [deletingLessonId, setDeletingLessonId] = useState<string | null>(null);

  const loadCourses = useCallback(async (signal?: AbortSignal) => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchInstructorCourses(signal);
      setCourses(data);
    } catch (err) {
      if (signal?.aborted) {
        return;
      }
      setError(err instanceof Error ? err.message : 'Unable to load your courses.');
    } finally {
      if (!signal?.aborted) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadCourses(controller.signal);
    return () => controller.abort();
  }, [loadCourses]);

  const selectedCourse = useMemo(
    () => courses.find((item) => item.id === selectedCourseId) ?? null,
    [courses, selectedCourseId],
  );

  const loadLessons = useCallback(async (courseId: string, signal?: AbortSignal) => {
    setLessonsLoading(true);
    setLessonsError(null);
    try {
      const data = await fetchInstructorCourseLessons(courseId, signal);
      setLessons(data);
    } catch (err) {
      if (signal?.aborted) {
        return;
      }
      setLessonsError(err instanceof Error ? err.message : 'Unable to load lessons.');
    } finally {
      if (!signal?.aborted) {
        setLessonsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!selectedCourseId) {
      setLessons([]);
      return;
    }
    const controller = new AbortController();
    void loadLessons(selectedCourseId, controller.signal);
    return () => controller.abort();
  }, [selectedCourseId, loadLessons]);

  const publishedCount = useMemo(
    () => courses.filter((c) => c.status === 'PUBLISHED').length,
    [courses],
  );
  const draftCount = useMemo(
    () => courses.filter((c) => c.status === 'DRAFT').length,
    [courses],
  );
  const totalStudents = useMemo(
    () => courses.reduce((sum, c) => sum + c.enrollmentCount, 0),
    [courses],
  );

  const openCreateCourseForm = () => {
    setEditingCourseId(null);
    setTitle('');
    setCategory(CATEGORIES[0]);
    setLevel('BEGINNER');
    setPrice('49.00');
    setDescription('');
    setFieldErrors({});
    setFormError(null);
    setNotice(null);
    setFormMode('create');
  };

  const openEditCourseForm = (course: CourseSummary) => {
    setEditingCourseId(course.id);
    setTitle(course.title);
    setCategory(course.category);
    setLevel(course.level);
    setPrice(course.price.toFixed(2));
    setDescription(course.description);
    setFieldErrors({});
    setFormError(null);
    setNotice(null);
    setFormMode('edit');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const validateCourseForm = (): { valid: boolean; parsedPrice: number } => {
    const errors: Record<string, string> = {};
    const trimmedTitle = title.trim();
    const trimmedDescription = description.trim();
    const parsedPrice = Number(price);

    if (trimmedTitle.length < 5 || trimmedTitle.length > 100) {
      errors.title = 'Course title must be between 5 and 100 characters.';
    }
    if (trimmedDescription.length < 20 || trimmedDescription.length > 1200) {
      errors.description = 'Description must be between 20 and 1,200 characters.';
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0 || parsedPrice > 9999.99) {
      errors.price = 'Price must be a valid non-negative amount (up to $9,999.99).';
    }

    setFieldErrors(errors);
    return { valid: Object.keys(errors).length === 0, parsedPrice };
  };

  const handleSaveCourse = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setNotice(null);

    const { valid, parsedPrice } = validateCourseForm();
    if (!valid) {
      return;
    }

    const payload = {
      title: title.trim(),
      category,
      level,
      price: parsedPrice,
      description: description.trim(),
    };

    setIsSavingCourse(true);
    try {
      if (formMode === 'edit' && editingCourseId) {
        const updated = await updateInstructorCourse(editingCourseId, payload);
        setCourses((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
        setNotice(`Saved changes to "${updated.title}".`);
      } else {
        const created = await createInstructorCourse(payload);
        setCourses((prev) => [created, ...prev]);
        setSelectedCourseId(created.id);
        setNotice(
          `Created "${created.title}" as a Draft. Add lessons below, then publish when ready.`,
        );
      }
      setFormMode('closed');
      setEditingCourseId(null);
      setFieldErrors({});
    } catch (err) {
      setFieldErrors(mapDetailsToRecord(err));
      setFormError(err instanceof Error ? err.message : 'Unable to save course.');
    } finally {
      setIsSavingCourse(false);
    }
  };

  const handleTogglePublish = async (course: CourseSummary) => {
    const nextStatus = course.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
    setTogglingStatusId(course.id);
    setError(null);
    setNotice(null);
    try {
      const updated = await updateInstructorCourseStatus(course.id, nextStatus);
      setCourses((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      setNotice(
        updated.status === 'PUBLISHED'
          ? `"${updated.title}" is now published and visible in the public catalog.`
          : `"${updated.title}" was moved back to Draft and hidden from students.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update course status.');
    } finally {
      setTogglingStatusId(null);
    }
  };

  const handleDeleteCourse = async (courseId: string) => {
    setDeletingCourseId(courseId);
    setError(null);
    setNotice(null);
    try {
      await deleteInstructorCourse(courseId);
      setCourses((prev) => prev.filter((item) => item.id !== courseId));
      if (selectedCourseId === courseId) {
        setSelectedCourseId(null);
      }
      setConfirmDeleteCourseId(null);
      setNotice('Course and its lessons were deleted.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete course.');
    } finally {
      setDeletingCourseId(null);
    }
  };

  // Lesson handlers
  const openCreateLessonForm = () => {
    setEditingLessonId(null);
    setLessonTitle('');
    setLessonVideoUrl('https://videos.studynest.edu/');
    setLessonContent('');
    setLessonFieldErrors({});
    setLessonFormError(null);
    setLessonFormMode('create');
  };

  const openEditLessonForm = (lesson: FullLesson) => {
    setEditingLessonId(lesson.id);
    setLessonTitle(lesson.title);
    setLessonVideoUrl(lesson.videoUrl);
    setLessonContent(lesson.content);
    setLessonFieldErrors({});
    setLessonFormError(null);
    setLessonFormMode('edit');
  };

  const validateLessonForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (lessonTitle.trim().length < 3 || lessonTitle.trim().length > 120) {
      errors.title = 'Lesson title must be between 3 and 120 characters.';
    }
    if (lessonContent.trim().length < 10 || lessonContent.trim().length > 5000) {
      errors.content = 'Lesson content must be between 10 and 5,000 characters.';
    }
    try {
      const parsed = new URL(lessonVideoUrl.trim());
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        errors.videoUrl = 'Video URL must start with http:// or https://.';
      }
    } catch {
      errors.videoUrl = 'Please provide a valid http:// or https:// video URL.';
    }
    setLessonFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSaveLesson = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedCourseId) return;
    setLessonFormError(null);

    if (!validateLessonForm()) {
      return;
    }

    const payload = {
      title: lessonTitle.trim(),
      content: lessonContent.trim(),
      videoUrl: lessonVideoUrl.trim(),
    };

    setIsSavingLesson(true);
    try {
      if (lessonFormMode === 'edit' && editingLessonId) {
        const updated = await updateInstructorLesson(selectedCourseId, editingLessonId, payload);
        setLessons((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      } else {
        const created = await createInstructorLesson(selectedCourseId, payload);
        setLessons((prev) => [...prev, created].sort((a, b) => a.order - b.order));
        setCourses((prev) =>
          prev.map((course) =>
            course.id === selectedCourseId
              ? { ...course, lessonCount: course.lessonCount + 1 }
              : course,
          ),
        );
      }
      setLessonFormMode('closed');
      setEditingLessonId(null);
      setLessonFieldErrors({});
    } catch (err) {
      setLessonFieldErrors(mapDetailsToRecord(err));
      setLessonFormError(err instanceof Error ? err.message : 'Unable to save lesson.');
    } finally {
      setIsSavingLesson(false);
    }
  };

  const handleMoveLesson = async (index: number, direction: -1 | 1) => {
    if (!selectedCourseId) return;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= lessons.length) return;

    const reordered = [...lessons];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);

    setIsReordering(true);
    setLessonsError(null);
    try {
      const saved = await reorderInstructorLessons(
        selectedCourseId,
        reordered.map((item) => item.id),
      );
      setLessons(saved);
    } catch (err) {
      setLessonsError(err instanceof Error ? err.message : 'Unable to reorder lessons.');
    } finally {
      setIsReordering(false);
    }
  };

  const handleDeleteLesson = async (lessonId: string) => {
    if (!selectedCourseId) return;
    setDeletingLessonId(lessonId);
    setLessonsError(null);
    try {
      await deleteInstructorLesson(selectedCourseId, lessonId);
      setLessons((prev) =>
        prev
          .filter((item) => item.id !== lessonId)
          .map((item, idx) => ({ ...item, order: idx + 1 })),
      );
      setCourses((prev) =>
        prev.map((course) =>
          course.id === selectedCourseId
            ? { ...course, lessonCount: Math.max(0, course.lessonCount - 1) }
            : course,
        ),
      );
      setConfirmDeleteLessonId(null);
    } catch (err) {
      setLessonsError(err instanceof Error ? err.message : 'Unable to delete lesson.');
    } finally {
      setDeletingLessonId(null);
    }
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-8 sm:flex-row sm:items-end sm:justify-between dark:border-slate-800">
        <div>
          <p className="text-xs font-semibold tracking-wide text-violet-700 dark:text-violet-400">
            Instructor Studio
          </p>
          <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            My Courses
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            {user?.role === 'ADMIN'
              ? `Signed in as ${user.name} (Admin — full catalog access).`
              : `Create drafts, manage ordered lessons, and publish courses owned by ${user?.name}.`}
          </p>
        </div>

        <button
          type="button"
          onClick={() => (formMode === 'closed' ? openCreateCourseForm() : setFormMode('closed'))}
          className="inline-flex shrink-0 items-center gap-2 self-start whitespace-nowrap rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition-all hover:from-blue-700 hover:to-violet-700 sm:self-auto"
        >
          {formMode !== 'closed' ? (
            <>
              <X className="h-4 w-4" aria-hidden="true" />
              Close Form
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" aria-hidden="true" />
              New Course
            </>
          )}
        </button>
      </div>

      {/* Status Notice */}
      {notice && (
        <div
          role="status"
          className="mt-6 flex items-center justify-between gap-4 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-200"
        >
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss notification"
            className="text-blue-700 hover:text-blue-900 dark:text-blue-300"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Metrics Strip */}
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Published</p>
          <p className="mt-1 font-mono text-3xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            {publishedCount}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Drafts</p>
          <p className="mt-1 font-mono text-3xl font-bold tabular-nums text-amber-700 dark:text-amber-400">
            {draftCount}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total students</p>
          <p className="mt-1 font-mono text-3xl font-bold tabular-nums text-blue-700 dark:text-blue-400">
            {totalStudents}
          </p>
        </div>
      </div>

      {/* Create / Edit Course Panel */}
      {formMode !== 'closed' && (
        <form
          onSubmit={handleSaveCourse}
          className="mt-8 space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
          noValidate
        >
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {formMode === 'edit' ? 'Edit course details' : 'Create a new course (saved as Draft)'}
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              All fields are validated on both client and server. Title requires 5–100 characters.
            </p>
          </div>

          {formError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
            >
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label
                htmlFor="course-title"
                className="block text-sm font-medium text-slate-800 dark:text-slate-200"
              >
                Course title
              </label>
              <input
                id="course-title"
                type="text"
                required
                value={title}
                onChange={(event) => {
                  setTitle(event.target.value);
                  setFieldErrors((prev) => ({ ...prev, title: '' }));
                }}
                placeholder="API Security Essentials"
                aria-invalid={Boolean(fieldErrors.title)}
                className={`mt-1.5 h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-slate-900 focus:outline-none focus:ring-2 dark:bg-slate-800 dark:text-white ${
                  fieldErrors.title
                    ? 'border-red-500 focus:border-red-600 focus:ring-red-500/20'
                    : 'border-slate-300 focus:border-blue-600 focus:ring-blue-600/20 dark:border-slate-700'
                }`}
              />
              {fieldErrors.title && (
                <p className="mt-1.5 text-xs font-medium text-red-700 dark:text-red-400">
                  {fieldErrors.title}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="course-category"
                className="block text-sm font-medium text-slate-800 dark:text-slate-200"
              >
                Category
              </label>
              <select
                id="course-category"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="course-level"
                className="block text-sm font-medium text-slate-800 dark:text-slate-200"
              >
                Difficulty level
              </label>
              <select
                id="course-level"
                value={level}
                onChange={(event) => setLevel(event.target.value as DifficultyLevel)}
                className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="BEGINNER">Beginner</option>
                <option value="INTERMEDIATE">Intermediate</option>
                <option value="ADVANCED">Advanced</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="course-price"
                className="block text-sm font-medium text-slate-800 dark:text-slate-200"
              >
                Price (USD)
              </label>
              <input
                id="course-price"
                type="number"
                min="0"
                step="0.01"
                required
                value={price}
                onChange={(event) => {
                  setPrice(event.target.value);
                  setFieldErrors((prev) => ({ ...prev, price: '' }));
                }}
                aria-invalid={Boolean(fieldErrors.price)}
                className={`mt-1.5 h-11 w-full rounded-xl border bg-white px-3.5 font-mono text-sm tabular-nums text-slate-900 focus:outline-none focus:ring-2 dark:bg-slate-800 dark:text-white ${
                  fieldErrors.price
                    ? 'border-red-500 focus:border-red-600 focus:ring-red-500/20'
                    : 'border-slate-300 focus:border-blue-600 focus:ring-blue-600/20 dark:border-slate-700'
                }`}
              />
              {fieldErrors.price && (
                <p className="mt-1.5 text-xs font-medium text-red-700 dark:text-red-400">
                  {fieldErrors.price}
                </p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="course-description"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              Description
            </label>
            <textarea
              id="course-description"
              rows={3}
              required
              value={description}
              onChange={(event) => {
                setDescription(event.target.value);
                setFieldErrors((prev) => ({ ...prev, description: '' }));
              }}
              placeholder="Summarize what students will learn and build (minimum 20 characters)..."
              aria-invalid={Boolean(fieldErrors.description)}
              className={`mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 dark:bg-slate-800 dark:text-white ${
                fieldErrors.description
                  ? 'border-red-500 focus:border-red-600 focus:ring-red-500/20'
                  : 'border-slate-300 focus:border-blue-600 focus:ring-blue-600/20 dark:border-slate-700'
              }`}
            />
            {fieldErrors.description && (
              <p className="mt-1.5 text-xs font-medium text-red-700 dark:text-red-400">
                {fieldErrors.description}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setFormMode('closed')}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSavingCourse}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {isSavingCourse && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {formMode === 'edit' ? 'Save Changes' : 'Save Draft Course'}
            </button>
          </div>
        </form>
      )}

      {/* Course Grid */}
      <div className="mt-10">
        {isLoading && (
          <div className="flex items-center gap-2.5 text-sm text-slate-600 dark:text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin text-blue-600" aria-hidden="true" />
            Loading your courses...
          </div>
        )}

        {!isLoading && error && <ErrorState message={error} onRetry={() => void loadCourses()} />}

        {!isLoading && !error && courses.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-slate-900/60">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              No courses yet
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400">
              Click New Course above to draft your first track, add lessons, and publish when ready.
            </p>
          </div>
        )}

        {!isLoading && !error && courses.length > 0 && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => {
              const isSelected = selectedCourseId === course.id;
              const isPublished = course.status === 'PUBLISHED';

              return (
                <article
                  key={course.id}
                  className={`flex flex-col overflow-hidden rounded-xl border bg-white transition-colors dark:bg-slate-900 ${
                    isSelected
                      ? 'border-blue-500 ring-1 ring-blue-500/40 dark:border-blue-400'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="aspect-[16/10] w-full overflow-hidden border-b border-slate-100 dark:border-slate-800">
                    <CourseThumbnail
                      slug={course.slug}
                      category={course.category}
                      title={course.title}
                      className="h-full w-full"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${
                          isPublished
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                        }`}
                      >
                        {isPublished ? 'Published' : 'Draft'}
                      </span>
                      <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                        {formatPrice(course.price)}
                      </span>
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                      <span className="text-violet-700 dark:text-violet-400">
                        {course.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatDifficultyLabel(course.level)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatLessonCount(course.lessonCount)}</span>
                    </div>

                    <h2 className="mt-2 text-lg font-semibold leading-snug text-slate-900 dark:text-white">
                      {course.title}
                    </h2>
                    <p className="mt-1.5 line-clamp-2 flex-1 text-sm text-slate-600 dark:text-slate-400">
                      {course.description}
                    </p>

                    <div className="mt-4 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Users className="h-3.5 w-3.5" aria-hidden="true" />
                        {course.enrollmentCount} enrolled
                      </span>
                      {onOpenCourse && (
                        <button
                          type="button"
                          onClick={() => onOpenCourse(course.slug)}
                          className="inline-flex items-center gap-1 font-medium text-blue-700 hover:underline dark:text-blue-400"
                        >
                          Preview page
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </button>
                      )}
                    </div>

                    {/* Action Row */}
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCourseId(isSelected ? null : course.id);
                          setLessonFormMode('closed');
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                          isSelected
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-100 text-slate-800 hover:bg-blue-50 hover:text-blue-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-blue-950/60 dark:hover:text-blue-300'
                        }`}
                      >
                        <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                        Lessons
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={togglingStatusId === course.id}
                          onClick={() => void handleTogglePublish(course)}
                          aria-label={
                            isPublished
                              ? `Unpublish '${course.title}'`
                              : `Publish '${course.title}'`
                          }
                          title={isPublished ? 'Move to Draft' : 'Publish course'}
                          className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          {isPublished ? (
                            <>
                              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                              Unpublish
                            </>
                          ) : (
                            <>
                              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                              Publish
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => openEditCourseForm(course)}
                          aria-label={`Edit '${course.title}'`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>

                        {confirmDeleteCourseId === course.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteCourseId(null)}
                              className="rounded px-1.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={deletingCourseId === course.id}
                              onClick={() => void handleDeleteCourse(course.id)}
                              className="rounded bg-red-600 px-2 py-1 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                            >
                              {deletingCourseId === course.id ? '...' : 'Confirm'}
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteCourseId(course.id)}
                            aria-label={`Delete '${course.title}'`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700 dark:text-slate-400 dark:hover:bg-red-950/60 dark:hover:text-red-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Lesson Manager Panel */}
      {selectedCourse && (
        <div
          id="lesson-manager"
          className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
            <div>
              <p className="text-xs font-semibold tracking-wide text-blue-700 dark:text-blue-400">
                Lesson Manager
              </p>
              <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
                {selectedCourse.title}
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Add, edit, reorder, or remove lessons. Unpublished draft lessons stay hidden from
                students.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={openCreateLessonForm}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add Lesson
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedCourseId(null);
                  setLessonFormMode('closed');
                }}
                aria-label="Close lesson manager"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {lessonFormMode !== 'closed' && (
            <form
              onSubmit={handleSaveLesson}
              className="mt-6 space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-800/40"
              noValidate
            >
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {lessonFormMode === 'edit' ? 'Edit lesson' : 'New lesson'}
              </h3>

              {lessonFormError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
                >
                  {lessonFormError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label
                    htmlFor="lesson-title"
                    className="block text-xs font-medium text-slate-800 dark:text-slate-200"
                  >
                    Lesson title
                  </label>
                  <input
                    id="lesson-title"
                    type="text"
                    required
                    value={lessonTitle}
                    onChange={(event) => {
                      setLessonTitle(event.target.value);
                      setLessonFieldErrors((prev) => ({ ...prev, title: '' }));
                    }}
                    placeholder="Understanding Role-Based Access"
                    className={`mt-1 h-10 w-full rounded-lg border bg-white px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 dark:bg-slate-900 dark:text-white ${
                      lessonFieldErrors.title
                        ? 'border-red-500 focus:ring-red-500/20'
                        : 'border-slate-300 focus:border-blue-600 focus:ring-blue-600/20 dark:border-slate-700'
                    }`}
                  />
                  {lessonFieldErrors.title && (
                    <p className="mt-1 text-xs text-red-700 dark:text-red-400">
                      {lessonFieldErrors.title}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="lesson-video"
                    className="block text-xs font-medium text-slate-800 dark:text-slate-200"
                  >
                    Video URL
                  </label>
                  <input
                    id="lesson-video"
                    type="url"
                    required
                    value={lessonVideoUrl}
                    onChange={(event) => {
                      setLessonVideoUrl(event.target.value);
                      setLessonFieldErrors((prev) => ({ ...prev, videoUrl: '' }));
                    }}
                    placeholder="https://videos.studynest.edu/course/01-intro"
                    className={`mt-1 h-10 w-full rounded-lg border bg-white px-3 font-mono text-xs text-slate-900 focus:outline-none focus:ring-2 dark:bg-slate-900 dark:text-white ${
                      lessonFieldErrors.videoUrl
                        ? 'border-red-500 focus:ring-red-500/20'
                        : 'border-slate-300 focus:border-blue-600 focus:ring-blue-600/20 dark:border-slate-700'
                    }`}
                  />
                  {lessonFieldErrors.videoUrl && (
                    <p className="mt-1 text-xs text-red-700 dark:text-red-400">
                      {lessonFieldErrors.videoUrl}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="lesson-content"
                  className="block text-xs font-medium text-slate-800 dark:text-slate-200"
                >
                  Lesson content
                </label>
                <textarea
                  id="lesson-content"
                  rows={3}
                  required
                  value={lessonContent}
                  onChange={(event) => {
                    setLessonContent(event.target.value);
                    setLessonFieldErrors((prev) => ({ ...prev, content: '' }));
                  }}
                  placeholder="Describe the core concepts, exercises, and takeaways..."
                  className={`mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 dark:bg-slate-900 dark:text-white ${
                    lessonFieldErrors.content
                      ? 'border-red-500 focus:ring-red-500/20'
                      : 'border-slate-300 focus:border-blue-600 focus:ring-blue-600/20 dark:border-slate-700'
                  }`}
                />
                {lessonFieldErrors.content && (
                  <p className="mt-1 text-xs text-red-700 dark:text-red-400">
                    {lessonFieldErrors.content}
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setLessonFormMode('closed')}
                  className="rounded-lg border border-slate-300 px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-white dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingLesson}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {isSavingLesson && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                  {lessonFormMode === 'edit' ? 'Save Lesson' : 'Add Lesson'}
                </button>
              </div>
            </form>
          )}

          <div className="mt-6">
            {lessonsLoading && (
              <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                <Loader2 className="h-4 w-4 animate-spin text-blue-600" aria-hidden="true" />
                Loading lessons...
              </div>
            )}

            {!lessonsLoading && lessonsError && (
              <ErrorState
                message={lessonsError}
                onRetry={() => void loadLessons(selectedCourse.id)}
              />
            )}

            {!lessonsLoading && !lessonsError && lessons.length === 0 && (
              <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                No lessons yet. Click Add Lesson above to build your curriculum sequence.
              </p>
            )}

            {!lessonsLoading && !lessonsError && lessons.length > 0 && (
              <ol className="divide-y divide-slate-200 dark:divide-slate-800">
                {lessons.map((lesson, idx) => (
                  <li
                    key={lesson.id}
                    className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div className="flex gap-3 min-w-0">
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-slate-100 font-mono text-xs font-semibold tabular-nums text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {lesson.order}
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                          {lesson.title}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                          {lesson.content}
                        </p>
                        <p className="mt-1 truncate font-mono text-[11px] text-slate-400 dark:text-slate-500">
                          {lesson.videoUrl}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1 self-end sm:self-start">
                      <button
                        type="button"
                        disabled={idx === 0 || isReordering}
                        onClick={() => void handleMoveLesson(idx, -1)}
                        aria-label={`Move '${lesson.title}' up`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30 dark:text-slate-400 dark:hover:bg-slate-800"
                      >
                        <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === lessons.length - 1 || isReordering}
                        onClick={() => void handleMoveLesson(idx, 1)}
                        aria-label={`Move '${lesson.title}' down`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30 dark:text-slate-400 dark:hover:bg-slate-800"
                      >
                        <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditLessonForm(lesson)}
                        aria-label={`Edit lesson '${lesson.title}'`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      {confirmDeleteLessonId === lesson.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteLessonId(null)}
                            className="rounded px-1.5 py-1 text-xs text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={deletingLessonId === lesson.id}
                            onClick={() => void handleDeleteLesson(lesson.id)}
                            className="rounded bg-red-600 px-2 py-1 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                          >
                            Confirm
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteLessonId(lesson.id)}
                          aria-label={`Delete lesson '${lesson.title}'`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-700 dark:text-slate-400 dark:hover:bg-red-950/60 dark:hover:text-red-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
