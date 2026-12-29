import type { DifficultyLevel } from '../types/course';

export function formatPrice(price: number): string {
  if (!Number.isFinite(price) || price <= 0) {
    return 'Free';
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(price);
}

export function formatDifficultyLabel(level: DifficultyLevel): string {
  switch (level) {
    case 'BEGINNER':
      return 'Beginner';
    case 'INTERMEDIATE':
      return 'Intermediate';
    case 'ADVANCED':
      return 'Advanced';
  }
}

export function isSafeHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function formatLessonCount(count: number): string {
  return `${count} ${count === 1 ? 'lesson' : 'lessons'}`;
}

export function formatEnrollmentCount(count: number): string {
  return `${count} ${count === 1 ? 'student' : 'students'}`;
}

export function buildCourseQueryString(params: {
  search?: string;
  category?: string;
  level?: string;
}): string {
  const searchParams = new URLSearchParams();

  if (params.search && params.search.trim().length > 0) {
    searchParams.set('search', params.search.trim());
  }
  if (params.category && params.category !== 'All') {
    searchParams.set('category', params.category);
  }
  if (params.level && params.level !== 'ALL') {
    searchParams.set('level', params.level);
  }

  const query = searchParams.toString();
  return query ? `?${query}` : '';
}
