import { Prisma, type CourseStatus, type DifficultyLevel } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { AppError } from '../middleware/errorHandler.js';
import { toCourseSlug } from '../middleware/validateAuth.js';
import { canManageCourse, type AccessRole } from './accessPolicy.js';
import { formatCoursePrice, type CourseSummaryDTO, type LessonDTO } from './courseService.js';

export interface StudentEnrollmentDTO {
  id: string;
  courseId: string;
  enrolledAt: string;
  progressPercentage: number;
  course: CourseSummaryDTO;
}

const COURSE_SUMMARY_SELECT = {
  id: true,
  title: true,
  slug: true,
  description: true,
  category: true,
  level: true,
  status: true,
  price: true,
  createdAt: true,
  updatedAt: true,
  instructor: { select: { id: true, name: true, role: true } },
  _count: { select: { lessons: true, enrollments: true } },
} satisfies Prisma.CourseSelect;

type SelectedCourseSummary = Prisma.CourseGetPayload<{ select: typeof COURSE_SUMMARY_SELECT }>;

function serializeCourseSummary(course: SelectedCourseSummary): CourseSummaryDTO {
  return {
    id: course.id,
    title: course.title,
    slug: course.slug,
    description: course.description,
    category: course.category,
    level: course.level,
    status: course.status,
    price: formatCoursePrice(course.price),
    instructor: course.instructor,
    lessonCount: course._count.lessons,
    enrollmentCount: course._count.enrollments,
    createdAt: course.createdAt.toISOString(),
    updatedAt: course.updatedAt.toISOString(),
  };
}

async function assertCourseOwnership(
  actorId: string,
  actorRole: AccessRole,
  courseId: string,
): Promise<{ id: string; instructorId: string; status: CourseStatus }> {
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    select: { id: true, instructorId: true, status: true },
  });

  if (!course) {
    throw new AppError('Course not found.', 404, 'COURSE_NOT_FOUND');
  }

  if (!canManageCourse({ id: actorId, role: actorRole }, course.instructorId)) {
    throw new AppError('You do not have permission to modify this course.', 403, 'FORBIDDEN');
  }

  return course;
}

export async function listStudentEnrollments(studentId: string): Promise<StudentEnrollmentDTO[]> {
  const enrollments = await prisma.enrollment.findMany({
    where: { studentId },
    orderBy: { enrolledAt: 'desc' },
    select: {
      id: true,
      courseId: true,
      enrolledAt: true,
      progressPercentage: true,
      course: {
        select: COURSE_SUMMARY_SELECT,
      },
    },
  });

  return enrollments.map((item) => ({
    id: item.id,
    courseId: item.courseId,
    enrolledAt: item.enrolledAt.toISOString(),
    progressPercentage: item.progressPercentage,
    course: serializeCourseSummary(item.course),
  }));
}

export async function enrollStudentInCourse(
  studentId: string,
  courseId: string,
): Promise<StudentEnrollmentDTO> {
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    select: { id: true, status: true },
  });

  // Never allow students to discover or enroll in unpublished drafts
  if (!course || course.status !== 'PUBLISHED') {
    throw new AppError('Course not found.', 404, 'COURSE_NOT_FOUND');
  }

  const existing = await prisma.enrollment.findUnique({
    where: { studentId_courseId: { studentId, courseId } },
    select: { id: true },
  });

  if (existing) {
    throw new AppError('You are already enrolled in this course.', 409, 'ALREADY_ENROLLED');
  }

  const created = await prisma.enrollment.create({
    data: {
      studentId,
      courseId,
      progressPercentage: 0,
    },
    select: {
      id: true,
      courseId: true,
      enrolledAt: true,
      progressPercentage: true,
      course: {
        select: COURSE_SUMMARY_SELECT,
      },
    },
  });

  return {
    id: created.id,
    courseId: created.courseId,
    enrolledAt: created.enrolledAt.toISOString(),
    progressPercentage: created.progressPercentage,
    course: serializeCourseSummary(created.course),
  };
}

export async function updateStudentEnrollmentProgress(
  studentId: string,
  courseId: string,
  progressPercentage: number,
): Promise<{ courseId: string; progressPercentage: number }> {
  const existing = await prisma.enrollment.findUnique({
    where: { studentId_courseId: { studentId, courseId } },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError('Enrollment not found for this student.', 404, 'ENROLLMENT_NOT_FOUND');
  }

  return prisma.enrollment.update({
    where: { id: existing.id },
    data: { progressPercentage },
    select: { courseId: true, progressPercentage: true },
  });
}

export async function listInstructorCourses(
  actorId: string,
  actorRole: AccessRole,
): Promise<CourseSummaryDTO[]> {
  const where: Prisma.CourseWhereInput = actorRole === 'ADMIN' ? {} : { instructorId: actorId };

  const courses = await prisma.course.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    select: COURSE_SUMMARY_SELECT,
  });

  return courses.map(serializeCourseSummary);
}

