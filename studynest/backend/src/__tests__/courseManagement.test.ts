import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createCourseSchema,
  createLessonSchema,
  publishCourseSchema,
  reorderLessonsSchema,
  updateCourseSchema,
  updateLessonSchema,
} from '../middleware/validateAuth.js';
import {
  canManageCourse,
  canReadCourse,
  canViewLessonContent,
  projectPublicLessons,
} from '../services/accessPolicy.js';

describe('Day 3 validation schemas', () => {
  it('enforces course title length between 5 and 100 characters', () => {
    const tooShort = createCourseSchema.safeParse({
      title: 'Abcd',
      description: 'A detailed description covering practical engineering skills.',
      category: 'Web Development',
      level: 'BEGINNER',
      price: 49,
    });
    assert.equal(tooShort.success, false);

    const tooLong = createCourseSchema.safeParse({
      title: 'A'.repeat(101),
      description: 'A detailed description covering practical engineering skills.',
      category: 'Web Development',
      level: 'BEGINNER',
      price: 49,
    });
    assert.equal(tooLong.success, false);

    const valid = createCourseSchema.safeParse({
      title: 'GraphQL API Design Patterns',
      description: 'A detailed description covering practical engineering skills.',
      category: 'Web Development',
      level: 'INTERMEDIATE',
      price: 0,
    });
    assert.equal(valid.success, true);
  });

  it('rejects negative prices and empty update payloads', () => {
    const negative = updateCourseSchema.safeParse({ price: -5 });
    assert.equal(negative.success, false);

    const empty = updateCourseSchema.safeParse({});
    assert.equal(empty.success, false);

    const partial = updateCourseSchema.safeParse({ title: 'Updated Course Title' });
    assert.equal(partial.success, true);
  });

  it('validates course publish status enum strictly', () => {
    assert.equal(publishCourseSchema.safeParse({ status: 'DRAFT' }).success, true);
    assert.equal(publishCourseSchema.safeParse({ status: 'PUBLISHED' }).success, true);
    assert.equal(publishCourseSchema.safeParse({ status: 'ARCHIVED' }).success, false);
  });

  it('validates lesson fields and blocks non-http(s) video URLs', () => {
    const unsafe = createLessonSchema.safeParse({
      title: 'Intro Lesson',
      content: 'Welcome to this structured engineering lesson.',
      videoUrl: 'javascript:alert(1)',
    });
    assert.equal(unsafe.success, false);

    const valid = createLessonSchema.safeParse({
      title: 'Intro Lesson',
      content: 'Welcome to this structured engineering lesson.',
      videoUrl: 'https://videos.studynest.edu/demo/01-intro',
      order: 2,
    });
    assert.equal(valid.success, true);

    assert.equal(updateLessonSchema.safeParse({}).success, false);
  });

  it('rejects duplicate or empty lessonIds when reordering', () => {
    assert.equal(reorderLessonsSchema.safeParse({ lessonIds: [] }).success, false);
    assert.equal(
      reorderLessonsSchema.safeParse({ lessonIds: ['l1', 'l2', 'l1'] }).success,
      false,
    );
    assert.equal(
      reorderLessonsSchema.safeParse({ lessonIds: ['l2', 'l1', 'l3'] }).success,
      true,
    );
  });
});

describe('Day 3 ownership, draft visibility & lesson gating policy', () => {
  const instructorA = { id: 'inst-a', role: 'INSTRUCTOR' as const };
  const instructorB = { id: 'inst-b', role: 'INSTRUCTOR' as const };
  const student = { id: 'stu-1', role: 'STUDENT' as const };
  const admin = { id: 'adm-1', role: 'ADMIN' as const };

  it('enforces course management ownership across two instructors, student, and admin', () => {
    assert.equal(canManageCourse(instructorA, 'inst-a'), true);
    assert.equal(canManageCourse(instructorB, 'inst-a'), false);
    assert.equal(canManageCourse(student, 'inst-a'), false);
    assert.equal(canManageCourse(admin, 'inst-a'), true);
    assert.equal(canManageCourse(undefined, 'inst-a'), false);
  });

  it('hides draft courses from guests, students, and other instructors', () => {
    const draftCourse = { status: 'DRAFT' as const, instructorId: 'inst-a' };
    const publishedCourse = { status: 'PUBLISHED' as const, instructorId: 'inst-a' };

    assert.equal(canReadCourse(undefined, draftCourse), false);
    assert.equal(canReadCourse(student, draftCourse), false);
    assert.equal(canReadCourse(instructorB, draftCourse), false);
    assert.equal(canReadCourse(instructorA, draftCourse), true);
    assert.equal(canReadCourse(admin, draftCourse), true);

    assert.equal(canReadCourse(undefined, publishedCourse), true);
    assert.equal(canReadCourse(student, publishedCourse), true);
  });

  it('redacts lesson content and videoUrl for non-enrolled visitors', () => {
    const sampleLessons = [
      {
        id: 'l-1',
        title: 'Threat Modeling',
        content: 'Protected lesson body.',
        videoUrl: 'https://videos.studynest.edu/sec/01',
        order: 1,
        createdAt: '2026-01-15T09:00:00.000Z',
      },
    ];

    assert.equal(canViewLessonContent(undefined, 'inst-a', false), false);
    assert.equal(canViewLessonContent(student, 'inst-a', false), false);
    assert.equal(canViewLessonContent(instructorB, 'inst-a', false), false);
    assert.equal(canViewLessonContent(student, 'inst-a', true), true);
    assert.equal(canViewLessonContent(instructorA, 'inst-a', false), true);
    assert.equal(canViewLessonContent(admin, 'inst-a', false), true);

    const locked = projectPublicLessons(sampleLessons, false);
    assert.equal(locked[0].contentLocked, true);
    assert.equal('content' in locked[0], false);
    assert.equal('videoUrl' in locked[0], false);
    assert.equal(locked[0].title, 'Threat Modeling');

    const unlocked = projectPublicLessons(sampleLessons, true);
    assert.equal(unlocked[0].contentLocked, false);
    assert.equal(unlocked[0].content, 'Protected lesson body.');
    assert.equal(unlocked[0].videoUrl, 'https://videos.studynest.edu/sec/01');
  });
});
