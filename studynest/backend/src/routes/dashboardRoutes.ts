import { Router } from 'express';
import {
  createCourseLessonHandler,
  createInstructorCourseHandler,
  createStudentEnrollmentHandler,
  deleteCourseLessonHandler,
  deleteInstructorCourseHandler,
  getCourseLessonsHandler,
  getInstructorCoursesHandler,
  getStudentEnrollmentsHandler,
  publishInstructorCourseHandler,
  reorderCourseLessonsHandler,
  updateCourseLessonHandler,
  updateInstructorCourseHandler,
  updateStudentProgressHandler,
} from '../controllers/dashboardController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';

const dashboardRouter = Router();

// Student-only routes
dashboardRouter.get(
  '/student/enrollments',
  requireAuth,
  requireRole('STUDENT'),
  getStudentEnrollmentsHandler,
);
dashboardRouter.post(
  '/student/enrollments',
  requireAuth,
  requireRole('STUDENT'),
  createStudentEnrollmentHandler,
);
dashboardRouter.patch(
  '/student/enrollments/:courseId',
  requireAuth,
  requireRole('STUDENT'),
  updateStudentProgressHandler,
);

// Instructor / Admin course management routes
dashboardRouter.get(
  '/instructor/courses',
  requireAuth,
  requireRole('INSTRUCTOR', 'ADMIN'),
  getInstructorCoursesHandler,
);
dashboardRouter.post(
  '/instructor/courses',
  requireAuth,
  requireRole('INSTRUCTOR', 'ADMIN'),
  createInstructorCourseHandler,
);
dashboardRouter.patch(
  '/instructor/courses/:id',
  requireAuth,
  requireRole('INSTRUCTOR', 'ADMIN'),
  updateInstructorCourseHandler,
);
dashboardRouter.patch(
  '/instructor/courses/:id/publish',
  requireAuth,
  requireRole('INSTRUCTOR', 'ADMIN'),
  publishInstructorCourseHandler,
);
dashboardRouter.delete(
  '/instructor/courses/:id',
  requireAuth,
  requireRole('INSTRUCTOR', 'ADMIN'),
  deleteInstructorCourseHandler,
);

// Instructor / Admin lesson management routes
dashboardRouter.get(
  '/instructor/courses/:courseId/lessons',
  requireAuth,
  requireRole('INSTRUCTOR', 'ADMIN'),
  getCourseLessonsHandler,
);
dashboardRouter.post(
  '/instructor/courses/:courseId/lessons',
  requireAuth,
  requireRole('INSTRUCTOR', 'ADMIN'),
  createCourseLessonHandler,
);
// Register /reorder BEFORE /:lessonId so Express matches the literal segment first
dashboardRouter.patch(
  '/instructor/courses/:courseId/lessons/reorder',
  requireAuth,
  requireRole('INSTRUCTOR', 'ADMIN'),
  reorderCourseLessonsHandler,
);
dashboardRouter.patch(
  '/instructor/courses/:courseId/lessons/:lessonId',
  requireAuth,
  requireRole('INSTRUCTOR', 'ADMIN'),
  updateCourseLessonHandler,
);
dashboardRouter.delete(
  '/instructor/courses/:courseId/lessons/:lessonId',
  requireAuth,
  requireRole('INSTRUCTOR', 'ADMIN'),
  deleteCourseLessonHandler,
);

export default dashboardRouter;