export async function createInstructorCourse(
  instructorId: string,
  input: {
    title: string;
    description: string;
    category: string;
    level: DifficultyLevel;
    price: number;
  },
): Promise<CourseSummaryDTO> {
  const baseSlug = toCourseSlug(input.title);
  const existing = await prisma.course.findUnique({
    where: { slug: baseSlug },
    select: { id: true },
  });
  const slug = existing ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug;

  const created = await prisma.course.create({
    data: {
      title: input.title,
      slug,
      description: input.description,
      category: input.category,
      level: input.level,
      // New courses always start as DRAFT so instructors can add lessons before publishing
      status: 'DRAFT',
      price: new Prisma.Decimal(input.price.toFixed(2)),
      // Server enforces ownership — never trust client-supplied instructorId
      instructorId,
    },
    select: COURSE_SUMMARY_SELECT,
  });

  return serializeCourseSummary(created);
}

export async function updateInstructorCourse(
  actorId: string,
  actorRole: AccessRole,
  courseId: string,
  input: {
    title?: string;
    description?: string;
    category?: string;
    level?: DifficultyLevel;
    price?: number;
  },
): Promise<CourseSummaryDTO> {
  await assertCourseOwnership(actorId, actorRole, courseId);

  const data: Prisma.CourseUpdateInput = {};
  if (input.title !== undefined) data.title = input.title;
  if (input.description !== undefined) data.description = input.description;
  if (input.category !== undefined) data.category = input.category;
  if (input.level !== undefined) data.level = input.level;
  if (input.price !== undefined) data.price = new Prisma.Decimal(input.price.toFixed(2));

  const updated = await prisma.course.update({
    where: { id: courseId },
    data,
    select: COURSE_SUMMARY_SELECT,
  });

  return serializeCourseSummary(updated);
}

export async function setInstructorCourseStatus(
  actorId: string,
  actorRole: AccessRole,
  courseId: string,
  status: CourseStatus,
): Promise<CourseSummaryDTO> {
  await assertCourseOwnership(actorId, actorRole, courseId);

  const updated = await prisma.course.update({
    where: { id: courseId },
    data: { status },
    select: COURSE_SUMMARY_SELECT,
  });

  return serializeCourseSummary(updated);
}

export async function deleteInstructorCourse(
  actorId: string,
  actorRole: AccessRole,
  courseId: string,
): Promise<void> {
  await assertCourseOwnership(actorId, actorRole, courseId);
  await prisma.course.delete({ where: { id: courseId } });
}

// Lesson management inside an owned course

export async function listCourseLessonsForInstructor(
  actorId: string,
  actorRole: AccessRole,
  courseId: string,
): Promise<LessonDTO[]> {
  await assertCourseOwnership(actorId, actorRole, courseId);

  const lessons = await prisma.lesson.findMany({
    where: { courseId },
    orderBy: { order: 'asc' },
    select: {
      id: true,
      title: true,
      content: true,
      videoUrl: true,
      order: true,
      createdAt: true,
    },
  });

  return lessons.map((lesson) => ({
    id: lesson.id,
    title: lesson.title,
    content: lesson.content,
    videoUrl: lesson.videoUrl,
    order: lesson.order,
    createdAt: lesson.createdAt.toISOString(),
  }));
}

export async function createCourseLesson(
  actorId: string,
  actorRole: AccessRole,
  courseId: string,
  input: {
    title: string;
    content: string;
    videoUrl: string;
    order?: number;
  },
): Promise<LessonDTO> {
  await assertCourseOwnership(actorId, actorRole, courseId);

  const OFFSET = 100000;

  const created = await prisma.$transaction(async (tx) => {
    const existingLessons = await tx.lesson.findMany({
      where: { courseId },
      orderBy: { order: 'asc' },
      select: { id: true, order: true },
    });

    const targetOrder =
      input.order !== undefined
        ? Math.min(Math.max(1, input.order), existingLessons.length + 1)
        : existingLessons.length + 1;

    if (targetOrder <= existingLessons.length) {
      const toShift = existingLessons.filter((item) => item.order >= targetOrder);
      // Shift with a positive offset so both UNIQUE(courseId, order) and CHECK(order >= 1) hold
      for (const item of toShift) {
        await tx.lesson.update({
          where: { id: item.id },
          data: { order: item.order + OFFSET },
        });
      }
      for (const item of toShift) {
        await tx.lesson.update({
          where: { id: item.id },
          data: { order: item.order + 1 },
        });
      }
    }

    return tx.lesson.create({
      data: {
        courseId,
        title: input.title,
        content: input.content,
        videoUrl: input.videoUrl,
        order: targetOrder,
      },
      select: {
        id: true,
        title: true,
        content: true,
        videoUrl: true,
        order: true,
        createdAt: true,
      },
    });
  });

  return {
    ...created,
    createdAt: created.createdAt.toISOString(),
  };
}

