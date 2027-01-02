export type AccessRole = 'STUDENT' | 'INSTRUCTOR' | 'ADMIN';
export type CourseStatusValue = 'DRAFT' | 'PUBLISHED';

export interface AccessActor {
  id: string;
  role: AccessRole;
}

export interface FullLessonRecord {
  id: string;
  title: string;
  content: string;
  videoUrl: string;
  order: number;
  createdAt: string;
}

export interface PublicLessonView {
  id: string;
  title: string;
  order: number;
  createdAt: string;
  contentLocked: boolean;
  content?: string;
  videoUrl?: string;
}

/**
 * Admins can manage all courses; instructors can manage only courses they own.
 * Students are never permitted to mutate courses or lessons.
 */
export function canManageCourse(actor: AccessActor | undefined, instructorId: string): boolean {
  if (!actor) {
    return false;
  }
  if (actor.role === 'ADMIN') {
    return true;
  }
  return actor.role === 'INSTRUCTOR' && actor.id === instructorId;
}

/**
 * Draft courses are invisible to guests, students, and other instructors.
 * Only the owning instructor or an admin may read a draft course.
 */
export function canReadCourse(
  actor: AccessActor | undefined,
  course: { status: CourseStatusValue; instructorId: string },
): boolean {
  if (course.status === 'PUBLISHED') {
    return true;
  }
  return canManageCourse(actor, course.instructorId);
}

/**
 * Full lesson content and video URLs are returned only to the course owner,
 * admins, or students who hold an active enrollment in the course.
 */
export function canViewLessonContent(
  actor: AccessActor | undefined,
  courseInstructorId: string,
  isEnrolled: boolean,
): boolean {
  if (canManageCourse(actor, courseInstructorId)) {
    return true;
  }
  return Boolean(actor && actor.role === 'STUDENT' && isEnrolled);
}

/**
 * Redacts lesson content and videoUrl for non-enrolled guests, students,
 * and non-owning instructors so protected curriculum cannot be scraped.
 */
export function projectPublicLessons(
  lessons: FullLessonRecord[],
  allowFullContent: boolean,
): PublicLessonView[] {
  return lessons.map((lesson) =>
    allowFullContent
      ? {
          id: lesson.id,
          title: lesson.title,
          content: lesson.content,
          videoUrl: lesson.videoUrl,
          order: lesson.order,
          createdAt: lesson.createdAt,
          contentLocked: false,
        }
      : {
          id: lesson.id,
          title: lesson.title,
          order: lesson.order,
          createdAt: lesson.createdAt,
          contentLocked: true,
        },
  );
}
