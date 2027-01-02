import type { CourseStatus, CourseSummary, DifficultyLevel } from './course';

export type UserRole = 'STUDENT' | 'INSTRUCTOR' | 'ADMIN';
export type SelfRegisterRole = 'STUDENT' | 'INSTRUCTOR';
export type AppView = 'catalog' | 'course' | 'login' | 'register' | 'student' | 'instructor';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface AuthSession {
  user: AuthUser;
  token: string;
  expiresAt: string;
}

export interface StudentEnrollment {
  id: string;
  courseId: string;
  enrolledAt: string;
  progressPercentage: number;
  course: CourseSummary;
}

export interface CreateCoursePayload {
  title: string;
  description: string;
  category: string;
  level: DifficultyLevel;
  price: number;
}

export type UpdateCoursePayload = Partial<CreateCoursePayload>;

export interface UpdateCourseStatusPayload {
  status: CourseStatus;
}

export interface CreateLessonPayload {
  title: string;
  content: string;
  videoUrl: string;
  order?: number;
}

export type UpdateLessonPayload = Partial<Omit<CreateLessonPayload, 'order'>>;
