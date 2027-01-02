import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import crypto from 'crypto';
import fs from 'fs';
import type {IncomingMessage, ServerResponse} from 'http';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';
import {
  SEED_COURSES,
  SEED_ENROLLMENTS,
  SEED_INSTRUCTORS,
  SEED_STUDENTS,
} from './studynest/backend/prisma/seed-data';

type PreviewRole = 'STUDENT' | 'INSTRUCTOR' | 'ADMIN';

interface PreviewUser {
  id: string;
  name: string;
  email: string;
  role: PreviewRole;
  salt: string;
  passwordDigest: Buffer;
  createdAt: string;
}

interface PreviewTokenPayload {
  sub: string;
  role: PreviewRole;
  jti: string;
  iat: number;
  exp: number;
}

function hashPasswordScrypt(password: string, salt = crypto.randomBytes(16).toString('hex')) {
  const passwordDigest = crypto.scryptSync(password, salt, 64);
  return {salt, passwordDigest};
}

function verifyPasswordScrypt(password: string, salt: string, expectedDigest: Buffer): boolean {
  const candidate = crypto.scryptSync(password, salt, 64);
  return candidate.length === expectedDigest.length && crypto.timingSafeEqual(candidate, expectedDigest);
}

function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk: Buffer) => {
      raw += chunk.toString('utf8');
      if (raw.length > 100_000) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!raw.trim()) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw) as Record<string, unknown>);
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });
    req.on('error', reject);
  });
}

function toCourseSlug(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return base || 'course';
}

