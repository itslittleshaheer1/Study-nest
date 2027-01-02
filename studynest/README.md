# StudyNest

**Learn. Grow. Succeed.**

StudyNest is a full-stack educational course discovery platform built with React, TypeScript, Vite, Tailwind CSS, Express.js, Prisma ORM, and PostgreSQL (with first-class Supabase and Cloudflare Pages deployment support).

![StudyNest Homepage](docs/screenshots/homepage.png)

## Features

- Responsive course discovery homepage with custom SVG branding and bespoke lightweight course artwork
- Light and dark mode with accessible contrast and persisted preference
- Live backend search across course titles, descriptions, categories, and instructors
- Interactive category filtering and difficulty level filtering (`BEGINNER`, `INTERMEDIATE`, `ADVANCED`)
- Course detail modal fetching ordered lesson syllabi dynamically from `/api/courses/:slug`
- Loading skeletons, empty filter states, and clear error recovery UI
- Normalized PostgreSQL schema with foreign keys, composite unique constraints, indexes, and `CHECK` validation
- Repeatable database seed script with `bcrypt`-hashed passwords for fictional users
- Completely open-source and self-contained with zero proprietary AI dependencies

## Technology Stack

- **Frontend**: React, TypeScript, Vite, Tailwind CSS, Lucide Icons
- **Backend**: Node.js, Express.js, Helmet, CORS, Zod
- **Database & ORM**: PostgreSQL (local or Supabase), Prisma ORM (`url` + `directUrl`)
- **Security**: `bcryptjs` password hashing, strict field projections, security headers, CORS allowlist
- **Tooling**: ESLint (flat config), Prettier, `node:test`, Docker, Render Blueprint, Cloudflare Pages config

## Project Structure

```text
studynest/
├── frontend/                 # React + Vite SPA (Cloudflare Pages ready)
│   ├── public/               # _redirects, _headers, favicon.svg
│   └── src/                  # components, pages, layouts, services, hooks, types, styles
├── backend/                  # Express + Prisma REST API (Render/Railway/Docker ready)
│   ├── prisma/               # schema.prisma, migrations/, seed-data.ts, seed.ts
│   └── src/                  # controllers, routes, services, middleware, config, server.ts
├── docs/
│   ├── ARCHITECTURE.md       # System design, ER diagram, indexing & security notes
│   └── screenshots/          # Application screenshots
├── .env.example              # Environment variable template (no real secrets)
├── .gitignore
├── .prettierrc
├── eslint.config.js
├── package.json              # Root scripts for install, dev, build, lint, format, db
└── README.md
```

## Prerequisites

