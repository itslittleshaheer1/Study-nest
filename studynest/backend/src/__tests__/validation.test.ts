import test from 'node:test';
import assert from 'node:assert/strict';
import {
  courseQuerySchema,
  courseSlugSchema,
  validateProgressPercentage,
} from '../middleware/validateQuery.js';

test('courseQuerySchema normalizes valid search, category, and level', () => {
  const result = courseQuerySchema.parse({
    search: '  React  ',
    category: 'Web Development',
    level: 'intermediate',
  });

  assert.deepEqual(result, {
    search: 'React',
    category: 'Web Development',
    level: 'INTERMEDIATE',
  });
});

test('courseQuerySchema treats "all" category and level as unfiltered', () => {
  const result = courseQuerySchema.parse({
    search: '   ',
    category: 'all',
    level: 'ALL',
  });

  assert.deepEqual(result, {
    search: undefined,
    category: undefined,
    level: undefined,
  });
});

test('courseQuerySchema rejects invalid difficulty levels', () => {
  const parsed = courseQuerySchema.safeParse({ level: 'EXPERT' });
  assert.equal(parsed.success, false);
});

test('courseSlugSchema accepts kebab-case slugs and rejects traversal/uppercase', () => {
  assert.equal(
    courseSlugSchema.parse('modern-full-stack-web-engineering'),
    'modern-full-stack-web-engineering',
  );
  assert.equal(courseSlugSchema.safeParse('../etc/passwd').success, false);
  assert.equal(courseSlugSchema.safeParse('Invalid_Slug').success, false);
});

test('validateProgressPercentage enforces integer bounds between 0 and 100', () => {
  assert.equal(validateProgressPercentage(0), 0);
  assert.equal(validateProgressPercentage(65), 65);
  assert.equal(validateProgressPercentage(100), 100);
  assert.throws(() => validateProgressPercentage(-1), RangeError);
  assert.throws(() => validateProgressPercentage(101), RangeError);
  assert.throws(() => validateProgressPercentage(45.5), RangeError);
});
