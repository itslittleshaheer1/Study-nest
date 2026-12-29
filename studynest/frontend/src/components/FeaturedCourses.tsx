import { ArrowRight } from 'lucide-react';
import type { CourseSummary } from '../types/course';
import { formatDifficultyLabel, formatLessonCount, formatPrice } from '../utils/formatters';
import { CourseThumbnail } from './CourseThumbnail';

interface FeaturedCoursesProps {
  courses: CourseSummary[];
  onSelect: (course: CourseSummary) => void;
}

export function FeaturedCourses({ courses, onSelect }: FeaturedCoursesProps) {
  if (courses.length === 0) {
    return null;
  }

  const primary = courses[0];
  const secondary = courses.slice(1, 3);

  return (
    <section id="featured" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wide text-violet-700 dark:text-violet-400">
            Featured Curriculum
          </p>
          <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Start with our flagship tracks
          </h2>
        </div>
        <a
          href="#courses"
          className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 text-sm font-medium text-blue-700 transition-colors hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
        >
          Browse all courses
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </a>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Primary Spotlight */}
        <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-200 hover:border-blue-300 hover:shadow-md lg:col-span-7 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-700/70">
          <button
            type="button"
            onClick={() => onSelect(primary)}
            className="flex h-full w-full flex-col text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600"
          >
            <div className="overflow-hidden border-b border-slate-100 dark:border-slate-800">
              <CourseThumbnail
                slug={primary.slug}
                category={primary.category}
                title={primary.title}
                className="aspect-[16/9] w-full transition-transform duration-300 group-hover:scale-[1.02]"
              />
            </div>
            <div className="flex flex-1 flex-col justify-between p-6">
              <div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <span className="text-blue-700 dark:text-blue-400">{primary.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatDifficultyLabel(primary.level)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{formatLessonCount(primary.lessonCount)}</span>
                </div>
                <h3 className="mt-2.5 text-xl font-bold tracking-tight text-slate-900 transition-colors group-hover:text-blue-700 sm:text-2xl dark:text-white dark:group-hover:text-blue-400">
                  {primary.title}
                </h3>
                <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-[15px] dark:text-slate-400">
                  {primary.description}
                </p>
              </div>
              <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
                <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Taught by {primary.instructor.name}
                </span>
                <span className="font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-white">
                  {formatPrice(primary.price)}
                </span>
              </div>
            </div>
          </button>
        </article>

        {/* Secondary Highlights */}
        <div className="flex flex-col gap-6 lg:col-span-5">
          {secondary.map((course) => (
            <article
              key={course.id}
              className="group flex flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-200 hover:border-blue-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-700/70"
            >
              <button
                type="button"
                onClick={() => onSelect(course)}
                className="flex h-full w-full flex-col text-left sm:flex-row lg:flex-col xl:flex-row focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600"
              >
                <div className="overflow-hidden border-b border-slate-100 sm:w-44 sm:shrink-0 sm:border-b-0 sm:border-r lg:w-full lg:border-b lg:border-r-0 xl:w-44 xl:border-b-0 xl:border-r dark:border-slate-800">
                  <CourseThumbnail
                    slug={course.slug}
                    category={course.category}
                    title={course.title}
                    className="h-full min-h-[140px] w-full transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                      <span className="text-blue-700 dark:text-blue-400">{course.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatDifficultyLabel(course.level)}</span>
                    </div>
                    <h3 className="mt-2 text-base font-semibold leading-snug text-slate-900 transition-colors group-hover:text-blue-700 dark:text-white dark:group-hover:text-blue-400">
                      {course.title}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-400">
                      {course.description}
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-between pt-2">
                    <span className="truncate text-xs font-medium text-slate-600 dark:text-slate-400">
                      {course.instructor.name}
                    </span>
                    <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                      {formatPrice(course.price)}
                    </span>
                  </div>
                </div>
              </button>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
