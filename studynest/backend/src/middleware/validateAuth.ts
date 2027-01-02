import { z } from 'zod';
import { DIFFICULTY_LEVELS } from './validateQuery.js';

export const SELF_REGISTER_ROLES = ['STUDENT', 'INSTRUCTOR'] as const;

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters.')
    .max(80, 'Full name cannot exceed 80 characters.'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Please provide a valid email address.')
    .max(160, 'Email address cannot exceed 160 characters.'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(128, 'Password cannot exceed 128 characters.')
    .regex(/[A-Za-z]/, 'Password must include at least one letter.')
    .regex(/[0-9]/, 'Password must include at least one number.'),
  role: z.enum(SELF_REGISTER_ROLES, {
    errorMap: () => ({ message: 'Account type must be STUDENT or INSTRUCTOR.' }),
  }),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Please provide a valid email address.')
    .max(160, 'Email address cannot exceed 160 characters.'),
  password: z.string().min(1, 'Password is required.').max(128, 'Password is too long.'),
});

export const enrollSchema = z.object({
  courseId: z.string().trim().min(1, 'Course ID is required.').max(80),
});

export const updateProgressSchema = z.object({
  progressPercentage: z
    .number()
    .int('Progress percentage must be a whole number.')
    .min(0, 'Progress percentage cannot be below 0.')
    .max(100, 'Progress percentage cannot exceed 100.'),
});

export const COURSE_STATUSES = ['DRAFT', 'PUBLISHED'] as const;

export const createCourseSchema = z.object({
  title: z
    .string()
    .trim()
    .min(5, 'Course title must be at least 5 characters.')
    .max(100, 'Course title cannot exceed 100 characters.'),
  description: z
    .string()
    .trim()
    .min(20, 'Description must be at least 20 characters.')
    .max(1200, 'Description cannot exceed 1200 characters.'),
  category: z
    .string()
    .trim()
    .min(2, 'Category is required.')
    .max(60, 'Category cannot exceed 60 characters.'),
  level: z.enum(DIFFICULTY_LEVELS, {
    errorMap: () => ({ message: 'Level must be BEGINNER, INTERMEDIATE, or ADVANCED.' }),
  }),
  price: z.coerce
    .number()
    .finite('Price must be a valid number.')
    .min(0, 'Price cannot be negative.')
    .max(9999.99, 'Price cannot exceed $9,999.99.'),
});

export const updateCourseSchema = createCourseSchema
  .partial()
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'Provide at least one course field to update.',
  });

export const publishCourseSchema = z.object({
  status: z.enum(COURSE_STATUSES, {
    errorMap: () => ({ message: 'Status must be DRAFT or PUBLISHED.' }),
  }),
});

const safeVideoUrlSchema = z
  .string()
  .trim()
  .url('Video URL must be a valid http or https link.')
  .max(500, 'Video URL cannot exceed 500 characters.')
  .refine(
    (value) => {
      try {
        const parsed = new URL(value);
        return parsed.protocol === 'https:' || parsed.protocol === 'http:';
      } catch {
        return false;
      }
    },
    { message: 'Video URL must start with http:// or https://.' },
  );

export const createLessonSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Lesson title must be at least 3 characters.')
    .max(120, 'Lesson title cannot exceed 120 characters.'),
  content: z
    .string()
    .trim()
    .min(10, 'Lesson content must be at least 10 characters.')
    .max(5000, 'Lesson content cannot exceed 5,000 characters.'),
  videoUrl: safeVideoUrlSchema,
  order: z.coerce
    .number()
    .int('Lesson order must be a whole number.')
    .min(1, 'Lesson order must be at least 1.')
    .max(500, 'Lesson order cannot exceed 500.')
    .optional(),
});

export const updateLessonSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, 'Lesson title must be at least 3 characters.')
      .max(120, 'Lesson title cannot exceed 120 characters.')
      .optional(),
    content: z
      .string()
      .trim()
      .min(10, 'Lesson content must be at least 10 characters.')
      .max(5000, 'Lesson content cannot exceed 5,000 characters.')
      .optional(),
    videoUrl: safeVideoUrlSchema.optional(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'Provide at least one lesson field to update.',
  });

export const reorderLessonsSchema = z.object({
  lessonIds: z
    .array(z.string().trim().min(1, 'Lesson ID cannot be empty.').max(80))
    .min(1, 'Provide at least one lesson ID to reorder.')
    .max(500)
    .refine((ids) => new Set(ids).size === ids.length, {
      message: 'Lesson IDs list cannot contain duplicates.',
    }),
});

export function toCourseSlug(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return base || 'course';
}