- **Node.js** `>= 20.0.0`
- **npm** `>= 10.0.0`
- **PostgreSQL** `>= 14` (local installation, Docker container, or a free [Supabase](https://supabase.com) PostgreSQL project)

## Quick Start

### 1. Install Dependencies

From the `studynest/` directory:

```bash
npm install
```

### 2. Configure Environment Variables

Copy the template and update it with your database credentials:

```bash
cp .env.example .env
cp .env.example backend/.env
```

For **local PostgreSQL**:

```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/studynest"
DIRECT_URL="postgresql://USER:PASSWORD@localhost:5432/studynest"
AUTH_SECRET="replace-with-secure-secret"
APP_URL="http://localhost:5173"
PORT=3000
NODE_ENV="development"
VITE_API_URL="http://localhost:3000/api"
```

For **Supabase PostgreSQL**:

1. Open your Supabase project → **Connect** (or **Project Settings → Database**).
2. Set `DATABASE_URL` to the **Transaction pooler** URI (port `6543`, with `?pgbouncer=true&sslmode=require`).
3. Set `DIRECT_URL` to the **Session pooler / Direct** URI (port `5432`, with `?sslmode=require`).

> **Note:** Never commit `.env` files or real credentials to Git.

### 3. Validate, Migrate & Seed the Database

```bash
npm run db:validate
npm run db:generate
npm run db:migrate:deploy   # Applies all Prisma migrations (init + course status)
npm run db:seed             # Idempotently seeds 2 instructors, 6 students, 8 courses (6 published, 2 drafts), 29 lessons, 14 enrollments
```

During active schema development against a local database, you can also run `npm run db:migrate` (`prisma migrate dev`).

#### Seeded Fictional Accounts

All seeded accounts share the configurable `SEED_DEFAULT_PASSWORD` environment variable (default local seed value in `backend/prisma/seed.ts`: `StudyNestDemo#2026`). Passwords are always hashed with `bcryptjs` before insertion.

- **Instructors**: `maya.chen@studynest.edu`, `devon.brooks@studynest.edu`
- **Students**: `aria.patel@example.edu`, `liam.oconnor@example.edu`, `sofia.morales@example.edu`, `noah.takahashi@example.edu`, `zara.almansoor@example.edu`, `ethan.kowalski@example.edu`

### 4. Start Development Servers

Run both backend API (`http://localhost:3000`) and frontend (`http://localhost:5173`):

```bash
npm run dev
```

Or run them individually:

```bash
npm run dev:backend
npm run dev:frontend
```

### 5. Quality Checks & Production Build

```bash
npm run lint
npm run format:check
npm run typecheck
npm run test
npm run build
```

## API Documentation

Full endpoint specs, role requirements, validation rules, and concrete request/response examples are documented in **[docs/API.md](docs/API.md)**.

Base URL: `http://localhost:3000/api`

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Returns API health and database connectivity status (`200` or `503`). |
| `GET` | `/api/courses` | Public (optional auth) | Lists `PUBLISHED` courses filtered by `search`, `category`, and `level`. |
| `GET` | `/api/courses/:slug` | Public (optional auth) | Course detail & ordered lessons (titles only for non-enrolled visitors; `404` for unauthorized drafts). |
| `GET` | `/api/categories` | Public | Lists unique categories with `PUBLISHED` course counts. |
| `POST` | `/api/auth/register` | Public (rate-limited) | Registers a new `STUDENT` or `INSTRUCTOR` account with bcrypt-hashed password. |
| `POST` | `/api/auth/login` | Public (rate-limited) | Verifies credentials and returns a short-lived signed Bearer session token. |
| `POST` | `/api/auth/logout` | Authenticated | Revokes the active session token's `jti` on the server. |
| `GET` | `/api/auth/me` | Authenticated | Returns the signed-in user's safe profile (never `passwordHash`). |
| `GET` | `/api/student/enrollments` | `STUDENT` only | Lists the authenticated student's own enrollments and progress. |
| `POST` | `/api/student/enrollments` | `STUDENT` only | Enrolls the authenticated student in a `PUBLISHED` course (`409` duplicate, `404` draft). |
| `PATCH` | `/api/student/enrollments/:courseId` | `STUDENT` only | Updates completion progress (`0–100` integer) for an owned enrollment. |
| `GET` | `/api/instructor/courses` | `INSTRUCTOR` / `ADMIN` | Lists own courses (drafts + published) or all courses for `ADMIN`. |
| `POST` | `/api/instructor/courses` | `INSTRUCTOR` / `ADMIN` | Creates a new `DRAFT` course owned strictly by the signed-in instructor. |
| `PATCH` | `/api/instructor/courses/:id` | Owner / `ADMIN` | Updates validated course details (`title` 5–100 chars, `price >= 0`, etc.). |
| `PATCH` | `/api/instructor/courses/:id/publish` | Owner / `ADMIN` | Toggles course status between `DRAFT` and `PUBLISHED`. |
| `DELETE` | `/api/instructor/courses/:id` | Owner / `ADMIN` | Deletes a course and cascades lessons/enrollments. |
| `GET` | `/api/instructor/courses/:courseId/lessons` | Owner / `ADMIN` | Lists full ordered lessons inside a course. |
| `POST` | `/api/instructor/courses/:courseId/lessons` | Owner / `ADMIN` | Adds a validated lesson (`http/https` video URL). |
| `PATCH` | `/api/instructor/courses/:courseId/lessons/reorder` | Owner / `ADMIN` | Atomically reorders lessons inside a transaction. |
| `PATCH` | `/api/instructor/courses/:courseId/lessons/:lessonId` | Owner / `ADMIN` | Updates an existing lesson. |
| `DELETE` | `/api/instructor/courses/:courseId/lessons/:lessonId` | Owner / `ADMIN` | Deletes a lesson and re-normalizes remaining order values. |

### Example Request

```bash
curl "http://localhost:3000/api/courses?category=Cybersecurity&level=INTERMEDIATE"
```

### Example Response

```json
{
  "data": [
    {
      "id": "cm...",
      "title": "Applied Network Cybersecurity",
      "slug": "applied-network-cybersecurity",
      "description": "Inspect real-world packet flows...",
      "category": "Cybersecurity",
      "level": "INTERMEDIATE",
      "price": 89,
      "instructor": {
        "id": "cm...",
        "name": "Devon Brooks",
        "role": "INSTRUCTOR"
      },
      "lessonCount": 4,
      "enrollmentCount": 2,
      "createdAt": "2026-12-28T00:00:00.000Z",
      "updatedAt": "2026-12-28T00:00:00.000Z"
    }
  ],
  "meta": {
    "total": 1,
    "filters": {
      "search": null,
      "category": "Cybersecurity",
      "level": "INTERMEDIATE"
    }
  }
}
```

> Public API responses never expose `passwordHash` or private user email addresses.

## Deployment

### Important Architecture Note

**Cloudflare Pages hosts static frontend assets only** — it cannot run a long-lived Express.js Node server directly. Deploy the frontend, backend, and database as three connected services:

1. **Database — Supabase PostgreSQL**
   - Create a Supabase project and run migrations once from your machine or CI:
     ```bash
     DATABASE_URL="<POOLER_URL>" DIRECT_URL="<DIRECT_URL>" npm run db:migrate:deploy
     DATABASE_URL="<POOLER_URL>" DIRECT_URL="<DIRECT_URL>" npm run db:seed
     ```
2. **Backend API — Render / Railway / Fly.io**
   - Deploy `studynest/backend/` using the included `backend/render.yaml` or `backend/Dockerfile`.
   - Configure environment variables: `NODE_ENV=production`, `PORT=3000`, `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET`, and `APP_URL=https://your-app.pages.dev`.
   - Verify `GET https://your-api-url/api/health` returns `{"status":"ok","database":"connected"}`.
3. **Frontend — Cloudflare Pages**
   - Connect your GitHub repository in Cloudflare Pages with:
     - **Root directory**: `frontend`
     - **Build command**: `npm run build`
     - **Build output directory**: `dist`
     - **Environment variable**: `VITE_API_URL=https://your-api-url/api`
   - Included files `frontend/public/_redirects` and `frontend/public/_headers` automatically enable SPA routing and security headers.

## Recommended Git Commit History

When initializing your Git repository, create clean, meaningful commits matching each milestone:

```bash
git init
git add .gitignore .prettierrc eslint.config.js package.json .env.example
git commit -m "chore: initialize StudyNest monorepo"

git add docs/ARCHITECTURE.md
git commit -m "docs: add architecture and database design"

git add backend/prisma/schema.prisma backend/prisma/migrations/
git commit -m "feat: implement Prisma schema and migrations"

git add backend/
git commit -m "feat: add seed data and course API"

git add frontend/
git commit -m "feat: build responsive course discovery homepage"

git add README.md docs/screenshots/
git commit -m "docs: add setup instructions and screenshots"
```

## Recommended Day 3 Git Commits

```bash
git add backend/prisma/schema.prisma backend/prisma/migrations/ backend/prisma/seed-data.ts backend/prisma/seed.ts
git commit -m "feat: add CourseStatus enum, migration, and draft seed courses"

git add backend/src/services/accessPolicy.ts backend/src/middleware/
git commit -m "feat: tighten validation schemas and add optionalAuth middleware"

git add backend/src/services/ backend/src/controllers/ backend/src/routes/
git commit -m "feat: implement ownership-checked course and lesson CRUD API"

git add frontend/src/
git commit -m "feat: build lesson manager, edit forms, and public course detail page"

git add docs/API.md README.md backend/src/__tests__/courseManagement.test.ts
git commit -m "docs: document complete REST API and add Day 3 unit tests"
```

## Documentation

- [REST API Contract](docs/API.md)
- [Architecture & Database Design](docs/ARCHITECTURE.md)
