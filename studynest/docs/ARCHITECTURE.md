# StudyNest — System Architecture

## Product Overview

StudyNest is a full-stack educational course discovery platform built with a clean separation between its single-page frontend, RESTful backend API, and relational PostgreSQL database. Learners can browse featured curricula, search courses by keyword or instructor, filter by discipline and difficulty level, and inspect ordered lesson syllabi in either light or dark mode. Every piece of course, lesson, instructor, and enrollment data is served dynamically from PostgreSQL through Prisma ORM with strict field projections so sensitive account fields are never exposed. The repository is organized as an independent monorepo designed for edge frontend hosting on Cloudflare Pages, containerized Node.js API hosting on platforms such as Render or Railway, and managed PostgreSQL compatibility with Supabase.

## Architecture Flow

```text
User
  ↓
React Frontend (Vite + TypeScript + Tailwind CSS on Cloudflare Pages)
  ↓  HTTPS / JSON (CORS allowlisted)
Express REST API (Node.js + Helmet + Zod validation)
  ↓  Parameterized queries
Prisma ORM (Type-safe client + directUrl migrations)
  ↓  Pooled TLS connection
PostgreSQL Database (Local PostgreSQL or Supabase)
```

## Technology Stack & Rationale

| Layer | Technology | Why It Was Chosen |
| --- | --- | --- |
| Frontend UI | React + TypeScript | Component-based architecture with compile-time type safety across API contracts and UI props. |
| Build Tool | Vite | Fast local dev server, optimized static production bundles, and zero-config compatibility with Cloudflare Pages. |
| Styling | Tailwind CSS v4 | Utility-first styling, consistent responsive spacing, and class-based light/dark mode (`@custom-variant dark`). |
| Backend API | Node.js + Express.js | Lightweight, well-understood HTTP server ideal for clean controller/service layering and REST APIs. |
| Validation | Zod | Runtime schema validation for environment variables, query parameters, and URL slugs with inferred TypeScript types. |
| ORM | Prisma ORM | Declarative schema modeling, reproducible SQL migrations, safe parameterized queries, and native `directUrl` support for Supabase pooling. |
| Database | PostgreSQL (Supabase-ready) | Strong ACID guarantees, composite unique constraints, foreign keys, `DECIMAL` pricing precision, and native `CHECK` constraints. |
| Password Security | Bcrypt (`bcryptjs`) | Adaptive salted hashing for stored user credentials with cross-platform pure JavaScript compatibility. |
| Code Quality | ESLint + Prettier | Automated consistency for formatting, hooks hygiene, unused variables, and TypeScript strictness across workspaces. |

## Frontend Architecture

The frontend lives in `studynest/frontend/` and builds into a pure static bundle (`dist/`), which is deployable directly to Cloudflare Pages.

- **Layouts (`src/layouts/`)**: `MainLayout.tsx` encapsulates the three-zone navigation bar, responsive mobile drawer, light/dark theme switch, and footer.
- **Pages (`src/pages/`)**: `HomePage.tsx` coordinates hero search, dynamic catalog metrics, featured tracks, category/level filtering, and the course detail dialog.
- **Components (`src/components/`)**: Focused, accessible UI modules including `StudyNestLogo`, `CourseThumbnail` (original lightweight inline SVG artwork), `CourseCard`, `FeaturedCourses`, `CourseDetailModal`, `CourseSkeleton`, `EmptyState`, and `ErrorState`.
- **Services (`src/services/api.ts`)**: Single API gateway reading `VITE_API_URL` (defaulting to `/api` via Vite dev proxy). Contains **zero** hardcoded course arrays.
- **Hooks (`src/hooks/`)**: `useCourses` handles abortable fetches and state transitions, `useDebounce` throttles live search requests, and `useTheme` manages class-based dark mode synced to `localStorage`.
- **Utilities (`src/utils/formatters.ts`)**: Pure, unit-tested helpers for currency formatting, difficulty labels, query string building, and safe HTTP/HTTPS URL checks.

## Backend Architecture

The backend lives in `studynest/backend/` and runs as a standalone Node.js process suitable for Docker, Render, Railway, or Fly.io.

- **Configuration (`src/config/`)**: `env.ts` validates required environment variables at startup via Zod. `prisma.ts` exports a singleton `PrismaClient` instance with clean shutdown handling.
- **Middleware (`src/middleware/`)**: `validateQuery.ts` sanitizes search, category, level, slug, and progress bounds. `errorHandler.ts` maps `AppError`, `ZodError`, and Prisma error codes (`P2002`, `P2025`) to consistent HTTP status codes (`400`, `403`, `404`, `409`, `500`, `503`) without leaking secrets or stack traces.
- **Routes (`src/routes/`)**: Thin declarative route bindings for `/api/health`, `/api/courses`, `/api/courses/:slug`, and `/api/categories`.
- **Controllers (`src/controllers/`)**: Parse HTTP inputs, invoke services, and format JSON payloads (`{ data, meta }`).
- **Services (`src/services/courseService.ts`)**: Execute parameterized Prisma queries with explicit `select` projections so `passwordHash` and private emails are never queried or returned in public endpoints.
- **Security Layer (`src/app.ts`)**: Disables `x-powered-by`, attaches `helmet` security headers, enforces an explicit CORS origin allowlist derived from `APP_URL`, and limits JSON body sizes to `100kb`.

