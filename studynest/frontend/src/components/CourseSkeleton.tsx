interface CourseSkeletonProps {
  count?: number;
}

export function CourseSkeleton({ count = 6 }: CourseSkeletonProps) {
  return (
    <div
      className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
      aria-label="Loading courses"
      aria-busy="true"
    >
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="aspect-[16/10] w-full animate-pulse bg-slate-200 dark:bg-slate-800" />
          <div className="space-y-3 p-5">
            <div className="h-3 w-36 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-5 w-4/5 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
            <div className="space-y-2 pt-1">
              <div className="h-3.5 w-full animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-3.5 w-5/6 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
            </div>
            <div className="flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
              <div className="space-y-1.5">
                <div className="h-2.5 w-14 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-3.5 w-24 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
              </div>
              <div className="h-6 w-16 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
