import { ArrowUpRight } from 'lucide-react';
import type { CourseSummary } from '../types/course';
import { formatDifficultyLabel, formatLessonCount, formatPrice } from '../utils/formatters';
import { CourseThumbnail } from './CourseThumbnail';

interface CourseCardProps {
  course: CourseSummary;
  onSelect: (course: CourseSummary) => void;
}

export function CourseCard({ course, onSelect }: CourseCardProps) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-700/70">
      <button
        type="button"
        onClick={() => onSelect(course)}
        className="flex h-full w-full flex-col text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600"
      >
        <div className="relative overflow-hidden border-b border-slate-100 dark:border-slate-800">
          <CourseThumbnail
            slug={course.slug}
            category={course.category}
            title={course.title}
            className="aspect-[16/10] w-full transition-transform duration-300 group-hover:scale-[1.02]"
          />
        </div>

        <div className="flex flex-1 flex-col p-5">
          {/* Clean unboxed metadata row — no static pills */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-500 dark:text-slate-400">
            <span className="text-blue-700 dark:text-blue-400">{course.category}</span>
            <span aria-hidden="true">·</span>
            <span>{formatDifficultyLabel(course.level)}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{formatLessonCount(course.lessonCount)}</span>
          </div>

          <h3 className="mt-2.5 text-lg font-semibold leading-snug tracking-tight text-slate-900 transition-colors group-hover:text-blue-700 dark:text-slate-100 dark:group-hover:text-blue-400">
            {course.title}
          </h3>

          <p className="mt-2 line-clamp-2 flex-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            {course.description}
          </p>

          <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="min-w-0">
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">Instructor</p>
              <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-200">
                {course.instructor.name}
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <span className="font-mono text-base font-semibold tabular-nums text-slate-900 dark:text-white">
                {formatPrice(course.price)}
              </span>
              <span
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition-colors group-hover:bg-blue-600 group-hover:text-white dark:bg-slate-800 dark:text-slate-300 dark:group-hover:bg-blue-500"
                aria-hidden="true"
              >
                <ArrowUpRight className="h-4 w-4" />
              </span>
            </div>
          </div>
        </div>
      </button>
    </article>
  );
}
