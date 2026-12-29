import type {
  ApiItemResponse,
  ApiListResponse,
  CategorySummary,
  CourseDetail,
  CourseFilters,
  CourseSummary,
} from '../types/course';
import { buildCourseQueryString } from '../utils/formatters';

const DEFAULT_API_BASE = '/api';

export function getApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_URL as string | undefined;
  if (configured && configured.trim().length > 0) {
    return configured.trim().replace(/\/+$/, '');
  }
  return DEFAULT_API_BASE;
}

export class ApiError extends Error {
  public readonly status: number;

  constructor(message: string, status = 0) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function fetchJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });

  if (!response.ok) {
    let message = `Request failed with status ${response.status}.`;
    try {
      const payload = (await response.json()) as { error?: { message?: string } };
      if (payload?.error?.message) {
        message = payload.error.message;
      }
    } catch {
      // Keep default HTTP status message if error body is non-JSON
    }
    throw new ApiError(message, response.status);
  }

  return (await response.json()) as T;
}

export async function fetchCourses(
  filters: CourseFilters,
  signal?: AbortSignal,
): Promise<CourseSummary[]> {
  const query = buildCourseQueryString(filters);
  const response = await fetchJson<ApiListResponse<CourseSummary>>(`/courses${query}`, signal);
  return response.data;
}

export async function fetchCourseBySlug(
  slug: string,
  signal?: AbortSignal,
): Promise<CourseDetail> {
  const safeSlug = encodeURIComponent(slug);
  const response = await fetchJson<ApiItemResponse<CourseDetail>>(`/courses/${safeSlug}`, signal);
  return response.data;
}

export async function fetchCategories(signal?: AbortSignal): Promise<CategorySummary[]> {
  const response = await fetchJson<ApiListResponse<CategorySummary>>('/categories', signal);
  return response.data;
}
