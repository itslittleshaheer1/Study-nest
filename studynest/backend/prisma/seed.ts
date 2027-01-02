import 'dotenv/config';
import { PrismaClient, Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import {
  SEED_COURSES,
  SEED_ENROLLMENTS,
  SEED_INSTRUCTORS,
  SEED_STUDENTS,
} from './seed-data.js';

const prisma = new PrismaClient();
const BCRYPT_SALT_ROUNDS = 10;

async function main(): Promise<void> {
  // Never store plaintext passwords; hash the configurable seed password with bcrypt.
  const seedPassword = process.env.SEED_DEFAULT_PASSWORD || 'StudyNestDemo#2026';
  const passwordHash = await bcrypt.hash(seedPassword, BCRYPT_SALT_ROUNDS);

  const userIdByEmail = new Map<string, string>();

  // 1. Upsert instructors and students (idempotent across repeated runs)
  const allUsers = [...SEED_INSTRUCTORS, ...SEED_STUDENTS];
  for (const user of allUsers) {
    const record = await prisma.user.upsert({
      where: { email: user.email },
      update: {
        name: user.name,
        role: user.role,
      },
      create: {
        name: user.name,
        email: user.email,
        passwordHash,
        role: user.role,
      },
      select: { id: true, email: true },
    });
    userIdByEmail.set(record.email, record.id);
  }

  // 2. Upsert courses and their ordered lessons
  const courseIdBySlug = new Map<string, string>();
  for (const course of SEED_COURSES) {
    const instructorId = userIdByEmail.get(course.instructorEmail);
    if (!instructorId) {
      throw new Error(`Missing instructor for email: ${course.instructorEmail}`);
    }

    const courseRecord = await prisma.course.upsert({
      where: { slug: course.slug },
      update: {
        title: course.title,
        description: course.description,
        category: course.category,
        level: course.level,
        status: course.status,
        price: new Prisma.Decimal(course.price.toFixed(2)),
        instructorId,
      },
      create: {
        title: course.title,
        slug: course.slug,
        description: course.description,
        category: course.category,
        level: course.level,
        status: course.status,
        price: new Prisma.Decimal(course.price.toFixed(2)),
        instructorId,
      },
      select: { id: true, slug: true },
    });

    courseIdBySlug.set(courseRecord.slug, courseRecord.id);

    for (const lesson of course.lessons) {
      await prisma.lesson.upsert({
        where: {
          courseId_order: {
            courseId: courseRecord.id,
            order: lesson.order,
          },
        },
        update: {
          title: lesson.title,
          content: lesson.content,
          videoUrl: lesson.videoUrl,
        },
        create: {
          title: lesson.title,
          content: lesson.content,
          videoUrl: lesson.videoUrl,
          order: lesson.order,
          courseId: courseRecord.id,
        },
      });
    }
  }

  // 3. Upsert realistic enrollments with progress bounds validation (0..100)
  for (const enrollment of SEED_ENROLLMENTS) {
    if (enrollment.progressPercentage < 0 || enrollment.progressPercentage > 100) {
      throw new Error(
        `Invalid progress percentage (${enrollment.progressPercentage}) for ${enrollment.studentEmail}`,
      );
    }

    const studentId = userIdByEmail.get(enrollment.studentEmail);
    const courseId = courseIdBySlug.get(enrollment.courseSlug);

    if (!studentId || !courseId) {
      throw new Error(
        `Missing student or course reference for enrollment: ${enrollment.studentEmail} -> ${enrollment.courseSlug}`,
      );
    }

    await prisma.enrollment.upsert({
      where: {
        studentId_courseId: {
          studentId,
          courseId,
        },
      },
      update: {
        progressPercentage: enrollment.progressPercentage,
      },
      create: {
        studentId,
        courseId,
        progressPercentage: enrollment.progressPercentage,
      },
    });
  }

  const [userCount, courseCount, lessonCount, enrollmentCount] = await Promise.all([
    prisma.user.count(),
    prisma.course.count(),
    prisma.lesson.count(),
    prisma.enrollment.count(),
  ]);

  console.log(
    `StudyNest seed complete: ${userCount} users, ${courseCount} courses, ${lessonCount} lessons, ${enrollmentCount} enrollments.`,
  );
}

main()
  .catch((error: unknown) => {
    console.error('Database seeding failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
