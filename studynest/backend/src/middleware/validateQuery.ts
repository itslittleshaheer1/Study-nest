import { z } from 'zod';

export const DIFFICULTY_LEVELS = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'] as const;

export const courseQuerySchema = z.object({
  search: z
    .string()
    .trim()
    .max(120, 'Search query cannot exceed 120 characters.')
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  category: z
    .string()
    .trim()
    .max(80, 'Category cannot exceed 80 characters.')
    .optional()
    .transform((val) => (val && val.length > 0 && val.toLowerCase() !== 'all' ? val : undefined)),
  level: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val ? val.toUpperCase() : undefined))
    .refine(
      (val) => val === undefined || val === 'ALL' || DIFFICULTY_LEVELS.includes(val as (typeof DIFFICULTY_LEVELS)[number]),
      { message: 'Level must be one of BEGINNER, INTERMEDIATE, or ADVANCED.' },
    )
    .transform((val) =>
      val && val !== 'ALL' ? (val as (typeof DIFFICULTY_LEVELS)[number]) : undefined,
    ),
});

export const courseSlugSchema = z
  .string()
  .trim()
  .min(2, 'Course slug is too short.')
  .max(120, 'Course slug is too long.')
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Course slug must contain only lowercase letters, numbers, and hyphens.');

export function validateProgressPercentage(value: number): number {
  if (!Number.isInteger(value) || value < 0 || value > 100) {
    throw new RangeError('Progress percentage must be an integer between 0 and 100.');
  }
  return value;
}

export type CourseQueryInput = z.infer<typeof courseQuerySchema>;