function previewApiPlugin(): Plugin {
  const runtimeSecret =
    process.env.AUTH_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
  const seedPassword = process.env.SEED_DEFAULT_PASSWORD || 'StudyNestDemo#2026';
  const tokenHeader = Buffer.from(JSON.stringify({alg: 'HS256', typ: 'JWT'})).toString('base64url');
  const revokedJtis = new Map<string, number>();

  const defaultTimestamp = new Date('2026-01-15T09:00:00.000Z').toISOString();

  const users: PreviewUser[] = [...SEED_INSTRUCTORS, ...SEED_STUDENTS].map((user, index) => {
    const {salt, passwordDigest} = hashPasswordScrypt(seedPassword);
    return {
      id: `${user.role.toLowerCase()}-${index + 1}`,
      name: user.name,
      email: user.email.toLowerCase(),
      role: user.role,
      salt,
      passwordDigest,
      createdAt: defaultTimestamp,
    };
  });

  const userByEmail = new Map(users.map((u) => [u.email, u]));
  const userById = new Map(users.map((u) => [u.id, u]));

  const courses = SEED_COURSES.map((course, index) => {
    const instructor = userByEmail.get(course.instructorEmail.toLowerCase());
    return {
      id: `preview-course-${index + 1}`,
      title: course.title,
      slug: course.slug,
      description: course.description,
      category: course.category,
      level: course.level,
      status: course.status,
      price: course.price,
      instructorId: instructor?.id ?? 'instructor-1',
      createdAt: defaultTimestamp,
      updatedAt: defaultTimestamp,
      lessons: course.lessons.map((lesson, lessonIndex) => ({
        id: `preview-lesson-${index + 1}-${lessonIndex + 1}`,
        title: lesson.title,
        content: lesson.content,
        videoUrl: lesson.videoUrl,
        order: lesson.order,
        createdAt: defaultTimestamp,
      })),
    };
  });

  const enrollments: Array<{
    id: string;
    studentId: string;
    courseId: string;
    enrolledAt: string;
    progressPercentage: number;
  }> = SEED_ENROLLMENTS.map((item, idx) => {
    const student = userByEmail.get(item.studentEmail.toLowerCase());
    const course = courses.find((c) => c.slug === item.courseSlug);
    if (!student || !course) {
      return null;
    }
    return {
      id: `preview-enr-${idx + 1}`,
      studentId: student.id,
      courseId: course.id,
      enrolledAt: defaultTimestamp,
      progressPercentage: item.progressPercentage,
    };
  }).filter((item): item is NonNullable<typeof item> => Boolean(item));

  function signToken(user: PreviewUser) {
    const now = Math.floor(Date.now() / 1000);
    const payload: PreviewTokenPayload = {
      sub: user.id,
      role: user.role,
      jti: crypto.randomUUID(),
      iat: now,
      exp: now + 7200,
    };
    const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const input = `${tokenHeader}.${body}`;
    const sig = crypto.createHmac('sha256', runtimeSecret).update(input).digest('base64url');
    return {
      token: `${input}.${sig}`,
      expiresAt: new Date(payload.exp * 1000).toISOString(),
    };
  }

  function verifyAuth(req: IncomingMessage): PreviewTokenPayload | null {
    const header = req.headers.authorization;
    if (!header) {
      return null;
    }
    const match = /^Bearer\s+(\S+)$/i.exec(header.trim());
    if (!match) {
      return null;
    }
    const parts = match[1].split('.');
    if (parts.length !== 3) {
      return null;
    }
    const [h, p, s] = parts;
    const expected = crypto.createHmac('sha256', runtimeSecret).update(`${h}.${p}`).digest('base64url');
    const a = Buffer.from(s, 'utf8');
    const b = Buffer.from(expected, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }
    try {
      const payload = JSON.parse(Buffer.from(p, 'base64url').toString('utf8')) as PreviewTokenPayload;
      const now = Math.floor(Date.now() / 1000);
      if (payload.exp <= now || revokedJtis.has(payload.jti)) {
        return null;
      }
      if (!userById.has(payload.sub)) {
        return null;
      }
      return payload;
    } catch {
      return null;
    }
  }

  function safeUser(user: PreviewUser) {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    };
  }

  function isSafeHttpUrl(raw: string): boolean {
    try {
      const parsed = new URL(raw);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  }

  function serializeCourseSummary(course: (typeof courses)[number]) {
    const instructor = userById.get(course.instructorId);
    const enrollmentCount = enrollments.filter((e) => e.courseId === course.id).length;
    return {
      id: course.id,
      title: course.title,
      slug: course.slug,
      description: course.description,
      category: course.category,
      level: course.level,
      status: course.status,
      price: course.price,
      instructor: {
        id: instructor?.id ?? course.instructorId,
        name: instructor?.name ?? 'StudyNest Faculty',
        role: instructor?.role ?? 'INSTRUCTOR',
      },
      lessonCount: course.lessons.length,
      enrollmentCount,
      createdAt: course.createdAt,
      updatedAt: course.updatedAt,
    };
  }

  function canManage(payload: PreviewTokenPayload, course: (typeof courses)[number]): boolean {
    return payload.role === 'ADMIN' || (payload.role === 'INSTRUCTOR' && course.instructorId === payload.sub);
  }

  function sendJson(res: ServerResponse, statusCode: number, body: unknown) {
    res.statusCode = statusCode;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.end(JSON.stringify(body));
  }

  return {
    name: 'studynest-preview-api',
    configureServer(server) {
      server.middlewares.use(async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
        if (!req.url || !req.url.startsWith('/api/')) {
          next();
          return;
        }

        const method = (req.method || 'GET').toUpperCase();
        const url = new URL(req.url, 'http://localhost:3000');
        const pathname = url.pathname;

        try {
          if (method === 'GET' && pathname === '/api/health') {
            sendJson(res, 200, {
              status: 'ok',
              service: 'studynest-preview-shim',
              database: 'seed-preview',
              timestamp: new Date().toISOString(),
            });
            return;
          }

          // Auth routes
          if (method === 'POST' && pathname === '/api/auth/register') {
            const body = await readJsonBody(req);
            const name = typeof body.name === 'string' ? body.name.trim() : '';
            const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
            const password = typeof body.password === 'string' ? body.password : '';
            const role = body.role === 'STUDENT' || body.role === 'INSTRUCTOR' ? body.role : null;

            if (name.length < 2 || name.length > 80) {
              sendJson(res, 400, {error: {code: 'VALIDATION_ERROR', message: 'Full name must be 2–80 characters.'}});
              return;
            }
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
              sendJson(res, 400, {error: {code: 'VALIDATION_ERROR', message: 'Please provide a valid email address.'}});
              return;
            }
            if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
              sendJson(res, 400, {error: {code: 'VALIDATION_ERROR', message: 'Password must be at least 8 characters and include a letter and a number.'}});
              return;
            }
            if (!role) {
              sendJson(res, 400, {error: {code: 'VALIDATION_ERROR', message: 'Account type must be STUDENT or INSTRUCTOR.'}});
              return;
            }
            if (userByEmail.has(email)) {
              sendJson(res, 409, {error: {code: 'EMAIL_EXISTS', message: 'An account with this email already exists.'}});
              return;
            }

            const {salt, passwordDigest} = hashPasswordScrypt(password);
            const created: PreviewUser = {
              id: `${role.toLowerCase()}-${Date.now().toString(36)}`,
              name,
              email,
              role,
              salt,
              passwordDigest,
              createdAt: new Date().toISOString(),
            };
            users.push(created);
            userByEmail.set(created.email, created);
            userById.set(created.id, created);

            const session = signToken(created);
            sendJson(res, 201, {data: {user: safeUser(created), ...session}});
            return;
          }

          if (method === 'POST' && pathname === '/api/auth/login') {
            const body = await readJsonBody(req);
            const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
            const password = typeof body.password === 'string' ? body.password : '';
            const user = userByEmail.get(email);
            const valid = user ? verifyPasswordScrypt(password, user.salt, user.passwordDigest) : false;

            if (!user || !valid) {
              sendJson(res, 401, {error: {code: 'INVALID_CREDENTIALS', message: 'Invalid email or password.'}});
              return;
            }

            const session = signToken(user);
            sendJson(res, 200, {data: {user: safeUser(user), ...session}});
            return;
          }

          if (method === 'POST' && pathname === '/api/auth/logout') {
            const payload = verifyAuth(req);
            if (!payload) {
              sendJson(res, 401, {error: {code: 'UNAUTHORIZED', message: 'Authentication required. Please sign in.'}});
              return;
            }
            revokedJtis.set(payload.jti, payload.exp);
            sendJson(res, 200, {data: {loggedOut: true}});
            return;
          }

          if (method === 'GET' && pathname === '/api/auth/me') {
            const payload = verifyAuth(req);
            if (!payload) {
              sendJson(res, 401, {error: {code: 'UNAUTHORIZED', message: 'Authentication required. Please sign in.'}});
              return;
            }
            const user = userById.get(payload.sub)!;
            sendJson(res, 200, {data: {user: safeUser(user)}});
            return;
          }

          // Public catalog routes (PUBLISHED only for guests & students)
          if (method === 'GET' && pathname === '/api/categories') {
            const counts = new Map<string, number>();
            for (const course of courses) {
              if (course.status !== 'PUBLISHED') continue;
              counts.set(course.category, (counts.get(course.category) ?? 0) + 1);
            }
            const data = Array.from(counts.entries())
              .sort(([a], [b]) => a.localeCompare(b))
              .map(([name, courseCount]) => ({name, courseCount}));
            sendJson(res, 200, {data, meta: {total: data.length}});
            return;
          }

          if (method === 'GET' && pathname === '/api/courses') {
            const optionalUser = verifyAuth(req);
            const includeDrafts = url.searchParams.get('includeDrafts') === 'true';
            const search = url.searchParams.get('search')?.trim().toLowerCase() ?? '';
            const category = url.searchParams.get('category')?.trim() ?? '';
            const level = url.searchParams.get('level')?.trim().toUpperCase() ?? '';

            const filtered = courses
              .filter((course) => {
                if (course.status === 'PUBLISHED') return true;
                if (!includeDrafts || !optionalUser) return false;
                return canManage(optionalUser, course);
              })
              .map((course) => serializeCourseSummary(course))
              .filter((course) => {
                if (category && category.toLowerCase() !== 'all') {
                  if (course.category.toLowerCase() !== category.toLowerCase()) {
                    return false;
                  }
                }
                if (level && level !== 'ALL' && course.level !== level) {
                  return false;
                }
                if (search) {
                  const haystack = [
                    course.title,
                    course.description,
                    course.category,
                    course.instructor.name,
                  ]
                    .join(' ')
                    .toLowerCase();
                  if (!haystack.includes(search)) {
                    return false;
                  }
                }
                return true;
              });

            sendJson(res, 200, {
              data: filtered,
              meta: {
                total: filtered.length,
                filters: {
                  search: search || null,
                  category: category && category.toLowerCase() !== 'all' ? category : null,
                  level: level && level !== 'ALL' ? level : null,
                },
              },
            });
            return;
          }

          if (method === 'GET' && pathname.startsWith('/api/courses/')) {
            const slug = decodeURIComponent(pathname.slice('/api/courses/'.length));
            if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length < 2) {
              sendJson(res, 400, {error: {code: 'VALIDATION_ERROR', message: 'Course slug must contain only lowercase letters, numbers, and hyphens.'}});
              return;
            }
            const found = courses.find((course) => course.slug === slug);
            const optionalUser = verifyAuth(req);
            if (!found || (found.status !== 'PUBLISHED' && (!optionalUser || !canManage(optionalUser, found)))) {
              sendJson(res, 404, {error: {code: 'COURSE_NOT_FOUND', message: 'Course not found.'}});
              return;
            }

            const isEnrolled = Boolean(
              optionalUser &&
                optionalUser.role === 'STUDENT' &&
                enrollments.some((e) => e.studentId === optionalUser.sub && e.courseId === found.id),
            );
            const allowFullContent = Boolean(
              optionalUser && (canManage(optionalUser, found) || (optionalUser.role === 'STUDENT' && isEnrolled)),
            );

            const orderedLessons = [...found.lessons]
              .sort((a, b) => a.order - b.order)
              .map((lesson) =>
                allowFullContent
                  ? {...lesson, contentLocked: false}
                  : {
                      id: lesson.id,
                      title: lesson.title,
                      order: lesson.order,
                      createdAt: lesson.createdAt,
                      contentLocked: true,
                    },
              );

            sendJson(res, 200, {
              data: {
                ...serializeCourseSummary(found),
                isEnrolled,
                canViewLessonContent: allowFullContent,
                lessons: orderedLessons,
              },
            });
            return;
          }

          // Student-only routes
          if (pathname.startsWith('/api/student/')) {
            const payload = verifyAuth(req);
            if (!payload) {
              sendJson(res, 401, {error: {code: 'UNAUTHORIZED', message: 'Authentication required. Please sign in.'}});
              return;
            }
            if (payload.role !== 'STUDENT') {
              sendJson(res, 403, {error: {code: 'FORBIDDEN', message: 'This area is reserved for student accounts.'}});
              return;
            }

            if (method === 'GET' && pathname === '/api/student/enrollments') {
              const data = enrollments
                .filter((e) => e.studentId === payload.sub)
                .map((e) => {
                  const course = courses.find((c) => c.id === e.courseId);
                  if (!course) return null;
                  return {
                    id: e.id,
                    courseId: e.courseId,
                    enrolledAt: e.enrolledAt,
                    progressPercentage: e.progressPercentage,
                    course: serializeCourseSummary(course),
                  };
                })
                .filter(Boolean);
              sendJson(res, 200, {data, meta: {total: data.length}});
              return;
            }

            if (method === 'POST' && pathname === '/api/student/enrollments') {
              const body = await readJsonBody(req);
              const courseId = typeof body.courseId === 'string' ? body.courseId.trim() : '';
              const course = courses.find((c) => c.id === courseId);
              if (!course || course.status !== 'PUBLISHED') {
                sendJson(res, 404, {error: {code: 'COURSE_NOT_FOUND', message: 'Course not found.'}});
                return;
              }
              if (enrollments.some((e) => e.studentId === payload.sub && e.courseId === courseId)) {
                sendJson(res, 409, {error: {code: 'ALREADY_ENROLLED', message: 'You are already enrolled in this course.'}});
                return;
              }
              const created = {
                id: `preview-enr-${Date.now().toString(36)}`,
                studentId: payload.sub,
                courseId,
                enrolledAt: new Date().toISOString(),
                progressPercentage: 0,
              };
              enrollments.unshift(created);
              sendJson(res, 201, {
                data: {
                  ...created,
                  course: serializeCourseSummary(course),
                },
              });
              return;
            }

            if (method === 'PATCH' && pathname.startsWith('/api/student/enrollments/')) {
              const courseId = decodeURIComponent(pathname.slice('/api/student/enrollments/'.length));
              const body = await readJsonBody(req);
              const progress = body.progressPercentage;
              if (typeof progress !== 'number' || !Number.isInteger(progress) || progress < 0 || progress > 100) {
                sendJson(res, 400, {error: {code: 'VALIDATION_ERROR', message: 'Progress must be a whole number between 0 and 100.'}});
                return;
              }
              const target = enrollments.find((e) => e.studentId === payload.sub && e.courseId === courseId);
              if (!target) {
                sendJson(res, 404, {error: {code: 'ENROLLMENT_NOT_FOUND', message: 'Enrollment not found for this student.'}});
                return;
              }
              target.progressPercentage = progress;
              sendJson(res, 200, {data: {courseId, progressPercentage: progress}});
              return;
            }
          }

          // Instructor / Admin routes
          if (pathname.startsWith('/api/instructor/')) {
            const payload = verifyAuth(req);
            if (!payload) {
              sendJson(res, 401, {error: {code: 'UNAUTHORIZED', message: 'Authentication required. Please sign in.'}});
              return;
            }
            if (payload.role !== 'INSTRUCTOR' && payload.role !== 'ADMIN') {
              sendJson(res, 403, {error: {code: 'FORBIDDEN', message: 'This area is reserved for instructor accounts.'}});
              return;
            }

            if (method === 'GET' && pathname === '/api/instructor/courses') {
              const data = courses
                .filter((c) => payload.role === 'ADMIN' || c.instructorId === payload.sub)
                .map((c) => serializeCourseSummary(c));
              sendJson(res, 200, {data, meta: {total: data.length}});
              return;
            }

            if (method === 'POST' && pathname === '/api/instructor/courses') {
              const body = await readJsonBody(req);
              const title = typeof body.title === 'string' ? body.title.trim() : '';
              const description = typeof body.description === 'string' ? body.description.trim() : '';
              const category = typeof body.category === 'string' ? body.category.trim() : '';
              const level: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | null =
                body.level === 'BEGINNER' || body.level === 'INTERMEDIATE' || body.level === 'ADVANCED'
                  ? body.level
                  : null;
              const price = Number(body.price);

              const details: Array<{field: string; message: string}> = [];
              if (title.length < 5 || title.length > 100) {
                details.push({field: 'title', message: 'Course title must be between 5 and 100 characters.'});
              }
              if (description.length < 20 || description.length > 1200) {
                details.push({field: 'description', message: 'Description must be between 20 and 1,200 characters.'});
              }
              if (category.length < 2 || category.length > 60) {
                details.push({field: 'category', message: 'Category is required.'});
              }
              if (!level) {
                details.push({field: 'level', message: 'Level must be BEGINNER, INTERMEDIATE, or ADVANCED.'});
              }
              if (!Number.isFinite(price) || price < 0 || price > 9999.99) {
                details.push({field: 'price', message: 'Price cannot be negative.'});
              }

              if (details.length > 0) {
                sendJson(res, 400, {error: {code: 'VALIDATION_ERROR', message: details[0].message, details}});
                return;
              }

              const baseSlug = toCourseSlug(title);
              const slug = courses.some((c) => c.slug === baseSlug) ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug;
              const nowIso = new Date().toISOString();
              const created = {
                id: `preview-course-${Date.now().toString(36)}`,
                title,
                slug,
                description,
                category,
                level: level!,
                status: 'DRAFT' as const,
                price: Math.round(price * 100) / 100,
                instructorId: payload.sub,
                createdAt: nowIso,
                updatedAt: nowIso,
                lessons: [],
              };
              courses.unshift(created);
              sendJson(res, 201, {data: serializeCourseSummary(created)});
              return;
            }

            // Publish / unpublish course
            const publishMatch = /^\/api\/instructor\/courses\/([^/]+)\/publish$/.exec(pathname);
            if (method === 'PATCH' && publishMatch) {
              const courseId = decodeURIComponent(publishMatch[1]);
              const course = courses.find((c) => c.id === courseId);
              if (!course) {
                sendJson(res, 404, {error: {code: 'COURSE_NOT_FOUND', message: 'Course not found.'}});
                return;
              }
              if (!canManage(payload, course)) {
                sendJson(res, 403, {error: {code: 'FORBIDDEN', message: 'You do not have permission to modify this course.'}});
                return;
              }
              const body = await readJsonBody(req);
              if (body.status !== 'DRAFT' && body.status !== 'PUBLISHED') {
                sendJson(res, 400, {error: {code: 'VALIDATION_ERROR', message: 'Status must be DRAFT or PUBLISHED.'}});
                return;
              }
              course.status = body.status;
              course.updatedAt = new Date().toISOString();
              sendJson(res, 200, {data: serializeCourseSummary(course)});
              return;
            }

            // Lesson reorder (matched before /:lessonId)
            const reorderMatch = /^\/api\/instructor\/courses\/([^/]+)\/lessons\/reorder$/.exec(pathname);
            if (method === 'PATCH' && reorderMatch) {
              const courseId = decodeURIComponent(reorderMatch[1]);
              const course = courses.find((c) => c.id === courseId);
              if (!course) {
                sendJson(res, 404, {error: {code: 'COURSE_NOT_FOUND', message: 'Course not found.'}});
                return;
              }
              if (!canManage(payload, course)) {
                sendJson(res, 403, {error: {code: 'FORBIDDEN', message: 'You do not have permission to modify this course.'}});
                return;
              }
              const body = await readJsonBody(req);
              const ids = Array.isArray(body.lessonIds) ? body.lessonIds.map((x) => String(x)) : [];
              const existingIds = new Set(course.lessons.map((l) => l.id));
              if (
                ids.length !== course.lessons.length ||
                new Set(ids).size !== ids.length ||
                ids.some((id) => !existingIds.has(id))
              ) {
                sendJson(res, 400, {
                  error: {
                    code: 'VALIDATION_ERROR',
                    message: 'lessonIds must include every lesson belonging to this course exactly once.',
                  },
                });
                return;
              }
              const byId = new Map(course.lessons.map((l) => [l.id, l]));
              course.lessons = ids.map((id, idx) => ({...byId.get(id)!, order: idx + 1}));
              course.updatedAt = new Date().toISOString();
              sendJson(res, 200, {data: course.lessons, meta: {total: course.lessons.length}});
              return;
            }

            // Lesson item routes: PATCH / DELETE
            const lessonItemMatch = /^\/api\/instructor\/courses\/([^/]+)\/lessons\/([^/]+)$/.exec(pathname);
            if (lessonItemMatch) {
              const courseId = decodeURIComponent(lessonItemMatch[1]);
              const lessonId = decodeURIComponent(lessonItemMatch[2]);
              const course = courses.find((c) => c.id === courseId);
              if (!course) {
                sendJson(res, 404, {error: {code: 'COURSE_NOT_FOUND', message: 'Course not found.'}});
                return;
              }
              if (!canManage(payload, course)) {
                sendJson(res, 403, {error: {code: 'FORBIDDEN', message: 'You do not have permission to modify this course.'}});
                return;
              }
              const lessonIdx = course.lessons.findIndex((l) => l.id === lessonId);
              if (lessonIdx === -1) {
                sendJson(res, 404, {error: {code: 'LESSON_NOT_FOUND', message: 'Lesson not found in this course.'}});
                return;
              }

              if (method === 'PATCH') {
                const body = await readJsonBody(req);
                const lesson = course.lessons[lessonIdx];
                if (body.title !== undefined) {
                  const t = typeof body.title === 'string' ? body.title.trim() : '';
                  if (t.length < 3 || t.length > 120) {
                    sendJson(res, 400, {error: {code: 'VALIDATION_ERROR', message: 'Lesson title must be 3–120 characters.'}});
                    return;
                  }
                  lesson.title = t;
                }
                if (body.content !== undefined) {
                  const c = typeof body.content === 'string' ? body.content.trim() : '';
                  if (c.length < 10 || c.length > 5000) {
                    sendJson(res, 400, {error: {code: 'VALIDATION_ERROR', message: 'Lesson content must be 10–5,000 characters.'}});
                    return;
                  }
                  lesson.content = c;
                }
                if (body.videoUrl !== undefined) {
                  const v = typeof body.videoUrl === 'string' ? body.videoUrl.trim() : '';
                  if (!isSafeHttpUrl(v)) {
                    sendJson(res, 400, {error: {code: 'VALIDATION_ERROR', message: 'Video URL must start with http:// or https://.'}});
                    return;
                  }
                  lesson.videoUrl = v;
                }
                course.updatedAt = new Date().toISOString();
                sendJson(res, 200, {data: lesson});
                return;
              }

              if (method === 'DELETE') {
                course.lessons.splice(lessonIdx, 1);
                course.lessons.sort((a, b) => a.order - b.order);
                course.lessons.forEach((l, i) => {
                  l.order = i + 1;
                });
                course.updatedAt = new Date().toISOString();
                sendJson(res, 200, {data: {deleted: true}});
                return;
              }
            }

            // Lesson collection routes: GET / POST
            const lessonsListMatch = /^\/api\/instructor\/courses\/([^/]+)\/lessons$/.exec(pathname);
            if (lessonsListMatch) {
              const courseId = decodeURIComponent(lessonsListMatch[1]);
              const course = courses.find((c) => c.id === courseId);
              if (!course) {
                sendJson(res, 404, {error: {code: 'COURSE_NOT_FOUND', message: 'Course not found.'}});
                return;
              }
              if (!canManage(payload, course)) {
                sendJson(res, 403, {error: {code: 'FORBIDDEN', message: 'You do not have permission to access this course.'}});
                return;
              }

              if (method === 'GET') {
                const ordered = [...course.lessons].sort((a, b) => a.order - b.order);
                sendJson(res, 200, {data: ordered, meta: {total: ordered.length}});
                return;
              }

              if (method === 'POST') {
                const body = await readJsonBody(req);
                const title = typeof body.title === 'string' ? body.title.trim() : '';
                const content = typeof body.content === 'string' ? body.content.trim() : '';
                const videoUrl = typeof body.videoUrl === 'string' ? body.videoUrl.trim() : '';
                if (title.length < 3 || title.length > 120) {
                  sendJson(res, 400, {error: {code: 'VALIDATION_ERROR', message: 'Lesson title must be 3–120 characters.'}});
                  return;
                }
                if (content.length < 10 || content.length > 5000) {
                  sendJson(res, 400, {error: {code: 'VALIDATION_ERROR', message: 'Lesson content must be 10–5,000 characters.'}});
                  return;
                }
                if (!isSafeHttpUrl(videoUrl)) {
                  sendJson(res, 400, {error: {code: 'VALIDATION_ERROR', message: 'Video URL must start with http:// or https://.'}});
                  return;
                }

                const requestedOrder = body.order !== undefined ? Number(body.order) : course.lessons.length + 1;
                const safeOrder = Number.isInteger(requestedOrder)
                  ? Math.min(Math.max(1, requestedOrder), course.lessons.length + 1)
                  : course.lessons.length + 1;

                const newLesson = {
                  id: `preview-lesson-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
                  title,
                  content,
                  videoUrl,
                  order: safeOrder,
                  createdAt: new Date().toISOString(),
                };
                course.lessons.sort((a, b) => a.order - b.order);
                course.lessons.splice(safeOrder - 1, 0, newLesson);
                course.lessons.forEach((l, i) => {
                  l.order = i + 1;
                });
                course.updatedAt = new Date().toISOString();
                sendJson(res, 201, {data: newLesson});
                return;
              }
            }

            // Course item routes: PATCH / DELETE
            const courseItemMatch = /^\/api\/instructor\/courses\/([^/]+)$/.exec(pathname);
            if (courseItemMatch) {
              const courseId = decodeURIComponent(courseItemMatch[1]);
              const idx = courses.findIndex((c) => c.id === courseId);
              if (idx === -1) {
                sendJson(res, 404, {error: {code: 'COURSE_NOT_FOUND', message: 'Course not found.'}});
                return;
              }
              if (!canManage(payload, courses[idx])) {
                sendJson(res, 403, {error: {code: 'FORBIDDEN', message: 'You do not have permission to modify this course.'}});
                return;
              }

              if (method === 'PATCH') {
                const body = await readJsonBody(req);
                const course = courses[idx];
                const details: Array<{field: string; message: string}> = [];

                if (body.title !== undefined) {
                  const t = typeof body.title === 'string' ? body.title.trim() : '';
                  if (t.length < 5 || t.length > 100) {
                    details.push({field: 'title', message: 'Course title must be between 5 and 100 characters.'});
                  } else {
                    course.title = t;
                  }
                }
                if (body.description !== undefined) {
                  const d = typeof body.description === 'string' ? body.description.trim() : '';
                  if (d.length < 20 || d.length > 1200) {
                    details.push({field: 'description', message: 'Description must be between 20 and 1,200 characters.'});
                  } else {
                    course.description = d;
                  }
                }
                if (body.category !== undefined) {
                  const c = typeof body.category === 'string' ? body.category.trim() : '';
                  if (c.length < 2 || c.length > 60) {
                    details.push({field: 'category', message: 'Category is required.'});
                  } else {
                    course.category = c;
                  }
                }
                if (body.level !== undefined) {
                  if (body.level === 'BEGINNER' || body.level === 'INTERMEDIATE' || body.level === 'ADVANCED') {
                    course.level = body.level;
                  } else {
                    details.push({field: 'level', message: 'Level must be BEGINNER, INTERMEDIATE, or ADVANCED.'});
                  }
                }
                if (body.price !== undefined) {
                  const p = Number(body.price);
                  if (!Number.isFinite(p) || p < 0 || p > 9999.99) {
                    details.push({field: 'price', message: 'Price cannot be negative.'});
                  } else {
                    course.price = Math.round(p * 100) / 100;
                  }
                }

                if (details.length > 0) {
                  sendJson(res, 400, {error: {code: 'VALIDATION_ERROR', message: details[0].message, details}});
                  return;
                }

                course.updatedAt = new Date().toISOString();
                sendJson(res, 200, {data: serializeCourseSummary(course)});
                return;
              }

              if (method === 'DELETE') {
                courses.splice(idx, 1);
                for (let i = enrollments.length - 1; i >= 0; i -= 1) {
                  if (enrollments[i].courseId === courseId) {
                    enrollments.splice(i, 1);
                  }
                }
                sendJson(res, 200, {data: {deleted: true}});
                return;
              }
            }
          }

          sendJson(res, 404, {error: {code: 'NOT_FOUND', message: `Route ${method} ${pathname} was not found.`}});
        } catch (error) {
          if (error instanceof Error && error.message === 'INVALID_JSON') {
            sendJson(res, 400, {error: {code: 'INVALID_JSON', message: 'Request body must be valid JSON.'}});
            return;
          }
          sendJson(res, 500, {error: {code: 'INTERNAL_ERROR', message: 'Unexpected preview server error.'}});
        }
      });
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      previewApiPlugin(),
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
