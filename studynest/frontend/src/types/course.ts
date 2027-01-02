export type DifficultyLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
export type CourseStatus = 'DRAFT' | 'PUBLISHED';

export interface PublicInstructor {
  id: string;
  name: string;
  role: 'INSTRUCTOR' | 'ADMIN' | 'STUDENT';
}

export interface CourseSummary {
  id: string;
  title: string;
  slug: string;
  description: string;
  category: string;
  level: DifficultyLevel;
  status: CourseStatus;
  price: number;
  instructor: PublicInstructor;
  lessonCount: number;
  enrollmentCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Lesson {
  id: string;
  title: string;
  content?: string;
  videoUrl?: string;
  order: number;
  createdAt: string;
  contentLocked?: boolean;
}

export interface FullLesson {
  id: string;
  title: string;
  content: string;
  videoUrl: string;
  order: number;
  createdAt: string;
}

export interface CourseDetail extends CourseSummary {
  isEnrolled: boolean;
  canViewLessonContent: boolean;
  lessons: Lesson[];
}

export interface CategorySummary {
  name: string;
  courseCount: number;
}

export interface CourseFilters {
  search: string;
  category: string;
  level: string;
}

export interface ApiFieldError {
  field: string;
  message: string;
}

export interface ApiListResponse<T> {
  data: T[];
  meta: {
    total: number;
    filters?: {
      search: string | null;
      category: string | null;
      level: string | null;
    };
  };
}

export interface ApiItemResponse<T> {
  data: T;
}
