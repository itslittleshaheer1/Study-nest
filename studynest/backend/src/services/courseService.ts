import { Prisma, type CourseStatus, type DifficultyLevel } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import type { CourseQueryInput } from '../middleware/validateQuery.js';
import {
  canReadCourse,
  canViewLessonContent,
  projectPublicLessons,
  type AccessActor,
  type PublicLessonView,
} from './accessPolicy.js';

export interface PublicInstructorDTO {
  id: string;
  name: string;
  role: 'INSTRUCTOR' | 'ADMIN' | 'STUDENT';
}

export interface CourseSummaryDTO {
  id: string;
  title: string;
  slug: string;
  description: string;
  category: string;
  level: DifficultyLevel;
  status: CourseStatus;
  price: number;
  instructor: PublicInstructorDTO;
  lessonCount: number;
  enrollmentCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface LessonDTO {
  id: string;
  title: string;
  content: string;
  videoUrl: string;
  order: number;
  createdAt: string;
}

export interface CourseDetailDTO extends CourseSummaryDTO {
  isEnrolled: boolean;
  canViewLessonContent: boolean;
  lessons: PublicLessonView[];
}

export interface CategorySummaryDTO {
  name: string;
  courseCount: number;
}

/**
 * Formats a Prisma Decimal price field safely into a two-decimal number.
 */
export function formatCoursePrice(rawPrice: Prisma.Decimal | number | string): number {
  const numeric = typeof rawPrice === 'number' ? rawPrice : Number(rawPrice);
  return Math.round(numeric * 100) / 100;
}

/**
 * Builds a parameterized Prisma where filter from validated query params.
 * Public catalog requests always restrict to PUBLISHED courses.
 */
export function buildCourseWhereClause(
  query: CourseQueryInput,
  actor?: AccessActor,
  includeDrafts = false,
): Prisma.CourseWhereInput {
  const where: Prisma.CourseWhereInput = {};

  if (!includeDrafts || !actor || actor.role === 'STUDENT') {
    where.status = 'PUBLISHED';
  } else if (actor.role === 'INSTRUCTOR') {
    where.OR = [
      { status: 'PUBLISHED' },
      { status: 'DRAFT', instructorId: actor.id },
    ];
  }

  if (query.category) {
    where.category = {
      equals: query.category,
      mode: 'insensitive',
    };
  }

  if (query.level) {
    where.level = query.level;
  }

  if (query.search) {
    const searchClause: Prisma.CourseWhereInput = {
      OR: [
        { title: { contains: query.search, mode: 'insensitive' } },
        { description: { contains: query.search, mode: 'insensitive' } },
        { category: { contains: query.search, mode: 'insensitive' } },
        { instructor: { name: { contains: query.search, mode: 'insensitive' } } },
      ],
    };

    if (where.OR) {
      where.AND = [{ OR: where.OR }, searchClause];
      delete where.OR;
    } else {
      where.OR = searchClause.OR;
    }
  }

  return where;
}

export async function listCourses(
  query: CourseQueryInput,
  actor?: AccessActor,
  includeDrafts = false,
): Promise<CourseSummaryDTO[]> {
  const where = buildCourseWhereClause(query, actor, includeDrafts);

  const courses = await prisma.course.findMany({
    where,
    orderBy: [{ createdAt: 'asc' }, { title: 'asc' }],
    select: {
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
      // Explicitly project public instructor fields so passwordHash/email are never exposed
      instructor: {
        select: {
          id: true,
          name: true,
          role: true,
        },
      },
      _count: {
        select: {
          lessons: true,
          enrollments: true,
        },
      },
    },
  });

  return courses.map((course) => ({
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
  }));
}

export async function getCourseBySlug(
  slug: string,
  actor?: AccessActor,
): Promise<CourseDetailDTO | null> {
  const course = await prisma.course.findUnique({
    where: { slug },
    select: {
      id: true,
      title: true,
      slug: true,
      description: true,
      category: true,
      level: true,
      status: true,
      price: true,
      instructorId: true,
      createdAt: true,
      updatedAt: true,
      instructor: {
        select: {
          id: true,
          name: true,
          role: true,
        },
      },
      lessons: {
        orderBy: { order: 'asc' },
        select: {
          id: true,
          title: true,
          content: true,
          videoUrl: true,
          order: true,
          createdAt: true,
        },
      },
      _count: {
        select: {
          lessons: true,
          enrollments: true,
        },
      },
    },
  });

  if (!course || !canReadCourse(actor, { status: course.status, instructorId: course.instructorId })) {
    return null;
  }

  let isEnrolled = false;
  if (actor && actor.role === 'STUDENT') {
    const enrollment = await prisma.enrollment.findUnique({
      where: {
        studentId_courseId: {
          studentId: actor.id,
          courseId: course.id,
        },
      },
      select: { id: true },
    });
    isEnrolled = Boolean(enrollment);
  }

  const allowFullContent = canViewLessonContent(actor, course.instructorId, isEnrolled);
  const fullLessons = course.lessons.map((lesson) => ({
    id: lesson.id,
    title: lesson.title,
    content: lesson.content,
    videoUrl: lesson.videoUrl,
    order: lesson.order,
    createdAt: lesson.createdAt.toISOString(),
  }));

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
    isEnrolled,
    canViewLessonContent: allowFullContent,
    createdAt: course.createdAt.toISOString(),
    updatedAt: course.updatedAt.toISOString(),
    lessons: projectPublicLessons(fullLessons, allowFullContent),
  };
}

export async function listCategories(): Promise<CategorySummaryDTO[]> {
  const grouped = await prisma.course.groupBy({
    by: ['category'],
    where: {
      status: 'PUBLISHED',
    },
    _count: {
      id: true,
    },
    orderBy: {
      category: 'asc',
    },
  });

  return grouped.map((entry) => ({
    name: entry.category,
    courseCount: entry._count.id,
  }));
}
