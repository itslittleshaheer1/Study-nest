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
npm run db:migrate:deploy   # Applies backend/prisma/migrations/20261228000000_init/migration.sql
npm run db:seed             # Idempotently seeds 2 instructors, 6 students, 6 courses, 25 lessons, 14 enrollments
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

Base URL: `http://localhost:3000/api`

| Method | Endpoint | Query Parameters | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | — | Returns API health and database connectivity status (`200` or `503`). |
| `GET` | `/api/courses` | `search`, `category`, `level` | Lists courses with public instructor details, lesson count, and enrollment count. |
| `GET` | `/api/courses/:slug` | — | Returns full course details and ordered lessons (`order ASC`) for a valid kebab-case slug. |
| `GET` | `/api/categories` | — | Lists unique categories with course counts. |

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

## Documentation

- [Architecture & Database Design](docs/ARCHITECTURE.md)