## Database Architecture

### Entity Relationship Diagram

```mermaid
erDiagram
    USER ||--o{ COURSE : "teaches (instructorId)"
    USER ||--o{ ENROLLMENT : "enrolls (studentId)"
    COURSE ||--o{ LESSON : "contains (courseId)"
    COURSE ||--o{ ENROLLMENT : "tracks (courseId)"

    USER {
        String id PK "cuid"
        String name
        String email UK "unique"
        String passwordHash "bcrypt hash"
        Role role "STUDENT | INSTRUCTOR | ADMIN"
        DateTime createdAt
        DateTime updatedAt
    }

    COURSE {
        String id PK "cuid"
        String title
        String slug UK "unique"
        String description
        String category
        DifficultyLevel level "BEGINNER | INTERMEDIATE | ADVANCED"
        Decimal price "DECIMAL(10,2), >= 0"
        String instructorId FK "User.id (ON DELETE RESTRICT)"
        DateTime createdAt
        DateTime updatedAt
    }

    LESSON {
        String id PK "cuid"
        String title
        String content
        String videoUrl
        Int order "unique per course, >= 1"
        String courseId FK "Course.id (ON DELETE CASCADE)"
        DateTime createdAt
    }

    ENROLLMENT {
        String id PK "cuid"
        String studentId FK "User.id (ON DELETE CASCADE)"
        String courseId FK "Course.id (ON DELETE CASCADE)"
        DateTime enrolledAt
        Int progressPercentage "0..100 CHECK constraint"
    }
```

### Entity Relationship Explanation

1. **User ↔ Course (One-to-Many)**: An instructor (`User` with role `INSTRUCTOR`) can author many courses via `Course.instructorId`.
2. **Course ↔ Lesson (One-to-Many)**: Each course owns an ordered sequence of lessons linked via `Lesson.courseId`.
3. **User ↔ Course via Enrollment (Many-to-Many)**: Students enroll in multiple courses, and each course tracks multiple students through the `Enrollment` join table storing `enrolledAt` and `progressPercentage`.

### Constraints, Deletion Policies & Indexing Decisions

| Model | Constraint / Index | Purpose |
| --- | --- | --- |
| `User` | `UNIQUE(email)` | Guarantees unique account identities and fast authentication lookups. |
| `User` | `INDEX(role)` | Speeds up filtering by `STUDENT`, `INSTRUCTOR`, or `ADMIN`. |
| `Course` | `UNIQUE(slug)` | Supports clean SEO-friendly `/api/courses/:slug` lookups. |
| `Course` | `CHECK(price >= 0)` | Prevents invalid negative course pricing at the database layer. |
| `Course` | `FK instructorId -> ON DELETE RESTRICT` | Protects catalog integrity by preventing accidental deletion of instructors with active courses. |
| `Course` | `INDEX(category)`, `INDEX(level)`, `INDEX(category, level)` | Optimizes catalog filter queries individually and when combined. |
| `Course` | `INDEX(instructorId)`, `INDEX(createdAt)` | Supports foreign-key joins and deterministic catalog ordering. |
| `Lesson` | `UNIQUE(courseId, order)` | Guarantees no two lessons inside the same course share the same sequence number. |
| `Lesson` | `CHECK(order >= 1)` | Enforces 1-based positive lesson ordering. |
| `Lesson` | `FK courseId -> ON DELETE CASCADE` | Automatically removes orphaned lessons when a course is deleted. |
| `Enrollment` | `UNIQUE(studentId, courseId)` | Prevents duplicate enrollments by the same student in the same course. |
| `Enrollment` | `CHECK(progressPercentage BETWEEN 0 AND 100)` | Enforces valid completion percentages directly in PostgreSQL, mirrored by API validation. |
| `Enrollment` | `FK studentId/courseId -> ON DELETE CASCADE` | Keeps the join table clean when either a student or course record is removed. |

### Supabase PostgreSQL Compatibility

The Prisma datasource declares both `url` (`DATABASE_URL`) and `directUrl` (`DIRECT_URL`):
- **`DATABASE_URL`**: Uses the Supabase Transaction Pooler (port `6543` with `?pgbouncer=true&sslmode=require`) for high-concurrency runtime API queries.
- **`DIRECT_URL`**: Uses the Supabase Session/Direct connection (port `5432` with `?sslmode=require`) for Prisma Migrate DDL operations that require session-level locking.

