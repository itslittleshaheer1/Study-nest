import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import type {IncomingMessage, ServerResponse} from 'http';
import {defineConfig, type Plugin} from 'vite';
import {
  SEED_COURSES,
  SEED_ENROLLMENTS,
  SEED_INSTRUCTORS,
} from './studynest/backend/prisma/seed-data';

function previewApiPlugin(): Plugin {
  const instructorByEmail = new Map(
    SEED_INSTRUCTORS.map((inst, index) => [
      inst.email,
      {id: `preview-inst-${index + 1}`, name: inst.name, role: inst.role},
    ]),
  );

  const builtCourses = SEED_COURSES.map((course, index) => {
    const instructor = instructorByEmail.get(course.instructorEmail) ?? {
      id: 'preview-inst-0',
      name: 'StudyNest Faculty',
      role: 'INSTRUCTOR' as const,
    };
    const enrollmentCount = SEED_ENROLLMENTS.filter(
      (enrollment) => enrollment.courseSlug === course.slug,
    ).length;
    const timestamp = new Date('2026-01-15T09:00:00.000Z').toISOString();

    return {
      id: `preview-course-${index + 1}`,
      title: course.title,
      slug: course.slug,
      description: course.description,
      category: course.category,
      level: course.level,
      price: course.price,
      instructor,
      lessonCount: course.lessons.length,
      enrollmentCount,
      createdAt: timestamp,
      updatedAt: timestamp,
      lessons: course.lessons.map((lesson, lessonIndex) => ({
        id: `preview-lesson-${index + 1}-${lessonIndex + 1}`,
        title: lesson.title,
        content: lesson.content,
        videoUrl: lesson.videoUrl,
        order: lesson.order,
        createdAt: timestamp,
      })),
    };
  });

  function sendJson(res: ServerResponse, statusCode: number, body: unknown) {
    res.statusCode = statusCode;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.end(JSON.stringify(body));
  }

  return {
    name: 'studynest-preview-api',
    configureServer(server) {
      server.middlewares.use((req: IncomingMessage, res: ServerResponse, next: () => void) => {
        if (!req.url || !req.url.startsWith('/api/')) {
          next();
          return;
        }

        const url = new URL(req.url, 'http://localhost:3000');
        const pathname = url.pathname;

        if (pathname === '/api/health') {
          sendJson(res, 200, {
            status: 'ok',
            service: 'studynest-preview-shim',
            database: 'seed-preview',
            timestamp: new Date().toISOString(),
          });
          return;
        }

        if (pathname === '/api/categories') {
          const counts = new Map<string, number>();
          for (const course of builtCourses) {
            counts.set(course.category, (counts.get(course.category) ?? 0) + 1);
          }
          const data = Array.from(counts.entries())
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([name, courseCount]) => ({name, courseCount}));
          sendJson(res, 200, {data, meta: {total: data.length}});
          return;
        }

        if (pathname === '/api/courses') {
          const search = url.searchParams.get('search')?.trim().toLowerCase() ?? '';
          const category = url.searchParams.get('category')?.trim() ?? '';
          const level = url.searchParams.get('level')?.trim().toUpperCase() ?? '';

          const filtered = builtCourses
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
            })
            .map(({lessons: _lessons, ...summary}) => summary);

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

        if (pathname.startsWith('/api/courses/')) {
          const slug = decodeURIComponent(pathname.slice('/api/courses/'.length));
          const found = builtCourses.find((course) => course.slug === slug);
          if (!found) {
            sendJson(res, 404, {
              error: {code: 'COURSE_NOT_FOUND', message: 'Course not found.'},
            });
            return;
          }
          sendJson(res, 200, {data: found});
          return;
        }

        sendJson(res, 404, {
          error: {code: 'NOT_FOUND', message: `Route ${pathname} was not found.`},
        });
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
      // Copies src/assets into dist/ so root-relative URLs still resolve
      // in production builds. Do not remove.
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
