import { useMemo, useState } from 'react';
import { ArrowRight, BookMarked, Layers, Search, ShieldCheck, X } from 'lucide-react';
import { CourseCard } from '../components/CourseCard';
import { CourseDetailModal } from '../components/CourseDetailModal';
import { CourseSkeleton } from '../components/CourseSkeleton';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { FeaturedCourses } from '../components/FeaturedCourses';
import { HeroArtwork } from '../components/HeroArtwork';
import { useCourses } from '../hooks/useCourses';
import { useDebounce } from '../hooks/useDebounce';
import type { AppView } from '../types/auth';
import type { CourseSummary } from '../types/course';

const LEVEL_OPTIONS = [
  { value: 'ALL', label: 'All Levels' },
  { value: 'BEGINNER', label: 'Beginner' },
  { value: 'INTERMEDIATE', label: 'Intermediate' },
  { value: 'ADVANCED', label: 'Advanced' },
];

interface HomePageProps {
  onNavigate?: (view: AppView) => void;
  onOpenCourse?: (slug: string) => void;
}

export function HomePage({ onNavigate, onOpenCourse }: HomePageProps = {}) {
  const [searchInput, setSearchInput] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedLevel, setSelectedLevel] = useState('ALL');
  const [activeCourse, setActiveCourse] = useState<CourseSummary | null>(null);

  const handleSelectCourse = (course: CourseSummary) => {
    if (onOpenCourse) {
      onOpenCourse(course.slug);
    } else {
      setActiveCourse(course);
    }
  };

  const debouncedSearch = useDebounce(searchInput, 200);

  const { courses, allCourses, categories, isLoading, error, refetch } = useCourses({
    search: debouncedSearch,
    category: selectedCategory,
    level: selectedLevel,
  });

  // Featured picks derived strictly from live database results
  const featuredCourses = useMemo(() => {
    const preferredSlugs = [
      'modern-full-stack-web-engineering',
      'applied-network-cybersecurity',
      'practical-machine-learning-systems',
    ];
    const bySlug = new Map(allCourses.map((c) => [c.slug, c]));
    const picks = preferredSlugs
      .map((slug) => bySlug.get(slug))
      .filter((c): c is CourseSummary => Boolean(c));
    return picks.length > 0 ? picks : allCourses.slice(0, 3);
  }, [allCourses]);

  const totalLessons = useMemo(
    () => allCourses.reduce((sum, course) => sum + course.lessonCount, 0),
    [allCourses],
  );

  const totalEnrollments = useMemo(
    () => allCourses.reduce((sum, course) => sum + course.enrollmentCount, 0),
    [allCourses],
  );

  const hasActiveFilters =
    searchInput.trim().length > 0 || selectedCategory !== 'All' || selectedLevel !== 'ALL';

  const handleResetFilters = () => {
    setSearchInput('');
    setSelectedCategory('All');
    setSelectedLevel('ALL');
  };

  const handleHeroSearchSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const target = document.getElementById('courses');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <>
      {/* Hero Section */}
      <section className="border-b border-slate-200/80 bg-white dark:border-slate-800/80 dark:bg-[#0D1528]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Copy & Search */}
            <div className="flex flex-col justify-center lg:col-span-7">
              <p className="text-sm font-semibold tracking-wide text-blue-700 dark:text-blue-400">
                Learn. Grow. Succeed.
              </p>
              <h1 className="headline-balance mt-3 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl lg:text-[3.4rem] lg:leading-[1.08] dark:text-white">
                Master modern technology with structured courses
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
                Explore instructor-led programs across Web Development, Cybersecurity, Artificial
                Intelligence, and Cloud Computing—designed with clear lesson sequences from
                fundamentals to production.
              </p>

              {/* Hero Search Form */}
              <form
                onSubmit={handleHeroSearchSubmit}
                className="mt-8 flex max-w-xl flex-col gap-3 sm:flex-row"
                role="search"
                aria-label="Search courses"
              >
                <div className="relative flex-1">
                  <label htmlFor="hero-course-search" className="sr-only">
                    Search courses by title, topic, or instructor
                  </label>
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="hero-course-search"
                    type="search"
                    value={searchInput}
                    onChange={(event) => setSearchInput(event.target.value)}
                    placeholder="Search React, cybersecurity, cloud..."
                    className="h-12 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-500 dark:focus:border-blue-500"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex h-12 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-6 text-sm font-semibold text-white transition-all hover:from-blue-700 hover:to-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
                >
                  Find Courses
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>

              {/* Quick Category Shortcuts */}
              {categories.length > 0 && (
                <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Popular:</span>
                  {categories.map((cat) => (
                    <button
                      key={cat.name}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(cat.name);
                        document
                          .getElementById('courses')
                          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      className="font-medium text-slate-600 underline-offset-4 transition-colors hover:text-blue-700 hover:underline dark:text-slate-400 dark:hover:text-blue-400"
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right Architectural Visual */}
            <div className="hidden lg:block lg:col-span-5">
              <HeroArtwork />
            </div>
          </div>

          {/* Live Catalog Summary Strip */}
          {allCourses.length > 0 && (
            <div className="mt-12 grid grid-cols-2 gap-6 border-t border-slate-200/80 pt-8 sm:grid-cols-4 dark:border-slate-800/80">
              <div>
                <p className="font-mono text-2xl font-bold tabular-nums text-slate-900 sm:text-3xl dark:text-white">
                  {allCourses.length}
                </p>
                <p className="mt-1 text-xs font-medium text-slate-600 sm:text-sm dark:text-slate-400">
                  Published courses
                </p>
              </div>
              <div>
                <p className="font-mono text-2xl font-bold tabular-nums text-slate-900 sm:text-3xl dark:text-white">
                  {categories.length}
                </p>
                <p className="mt-1 text-xs font-medium text-slate-600 sm:text-sm dark:text-slate-400">
                  Core disciplines
                </p>
              </div>
              <div>
                <p className="font-mono text-2xl font-bold tabular-nums text-slate-900 sm:text-3xl dark:text-white">
                  {totalLessons}
                </p>
                <p className="mt-1 text-xs font-medium text-slate-600 sm:text-sm dark:text-slate-400">
                  Structured lessons
                </p>
              </div>
              <div>
                <p className="font-mono text-2xl font-bold tabular-nums text-slate-900 sm:text-3xl dark:text-white">
                  {totalEnrollments}
                </p>
                <p className="mt-1 text-xs font-medium text-slate-600 sm:text-sm dark:text-slate-400">
                  Active enrollments
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Featured Courses */}
      <FeaturedCourses courses={featuredCourses} onSelect={handleSelectCourse} />

      {/* Full Course Catalog */}
      <section
        id="courses"
        className="border-t border-slate-200/80 bg-slate-50/70 py-14 sm:py-16 dark:border-slate-800/80 dark:bg-[#0B1120]"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-xs font-semibold tracking-wide text-blue-700 dark:text-blue-400">
                Course Catalog
              </p>
              <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                Explore all courses
              </h2>
            </div>

            {!isLoading && !error && (
              <p className="text-sm font-medium tabular-nums text-slate-600 dark:text-slate-400">
                Showing <span className="text-slate-900 dark:text-white">{courses.length}</span>{' '}
                {courses.length === 1 ? 'course' : 'courses'}
              </p>
            )}
          </div>

          {/* Interactive Filter Toolbar */}
          <div className="mt-8 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              {/* Category Segmented Tabs */}
              <div
                className="flex flex-wrap items-center gap-1.5"
                role="tablist"
                aria-label="Filter courses by category"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === 'All'}
                  onClick={() => setSelectedCategory('All')}
                  className={`whitespace-nowrap shrink-0 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors sm:text-sm ${
                    selectedCategory === 'All'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  All
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.name}
                    type="button"
                    role="tab"
                    aria-selected={selectedCategory === cat.name}
                    onClick={() => setSelectedCategory(cat.name)}
                    className={`whitespace-nowrap shrink-0 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors sm:text-sm ${
                      selectedCategory === cat.name
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>

              {/* Difficulty Select & Clear Button */}
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="level-filter"
                    className="whitespace-nowrap text-xs font-medium text-slate-600 dark:text-slate-400"
                  >
                    Level
                  </label>
                  <select
                    id="level-filter"
                    value={selectedLevel}
                    onChange={(event) => setSelectedLevel(event.target.value)}
                    className="h-10 rounded-lg border border-slate-300 bg-white px-3 pr-8 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {LEVEL_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    Reset
                  </button>
                )}
              </div>
            </div>

            {/* Catalog Search Input */}
            <div className="relative">
              <label htmlFor="catalog-search" className="sr-only">
                Filter course catalog by keyword
              </label>
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="catalog-search"
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Filter by course title, topic, or instructor..."
                className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-800/70 dark:text-white dark:placeholder:text-slate-500 dark:focus:border-blue-500 dark:focus:bg-slate-900"
              />
            </div>
          </div>

          {/* Course Grid States */}
          <div className="mt-8">
            {isLoading && <CourseSkeleton count={6} />}
            {!isLoading && error && <ErrorState message={error} onRetry={refetch} />}
            {!isLoading && !error && courses.length === 0 && (
              <EmptyState onReset={handleResetFilters} />
            )}
            {!isLoading && !error && courses.length > 0 && (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {courses.map((course) => (
                  <CourseCard key={course.id} course={course} onSelect={handleSelectCourse} />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Learning Paths / Value Section */}
      <section
        id="paths"
        className="border-t border-slate-200/80 bg-white py-16 dark:border-slate-800/80 dark:bg-[#0D1528]"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-violet-700 dark:text-violet-400">
              Built for Steady Growth
            </p>
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              A focused curriculum structure from day one
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
            <div className="border-t border-slate-200 pt-6 dark:border-slate-700">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-400">
                <Layers className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
                01. Sequenced Lessons
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Every course is organized into ordered, focused lessons enforced directly at the
                database layer so prerequisites never drift out of sequence.
              </p>
            </div>

            <div className="border-t border-slate-200 pt-6 dark:border-slate-700">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-50 text-violet-700 dark:bg-violet-950/70 dark:text-violet-400">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
                02. Production Foundations
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Curriculum tracks emphasize real-world engineering standards including security
                headers, relational integrity, environment safety, and edge deployments.
              </p>
            </div>

            <div className="border-t border-slate-200 pt-6 dark:border-slate-700">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-50 text-sky-700 dark:bg-sky-950/70 dark:text-sky-400">
                <BookMarked className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
                03. Tracked Progress
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Enrollments connect learners to courses with strict completion validation between
                0% and 100%, ready for rich student dashboards as the platform expands.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* About Strip */}
      <section
        id="about"
        className="border-t border-slate-200/80 bg-slate-50 py-14 dark:border-slate-800/80 dark:bg-[#0B1120]"
      >
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:px-6 md:flex-row md:items-center lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
              Ready to explore your next discipline?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-[15px] dark:text-slate-400">
              Select any course in the catalog to inspect the full lesson outline, difficulty
              level, instructor, and enrollment overview.
            </p>
          </div>
          <a
            href="#courses"
            className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:bg-blue-600 dark:hover:bg-blue-500 dark:focus-visible:ring-offset-slate-950"
          >
            Browse Catalog
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </section>

      {/* Live Course Detail Modal */}
      <CourseDetailModal
        course={activeCourse}
        onClose={() => setActiveCourse(null)}
        onNavigate={onNavigate}
        onEnrolled={refetch}
      />
    </>
  );
}
