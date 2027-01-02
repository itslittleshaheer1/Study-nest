import type {
  AuthSession,
  AuthUser,
  CreateCoursePayload,
  CreateLessonPayload,
  SelfRegisterRole,
  StudentEnrollment,
  UpdateCoursePayload,
  UpdateLessonPayload,
} from '../types/auth';
import type {
  ApiFieldError,
  ApiItemResponse,
  ApiListResponse,
  CategorySummary,
  CourseDetail,
  CourseFilters,
  CourseStatus,
  CourseSummary,
  FullLesson,
} from '../types/course';
import { buildCourseQueryString } from '../utils/formatters';

const DEFAULT_API_BASE = '/api';

// In-memory session token (never stored in localStorage or sessionStorage).
let memoryToken: string | null = null;

export function setApiSessionToken(token: string | null): void {
  memoryToken = token;
}

export function getApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_URL as string | undefined;
  if (configured && configured.trim().length > 0) {
    return configured.trim().replace(/\/+$/, '');
  }
  return DEFAULT_API_BASE;
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string | undefined;
  public readonly details: ApiFieldError[];

  constructor(message: string, status = 0, code?: string, details: ApiFieldError[] = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function requestJson<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
    body?: unknown;
    signal?: AbortSignal;
    includeAuth?: boolean;
  } = {},
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (options.includeAuth !== false && memoryToken) {
    headers.Authorization = `Bearer ${memoryToken}`;
  }

  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    signal: options.signal,
  });

  if (!response.ok) {
    let message = `Request failed with status ${response.status}.`;
    let code: string | undefined;
    let details: ApiFieldError[] = [];
    try {
      const payload = (await response.json()) as {
        error?: { message?: string; code?: string; details?: ApiFieldError[] };
      };
      if (payload?.error?.message) {
        message = payload.error.message;
      }
      code = payload?.error?.code;
      if (Array.isArray(payload?.error?.details)) {
        details = payload.error.details;
      }
    } catch {
      // Keep default HTTP status message if error body is non-JSON
    }
    throw new ApiError(message, response.status, code, details);
  }

  return (await response.json()) as T;
}

// Public catalog endpoints
export async function fetchCourses(
  filters: CourseFilters,
  signal?: AbortSignal,
): Promise<CourseSummary[]> {
  const query = buildCourseQueryString(filters);
  const response = await requestJson<ApiListResponse<CourseSummary>>(`/courses${query}`, {
    signal,
    includeAuth: false,
  });
  return response.data;
}

export async function fetchCourseBySlug(
  slug: string,
  signal?: AbortSignal,
): Promise<CourseDetail> {
  const safeSlug = encodeURIComponent(slug);
  // Send auth token when signed in so enrolled students, owners, and admins see permitted content
  const response = await requestJson<ApiItemResponse<CourseDetail>>(`/courses/${safeSlug}`, {
    signal,
    includeAuth: true,
  });
  return response.data;
}

export async function fetchCategories(signal?: AbortSignal): Promise<CategorySummary[]> {
  const response = await requestJson<ApiListResponse<CategorySummary>>('/categories', {
    signal,
    includeAuth: false,
  });
  return response.data;
}

// Authentication endpoints
export async function registerAccount(input: {
  name: string;
  email: string;
  password: string;
  role: SelfRegisterRole;
}): Promise<AuthSession> {
  const response = await requestJson<ApiItemResponse<AuthSession>>('/auth/register', {
    method: 'POST',
    body: input,
    includeAuth: false,
  });
  return response.data;
}

export async function loginAccount(input: {
  email: string;
  password: string;
}): Promise<AuthSession> {
  const response = await requestJson<ApiItemResponse<AuthSession>>('/auth/login', {
    method: 'POST',
    body: input,
    includeAuth: false,
  });
  return response.data;
}

export async function logoutAccount(): Promise<void> {
  await requestJson<ApiItemResponse<{ loggedOut: boolean }>>('/auth/logout', {
    method: 'POST',
  });
}

export async function fetchCurrentUser(signal?: AbortSignal): Promise<AuthUser> {
  const response = await requestJson<ApiItemResponse<{ user: AuthUser }>>('/auth/me', {
    signal,
  });
  return response.data.user;
}

