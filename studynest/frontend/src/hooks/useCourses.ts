import { useCallback, useEffect, useState } from 'react';
import { fetchCategories, fetchCourses } from '../services/api';
import type { CategorySummary, CourseFilters, CourseSummary } from '../types/course';

interface UseCatalogResult {
  courses: CourseSummary[];
  allCourses: CourseSummary[];
  categories: CategorySummary[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useCourses(filters: CourseFilters): UseCatalogResult {
  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [allCourses, setAllCourses] = useState<CourseSummary[]>([]);
  const [categories, setCategories] = useState<CategorySummary[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState<number>(0);

  const refetch = useCallback(() => {
    setReloadTick((tick) => tick + 1);
  }, []);

  // Load unfiltered catalog summary and categories for featured showcase & metrics
  useEffect(() => {
    const controller = new AbortController();

    async function loadSummary() {
      try {
        const [catalogData, categoryData] = await Promise.all([
          fetchCourses({ search: '', category: 'All', level: 'ALL' }, controller.signal),
          fetchCategories(controller.signal),
        ]);
        setAllCourses(catalogData);
        setCategories(categoryData);
      } catch (err) {
        if (controller.signal.aborted) {
          return;
        }
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to load categories from the StudyNest API.';
        setError(message);
      }
    }

    void loadSummary();
    return () => controller.abort();
  }, [reloadTick]);

  const { search, category, level } = filters;

  // Load filtered courses whenever search, category, or difficulty level changes
  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    setError(null);

    async function loadFilteredCourses() {
      try {
        const data = await fetchCourses({ search, category, level }, controller.signal);
        setCourses(data);
      } catch (err) {
        if (controller.signal.aborted) {
          return;
        }
        const message =
          err instanceof Error ? err.message : 'Unable to reach the StudyNest course API.';
        setError(message);
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadFilteredCourses();
    return () => controller.abort();
  }, [search, category, level, reloadTick]);

  return { courses, allCourses, categories, isLoading, error, refetch };
}
