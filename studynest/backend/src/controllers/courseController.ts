import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../middleware/errorHandler.js';
import { courseQuerySchema, courseSlugSchema } from '../middleware/validateQuery.js';
import { getCourseBySlug, listCategories, listCourses } from '../services/courseService.js';

export async function getCoursesHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const query = courseQuerySchema.parse(req.query);
    const includeDrafts = req.query.includeDrafts === 'true';
    const actor = req.user ? { id: req.user.id, role: req.user.role } : undefined;
    const courses = await listCourses(query, actor, includeDrafts);

    res.status(200).json({
      data: courses,
      meta: {
        total: courses.length,
        filters: {
          search: query.search ?? null,
          category: query.category ?? null,
          level: query.level ?? null,
        },
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function getCourseBySlugHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const slug = courseSlugSchema.parse(req.params.slug);
    const actor = req.user ? { id: req.user.id, role: req.user.role } : undefined;
    const course = await getCourseBySlug(slug, actor);

    if (!course) {
      throw new AppError('Course not found.', 404, 'COURSE_NOT_FOUND');
    }

    res.status(200).json({ data: course });
  } catch (error) {
    next(error);
  }
}

export async function getCategoriesHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const categories = await listCategories();

    res.status(200).json({
      data: categories,
      meta: {
        total: categories.length,
      },
    });
  } catch (error) {
    next(error);
  }
}
