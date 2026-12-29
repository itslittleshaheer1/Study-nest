import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCourseQueryString,
  formatDifficultyLabel,
  formatEnrollmentCount,
  formatLessonCount,
  formatPrice,
  isSafeHttpUrl,
} from './formatters';

test('formatPrice formats positive amounts as USD and zero as Free', () => {
  assert.equal(formatPrice(79), '$79.00');
  assert.equal(formatPrice(119.5), '$119.50');
  assert.equal(formatPrice(0), 'Free');
});

test('formatDifficultyLabel returns human-readable difficulty labels', () => {
  assert.equal(formatDifficultyLabel('BEGINNER'), 'Beginner');
  assert.equal(formatDifficultyLabel('INTERMEDIATE'), 'Intermediate');
  assert.equal(formatDifficultyLabel('ADVANCED'), 'Advanced');
});

test('isSafeHttpUrl allows only http and https protocols', () => {
  assert.equal(isSafeHttpUrl('https://videos.studynest.edu/lesson-1'), true);
  assert.equal(isSafeHttpUrl('http://localhost:3000/video'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeHttpUrl('not-a-url'), false);
});

test('buildCourseQueryString omits default/empty filters', () => {
  assert.equal(buildCourseQueryString({ search: '  ', category: 'All', level: 'ALL' }), '');
  assert.equal(
    buildCourseQueryString({ search: 'React', category: 'Web Development', level: 'BEGINNER' }),
    '?search=React&category=Web+Development&level=BEGINNER',
  );
});

test('count formatters handle singular and plural nouns', () => {
  assert.equal(formatLessonCount(1), '1 lesson');
  assert.equal(formatLessonCount(5), '5 lessons');
  assert.equal(formatEnrollmentCount(1), '1 student');
  assert.equal(formatEnrollmentCount(14), '14 students');
});