For local PostgreSQL, both variables simply point to `postgresql://USER:PASSWORD@localhost:5432/studynest`.

## Security Considerations

- **No Secrets in Source Control**: `.env.example` contains placeholders only; `.gitignore` blocks all real `.env` files, keys, and credentials. `AUTH_SECRET` falls back to a runtime `crypto.randomBytes(32)` key in memory when unset during development.
- **Credential Hashing**: Registration and seed scripts hash passwords with `bcryptjs` (cost factor 10). Login performs a dummy bcrypt check for unknown emails to reduce user-enumeration timing signals. Plaintext passwords are never stored or logged.
- **Session Handling & Revocation**: Authentication issues short-lived HMAC-SHA256 signed `Authorization: Bearer` tokens verified with `crypto.timingSafeEqual`. Tokens are stored strictly in React memory (never `localStorage` or `sessionStorage`) to limit XSS exposure, and `POST /api/auth/logout` revokes the token's `jti` immediately on the server.
- **Role-Based Access Control (RBAC)**: Self-registration accepts only `STUDENT` or `INSTRUCTOR` (never `ADMIN`). Backend routes enforce `requireAuth` and `requireRole` plus resource-ownership checks (`studentId === req.user.id` for enrollments and `instructorId === req.user.id` for course creation/deletion). Frontend routes mirror this via `ProtectedView`.
- **Rate Limiting**: `POST /api/auth/register` and `POST /api/auth/login` apply per-IP rate limiting (`429 RATE_LIMITED`) to curb brute-force attempts.
- **Safe API Projections**: Public endpoints strictly project `id`, `name`, and `role` on instructors—`passwordHash` and private emails are never returned.
- **SQL Injection Defense**: All database queries use Prisma's parameterized APIs.
- **Input & URL Validation**: Query parameters, auth payloads, and slugs are validated with Zod; frontend preview links reject non-`http:`/`https:` protocols before rendering `href` attributes.
- **HTTP Hardening**: `helmet` sets defensive headers on the API, `frontend/public/_headers` sets security headers on Cloudflare Pages, and CORS permits only configured origins in `APP_URL` with `Authorization` header support.

## Future Scalability

- **Authentication & RBAC**: Add JWT/session authentication (using `AUTH_SECRET`) and protected endpoints for student enrollment creation and lesson progress updates (`PATCH /api/enrollments/:courseId/progress`).
- **Full-Text Search**: Migrate `ILIKE` search queries to PostgreSQL `tsvector` + GIN indexes as the catalog grows beyond thousands of courses.
- **Pagination**: Add cursor-based pagination (`cursor`, `limit`) to `GET /api/courses` to maintain consistent latency at scale.
- **Caching & Media**: Cache public category counts and course detail responses at the edge or via Redis, and store course video assets on object storage/CDN signed URLs.

## Folder Organization

```text
studynest/
├── frontend/
│   ├── public/               # Cloudflare _redirects, _headers, favicon.svg
│   ├── src/
│   │   ├── components/       # UI cards, SVG artwork, modal, skeletons, states
│   │   ├── hooks/            # useCourses, useDebounce, useTheme
│   │   ├── layouts/          # MainLayout (navbar, mobile menu, footer)
│   │   ├── pages/            # HomePage
│   │   ├── services/         # REST API client (VITE_API_URL)
│   │   ├── styles/           # Tailwind v4 global styles & dark variant
│   │   ├── types/            # Domain TypeScript interfaces
│   │   ├── utils/            # Pure formatters & unit tests
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── wrangler.toml
├── backend/
│   ├── prisma/
│   │   ├── migrations/       # Real PostgreSQL SQL migrations + lock file
│   │   ├── schema.prisma     # Prisma schema (Supabase-ready)
│   │   ├── seed-data.ts      # Canonical fictional dataset
│   │   └── seed.ts           # Repeatable bcrypt-hashed seed script
│   ├── src/
│   │   ├── __tests__/        # Unit tests for validation & bounds
│   │   ├── config/           # Env validation & Prisma singleton
│   │   ├── controllers/      # HTTP request handlers
│   │   ├── middleware/       # Zod validation & centralized error handler
│   │   ├── routes/           # Express route definitions
│   │   ├── services/         # Prisma data queries & DTO formatting
│   │   ├── app.ts            # Express app factory (Helmet + CORS)
│   │   └── server.ts         # Server bootstrap & graceful shutdown
│   ├── Dockerfile
│   ├── package.json
│   ├── render.yaml
│   └── tsconfig.json
├── docs/
│   ├── ARCHITECTURE.md
│   └── screenshots/
├── .env.example
├── .gitignore
├── .prettierrc
├── eslint.config.js
├── package.json
└── README.md
```
