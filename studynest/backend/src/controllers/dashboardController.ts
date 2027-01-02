import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../middleware/errorHandler.js';
import {
  createCourseSchema,
  createLessonSchema,
  enrollSchema,
  publishCourseSchema,
  reorderLessonsSchema,
  updateCourseSchema,
  updateLessonSchema,
  updateProgressSchema,
} from '../middleware/validateAuth.js';
import {
  createCourseLesson,
  createInstructorCourse,
  deleteCourseLesson,
  deleteInstructorCourse,
  enrollStudentInCourse,
  listCourseLessonsForInstructor,
  listInstructorCourses,
  listStudentEnrollments,
  reorderCourseLessons,
  setInstructorCourseStatus,
  updateCourseLesson,
  updateInstructorCourse,
  updateStudentEnrollmentProgress,
} from '../services/dashboardService.js';

function requireParam(value: unknown, label: string): string {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) {
    throw new AppError(`${label} is required.`, 400, 'VALIDATION_ERROR');
  }
  return trimmed;
}

export async function getStudentEnrollmentsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
    }
    const enrollments = await listStudentEnrollments(req.user.id);
    res.status(200).json({ data: enrollments, meta: { total: enrollments.length } });
  } catch (error) {
    next(error);
  }
}

export async function createStudentEnrollmentHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
    }
    const { courseId } = enrollSchema.parse(req.body);
    const enrollment = await enrollStudentInCourse(req.user.id, courseId);
    res.status(201).json({ data: enrollment });
  } catch (error) {
    next(error);
  }
}

export async function updateStudentProgressHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
    }
    const courseId = requireParam(req.params.courseId, 'Course ID');
    const { progressPercentage } = updateProgressSchema.parse(req.body);
    const updated = await updateStudentEnrollmentProgress(req.user.id, courseId, progressPercentage);
    res.status(200).json({ data: updated });
  } catch (error) {
    next(error);
  }
}

export async function getInstructorCoursesHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
    }
    const courses = await listInstructorCourses(req.user.id, req.user.role);
    res.status(200).json({ data: courses, meta: { total: courses.length } });
  } catch (error) {
    next(error);
  }
}

export async function createInstructorCourseHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
    }
    const input = createCourseSchema.parse(req.body);
    const course = await createInstructorCourse(req.user.id, input);
    res.status(201).json({ data: course });
  } catch (error) {
    next(error);
  }
}

export async function updateInstructorCourseHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
    }
    const courseId = requireParam(req.params.id, 'Course ID');
    const input = updateCourseSchema.parse(req.body);
    const course = await updateInstructorCourse(req.user.id, req.user.role, courseId, input);
    res.status(200).json({ data: course });
  } catch (error) {
    next(error);
  }
}

export async function publishInstructorCourseHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
    }
    const courseId = requireParam(req.params.id, 'Course ID');
    const { status } = publishCourseSchema.parse(req.body);
    const course = await setInstructorCourseStatus(req.user.id, req.user.role, courseId, status);
    res.status(200).json({ data: course });
  } catch (error) {
    next(error);
  }
}

export async function deleteInstructorCourseHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
    }
    const courseId = requireParam(req.params.id, 'Course ID');
    await deleteInstructorCourse(req.user.id, req.user.role, courseId);
    res.status(200).json({ data: { deleted: true } });
  } catch (error) {
    next(error);
  }
}

// Lesson CRUD & reorder handlers

export async function getCourseLessonsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
    }
    const courseId = requireParam(req.params.courseId, 'Course ID');
    const lessons = await listCourseLessonsForInstructor(req.user.id, req.user.role, courseId);
    res.status(200).json({ data: lessons, meta: { total: lessons.length } });
  } catch (error) {
    next(error);
  }
}

export async function createCourseLessonHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
    }
    const courseId = requireParam(req.params.courseId, 'Course ID');
    const input = createLessonSchema.parse(req.body);
    const lesson = await createCourseLesson(req.user.id, req.user.role, courseId, input);
    res.status(201).json({ data: lesson });
  } catch (error) {
    next(error);
  }
}

export async function updateCourseLessonHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
    }
    const courseId = requireParam(req.params.courseId, 'Course ID');
    const lessonId = requireParam(req.params.lessonId, 'Lesson ID');
    const input = updateLessonSchema.parse(req.body);
    const lesson = await updateCourseLesson(req.user.id, req.user.role, courseId, lessonId, input);
    res.status(200).json({ data: lesson });
  } catch (error) {
    next(error);
  }
}

export async function reorderCourseLessonsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
    }
    const courseId = requireParam(req.params.courseId, 'Course ID');
    const { lessonIds } = reorderLessonsSchema.parse(req.body);
    const lessons = await reorderCourseLessons(req.user.id, req.user.role, courseId, lessonIds);
    res.status(200).json({ data: lessons, meta: { total: lessons.length } });
  } catch (error) {
    next(error);
  }
}

export async function deleteCourseLessonHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
    }
    const courseId = requireParam(req.params.courseId, 'Course ID');
    const lessonId = requireParam(req.params.lessonId, 'Lesson ID');
    await deleteCourseLesson(req.user.id, req.user.role, courseId, lessonId);
    res.status(200).json({ data: { deleted: true } });
  } catch (error) {
    next(error);
  }
}
