import { Router } from 'express';
import {
  getCategoriesHandler,
  getCourseBySlugHandler,
  getCoursesHandler,
} from '../controllers/courseController.js';

const courseRouter = Router();

courseRouter.get('/courses', getCoursesHandler);
courseRouter.get('/courses/:slug', getCourseBySlugHandler);
courseRouter.get('/categories', getCategoriesHandler);

export default courseRouter;
