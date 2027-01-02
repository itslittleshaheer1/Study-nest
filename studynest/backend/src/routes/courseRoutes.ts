import { Router } from 'express';
import {
  getCategoriesHandler,
  getCourseBySlugHandler,
  getCoursesHandler,
} from '../controllers/courseController.js';
import { optionalAuth } from '../middleware/authMiddleware.js';

const courseRouter = Router();

courseRouter.get('/courses', optionalAuth, getCoursesHandler);
courseRouter.get('/courses/:slug', optionalAuth, getCourseBySlugHandler);
courseRouter.get('/categories', getCategoriesHandler);

export default courseRouter;