// Student-protected endpoints
export async function fetchStudentEnrollments(
  signal?: AbortSignal,
): Promise<StudentEnrollment[]> {
  const response = await requestJson<ApiListResponse<StudentEnrollment>>(
    '/student/enrollments',
    { signal },
  );
  return response.data;
}

export async function enrollInCourse(courseId: string): Promise<StudentEnrollment> {
  const response = await requestJson<ApiItemResponse<StudentEnrollment>>('/student/enrollments', {
    method: 'POST',
    body: { courseId },
  });
  return response.data;
}

export async function updateEnrollmentProgress(
  courseId: string,
  progressPercentage: number,
): Promise<{ courseId: string; progressPercentage: number }> {
  const response = await requestJson<
    ApiItemResponse<{ courseId: string; progressPercentage: number }>
  >(`/student/enrollments/${encodeURIComponent(courseId)}`, {
    method: 'PATCH',
    body: { progressPercentage },
  });
  return response.data;
}

// Instructor / Admin course management endpoints
export async function fetchInstructorCourses(signal?: AbortSignal): Promise<CourseSummary[]> {
  const response = await requestJson<ApiListResponse<CourseSummary>>('/instructor/courses', {
    signal,
  });
  return response.data;
}

export async function createInstructorCourse(
  payload: CreateCoursePayload,
): Promise<CourseSummary> {
  const response = await requestJson<ApiItemResponse<CourseSummary>>('/instructor/courses', {
    method: 'POST',
    body: payload,
  });
  return response.data;
}

export async function updateInstructorCourse(
  courseId: string,
  payload: UpdateCoursePayload,
): Promise<CourseSummary> {
  const response = await requestJson<ApiItemResponse<CourseSummary>>(
    `/instructor/courses/${encodeURIComponent(courseId)}`,
    { method: 'PATCH', body: payload },
  );
  return response.data;
}

export async function updateInstructorCourseStatus(
  courseId: string,
  status: CourseStatus,
): Promise<CourseSummary> {
  const response = await requestJson<ApiItemResponse<CourseSummary>>(
    `/instructor/courses/${encodeURIComponent(courseId)}/publish`,
    { method: 'PATCH', body: { status } },
  );
  return response.data;
}

export async function deleteInstructorCourse(courseId: string): Promise<void> {
  await requestJson<ApiItemResponse<{ deleted: boolean }>>(
    `/instructor/courses/${encodeURIComponent(courseId)}`,
    { method: 'DELETE' },
  );
}

// Instructor / Admin lesson management endpoints
export async function fetchInstructorCourseLessons(
  courseId: string,
  signal?: AbortSignal,
): Promise<FullLesson[]> {
  const response = await requestJson<ApiListResponse<FullLesson>>(
    `/instructor/courses/${encodeURIComponent(courseId)}/lessons`,
    { signal },
  );
  return response.data;
}

export async function createInstructorLesson(
  courseId: string,
  payload: CreateLessonPayload,
): Promise<FullLesson> {
  const response = await requestJson<ApiItemResponse<FullLesson>>(
    `/instructor/courses/${encodeURIComponent(courseId)}/lessons`,
    { method: 'POST', body: payload },
  );
  return response.data;
}

export async function updateInstructorLesson(
  courseId: string,
  lessonId: string,
  payload: UpdateLessonPayload,
): Promise<FullLesson> {
  const response = await requestJson<ApiItemResponse<FullLesson>>(
    `/instructor/courses/${encodeURIComponent(courseId)}/lessons/${encodeURIComponent(lessonId)}`,
    { method: 'PATCH', body: payload },
  );
  return response.data;
}

export async function reorderInstructorLessons(
  courseId: string,
  lessonIds: string[],
): Promise<FullLesson[]> {
  const response = await requestJson<ApiListResponse<FullLesson>>(
    `/instructor/courses/${encodeURIComponent(courseId)}/lessons/reorder`,
    { method: 'PATCH', body: { lessonIds } },
  );
  return response.data;
}

export async function deleteInstructorLesson(courseId: string, lessonId: string): Promise<void> {
  await requestJson<ApiItemResponse<{ deleted: boolean }>>(
    `/instructor/courses/${encodeURIComponent(courseId)}/lessons/${encodeURIComponent(lessonId)}`,
    { method: 'DELETE' },
  );
}