export async function updateCourseLesson(
  actorId: string,
  actorRole: AccessRole,
  courseId: string,
  lessonId: string,
  input: {
    title?: string;
    content?: string;
    videoUrl?: string;
  },
): Promise<LessonDTO> {
  await assertCourseOwnership(actorId, actorRole, courseId);

  const existing = await prisma.lesson.findFirst({
    where: { id: lessonId, courseId },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError('Lesson not found in this course.', 404, 'LESSON_NOT_FOUND');
  }

  const data: Prisma.LessonUpdateInput = {};
  if (input.title !== undefined) data.title = input.title;
  if (input.content !== undefined) data.content = input.content;
  if (input.videoUrl !== undefined) data.videoUrl = input.videoUrl;

  const updated = await prisma.lesson.update({
    where: { id: existing.id },
    data,
    select: {
      id: true,
      title: true,
      content: true,
      videoUrl: true,
      order: true,
      createdAt: true,
    },
  });

  return {
    ...updated,
    createdAt: updated.createdAt.toISOString(),
  };
}

export async function reorderCourseLessons(
  actorId: string,
  actorRole: AccessRole,
  courseId: string,
  lessonIds: string[],
): Promise<LessonDTO[]> {
  await assertCourseOwnership(actorId, actorRole, courseId);

  const OFFSET = 100000;

  const reordered = await prisma.$transaction(async (tx) => {
    const existing = await tx.lesson.findMany({
      where: { courseId },
      select: { id: true },
    });

    const existingIds = new Set(existing.map((item) => item.id));
    if (existing.length !== lessonIds.length || lessonIds.some((id) => !existingIds.has(id))) {
      throw new AppError(
        'lessonIds must include every lesson belonging to this course exactly once.',
        400,
        'VALIDATION_ERROR',
      );
    }

    // Two-phase positive offset avoids UNIQUE(courseId, order) collisions and satisfies CHECK(order >= 1)
    for (let index = 0; index < lessonIds.length; index += 1) {
      await tx.lesson.update({
        where: { id: lessonIds[index] },
        data: { order: OFFSET + index + 1 },
      });
    }

    for (let index = 0; index < lessonIds.length; index += 1) {
      await tx.lesson.update({
        where: { id: lessonIds[index] },
        data: { order: index + 1 },
      });
    }

    return tx.lesson.findMany({
      where: { courseId },
      orderBy: { order: 'asc' },
      select: {
        id: true,
        title: true,
        content: true,
        videoUrl: true,
        order: true,
        createdAt: true,
      },
    });
  });

  return reordered.map((lesson) => ({
    ...lesson,
    createdAt: lesson.createdAt.toISOString(),
  }));
}

export async function deleteCourseLesson(
  actorId: string,
  actorRole: AccessRole,
  courseId: string,
  lessonId: string,
): Promise<void> {
  await assertCourseOwnership(actorId, actorRole, courseId);

  const existing = await prisma.lesson.findFirst({
    where: { id: lessonId, courseId },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError('Lesson not found in this course.', 404, 'LESSON_NOT_FOUND');
  }

  const OFFSET = 100000;

  await prisma.$transaction(async (tx) => {
    await tx.lesson.delete({ where: { id: existing.id } });

    const remaining = await tx.lesson.findMany({
      where: { courseId },
      orderBy: { order: 'asc' },
      select: { id: true },
    });

    for (let index = 0; index < remaining.length; index += 1) {
      await tx.lesson.update({
        where: { id: remaining[index].id },
        data: { order: OFFSET + index + 1 },
      });
    }

    for (let index = 0; index < remaining.length; index += 1) {
      await tx.lesson.update({
        where: { id: remaining[index].id },
        data: { order: index + 1 },
      });
    }
  });
}
