# StudyNest REST API Documentation

Complete contract for the StudyNest backend API, covering authentication, public catalog discovery, course & lesson management, ownership enforcement, and response formats.

---

## Base URL & Authentication

- **Local Development:** `http://localhost:4000/api` (proxied at `/api` by Vite during frontend development)
- **Authentication Header:** Protected endpoints expect an HMAC-SHA256 Bearer token returned by `/auth/register` or `/auth/login`:

```http
Authorization: Bearer <token>
Content-Type: application/json
```

Tokens are short-lived (default `7200` seconds), signed with `AUTH_SECRET`, and revoked server-side on `POST /auth/logout`.

### Roles

| Role | Access Summary |
| --- | --- |
| Guest | Reads `PUBLISHED` courses & categories. On course detail, sees lesson **titles only**. |
| `STUDENT` | All guest reads, manages own enrollments & progress, views full lesson content **only** for courses they are enrolled in. Receives `403` on any course/lesson write. |
| `INSTRUCTOR` | Creates courses (saved as `DRAFT`), manages, publishes/unpublishes, deletes, and edits lessons **only** on courses they own. Receives `403` on another instructor's course. |
| `ADMIN` | Full read/write management across all courses (including drafts) and lessons. |

---

## Standard Response Shapes

### Success — Single Resource

```json
{
  "data": { ... }
}
```

### Success — Collection

```json
{
  "data": [ ... ],
  "meta": {
    "total": 6
  }
}
```

### Error

Internal database errors and stack traces are never returned to clients.

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request parameters.",
    "details": [
      { "field": "title", "message": "Course title must be at least 5 characters." }
    ]
  }
}
```

### HTTP Status Codes

| Code | Meaning |
| --- | --- |
| `200` | Request succeeded |
| `201` | Resource created |
| `400` | Validation error (`VALIDATION_ERROR`) or malformed JSON (`INVALID_JSON`) |
| `401` | Missing, expired, invalid, or revoked Bearer token (`UNAUTHORIZED` / `INVALID_SESSION`) |
| `403` | Authenticated user lacks required role or ownership (`FORBIDDEN`) |
| `404` | Resource not found, or unpublished draft accessed by unauthorized user (`COURSE_NOT_FOUND` / `LESSON_NOT_FOUND` / `NOT_FOUND`) |
| `409` | Unique constraint conflict (`EMAIL_EXISTS` / `ALREADY_ENROLLED` / `CONFLICT`) |
| `429` | Auth rate limit exceeded |
| `500` | Sanitized unexpected server error |
| `503` | Database temporarily unavailable |

---

## Health Endpoint

### `GET /health`
- **Role:** Public
- **Request fields:** None

**Example Response (`200`):**
```json
{
  "status": "ok",
  "service": "studynest-api",
  "database": "connected",
  "timestamp": "2027-01-02T10:00:00.000Z"
}
```

---

## Authentication Endpoints

### `POST /auth/register`
- **Role:** Public (self-registration allows only `STUDENT` or `INSTRUCTOR`; `ADMIN` cannot be self-assigned)
- **Request fields:**
  - `name` (string, required, 2–80 chars)
  - `email` (string, required, valid email, max 160 chars)
  - `password` (string, required, 8–128 chars, ≥1 letter and ≥1 number)
  - `role` (`"STUDENT"` | `"INSTRUCTOR"`, required)

**Example Request:**
```json
{
  "name": "Jordan Lee",
  "email": "jordan.lee@example.edu",
  "password": "StrongPassword123",
  "role": "INSTRUCTOR"
}
```

**Example Response (`201`):**
```json
{
  "data": {
    "user": {
      "id": "clx1user001",
      "name": "Jordan Lee",
      "email": "jordan.lee@example.edu",
      "role": "INSTRUCTOR",
      "createdAt": "2027-01-02T10:00:00.000Z"
    },
    "token": "<jwt-token>",
    "expiresAt": "2027-01-02T12:00:00.000Z"
  }
}
```

### `POST /auth/login`
- **Role:** Public
- **Request fields:** `email` (string, required), `password` (string, required)

**Example Request:**
```json
{
  "email": "maya.chen@studynest.edu",
  "password": "<seed-password>"
}
```

**Example Response (`200`):**
```json
{
  "data": {
    "user": {
      "id": "instructor-1",
      "name": "Dr. Maya Chen",
      "email": "maya.chen@studynest.edu",
      "role": "INSTRUCTOR",
      "createdAt": "2026-01-15T09:00:00.000Z"
    },
    "token": "<jwt-token>",
    "expiresAt": "2027-01-02T12:00:00.000Z"
  }
}
```

### `POST /auth/logout`
- **Role:** Authenticated (`STUDENT`, `INSTRUCTOR`, `ADMIN`)
- **Request fields:** None (revokes the caller's token `jti`)

**Example Response (`200`):**
```json
{
  "data": {
    "loggedOut": true
  }
}
```

### `GET /auth/me`
- **Role:** Authenticated (`STUDENT`, `INSTRUCTOR`, `ADMIN`)
- **Request fields:** None

**Example Response (`200`):**
```json
{
  "data": {
    "user": {
      "id": "instructor-1",
      "name": "Dr. Maya Chen",
      "email": "maya.chen@studynest.edu",
      "role": "INSTRUCTOR",
      "createdAt": "2026-01-15T09:00:00.000Z"
    }
  }
}
```

---

## Public Catalog Endpoints

### `GET /categories`
- **Role:** Public (counts `PUBLISHED` courses only)
- **Request fields:** None

**Example Response (`200`):**
```json
{
  "data": [
    { "name": "Artificial Intelligence", "courseCount": 1 },
    { "name": "Cloud Computing", "courseCount": 1 },
    { "name": "Cybersecurity", "courseCount": 2 },
    { "name": "Web Development", "courseCount": 2 }
  ],
  "meta": { "total": 4 }
}
```

### `GET /courses`
- **Role:** Public (optional Bearer token)
- **Visibility:** Always returns `PUBLISHED` courses only for guests and students. Instructors/Admins may pass `?includeDrafts=true` to include their own drafts (or all drafts for `ADMIN`).
- **Query params:**
  - `search` (string, optional, max 120 chars)
  - `category` (string, optional, max 80 chars, `"All"` ignored)
  - `level` (`BEGINNER` | `INTERMEDIATE` | `ADVANCED` | `ALL`, optional)
  - `includeDrafts` (`"true"`, optional, ignored for guests/students)

**Example Request:**
```http
GET /api/courses?category=Cybersecurity&level=INTERMEDIATE
```

**Example Response (`200`):**
```json
{
  "data": [
    {
      "id": "preview-course-3",
      "title": "Applied Network Cybersecurity",
      "slug": "applied-network-cybersecurity",
      "description": "Inspect real-world packet flows, harden TLS and HTTP API boundaries...",
      "category": "Cybersecurity",
      "level": "INTERMEDIATE",
      "status": "PUBLISHED",
      "price": 89,
      "instructor": {
        "id": "instructor-2",
        "name": "Devon Brooks",
        "role": "INSTRUCTOR"
      },
      "lessonCount": 4,
      "enrollmentCount": 2,
      "createdAt": "2026-01-15T09:00:00.000Z",
      "updatedAt": "2026-01-15T09:00:00.000Z"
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

### `GET /courses/:slug`
- **Role:** Public (optional Bearer token)
- **Draft rule:** Returns `404 COURSE_NOT_FOUND` for `DRAFT` courses unless the caller is the owning `INSTRUCTOR` or `ADMIN`.
- **Lesson gating rule:** Returns lesson **titles only** (`contentLocked: true`, omitting `content` and `videoUrl`) for guests, non-enrolled students, and non-owning instructors. Full `content` and `videoUrl` are returned only to enrolled students, the owning instructor, or `ADMIN`.
- **Path params:** `slug` (lowercase alphanumeric + hyphens, min 2 chars)

**Example Request (Guest / Non-enrolled):**
```http
GET /api/courses/zero-trust-security-foundations
```

**Example Response (`200` — locked lessons):**
```json
{
  "data": {
    "id": "preview-course-4",
    "title": "Zero-Trust Security Foundations",
    "slug": "zero-trust-security-foundations",
    "description": "Learn identity-first access control, password hashing standards...",
    "category": "Cybersecurity",
    "level": "BEGINNER",
    "status": "PUBLISHED",
    "price": 59,
    "instructor": {
      "id": "instructor-2",
      "name": "Devon Brooks",
      "role": "INSTRUCTOR"
    },
    "lessonCount": 3,
    "enrollmentCount": 2,
    "isEnrolled": false,
    "canViewLessonContent": false,
    "createdAt": "2026-01-15T09:00:00.000Z",
    "updatedAt": "2026-01-15T09:00:00.000Z",
    "lessons": [
      {
        "id": "preview-lesson-4-1",
        "title": "Core Principles of Zero-Trust Architecture",
        "order": 1,
        "createdAt": "2026-01-15T09:00:00.000Z",
        "contentLocked": true
      }
    ]
  }
}
```

---

## Student Endpoints

### `GET /student/enrollments`
- **Role:** `STUDENT` (`403` for instructors/admins)
- **Request fields:** None

**Example Response (`200`):**
```json
{
  "data": [
    {
      "id": "preview-enr-1",
      "courseId": "preview-course-1",
      "enrolledAt": "2026-01-15T09:00:00.000Z",
      "progressPercentage": 80,
      "course": {
        "id": "preview-course-1",
        "title": "Modern Full-Stack Web Engineering",
        "slug": "modern-full-stack-web-engineering",
        "status": "PUBLISHED",
        "category": "Web Development",
        "level": "INTERMEDIATE",
        "price": 79,
        "instructor": { "id": "instructor-1", "name": "Dr. Maya Chen", "role": "INSTRUCTOR" },
        "lessonCount": 5,
        "enrollmentCount": 3
      }
    }
  ],
  "meta": { "total": 1 }
}
```

### `POST /student/enrollments`
- **Role:** `STUDENT` (only `PUBLISHED` courses may be enrolled; drafts return `404`)
- **Request fields:** `courseId` (string, required)

**Example Request:**
```json
{
  "courseId": "preview-course-3"
}
```

**Example Response (`201`):**
```json
{
  "data": {
    "id": "preview-enr-99",
    "courseId": "preview-course-3",
    "enrolledAt": "2027-01-02T10:05:00.000Z",
    "progressPercentage": 0,
    "course": { "id": "preview-course-3", "title": "Applied Network Cybersecurity", "status": "PUBLISHED" }
  }
}
```

### `PATCH /student/enrollments/:courseId`
- **Role:** `STUDENT`
- **Request fields:** `progressPercentage` (integer `0..100`, required)

**Example Request:**
```json
{
  "progressPercentage": 60
}
```

**Example Response (`200`):**
```json
{
  "data": {
    "courseId": "preview-course-3",
    "progressPercentage": 60
  }
}
```

---

## Instructor & Admin Course Management Endpoints

All endpoints below require `INSTRUCTOR` or `ADMIN`. Students receive `403 FORBIDDEN`. Instructors attempting to read/modify another instructor's course receive `403 FORBIDDEN`.

### `GET /instructor/courses`
- **Role:** `INSTRUCTOR` (own courses: drafts + published) or `ADMIN` (all courses)
- **Request fields:** None

**Example Response (`200`):**
```json
{
  "data": [
    {
      "id": "preview-course-7",
      "title": "PostgreSQL Performance & Indexing",
      "slug": "postgresql-performance-indexing",
      "description": "Analyze query plans with EXPLAIN, design composite B-tree and partial indexes...",
      "category": "Web Development",
      "level": "ADVANCED",
      "status": "DRAFT",
      "price": 89,
      "instructor": { "id": "instructor-1", "name": "Dr. Maya Chen", "role": "INSTRUCTOR" },
      "lessonCount": 2,
      "enrollmentCount": 0,
      "createdAt": "2026-01-15T09:00:00.000Z",
      "updatedAt": "2026-01-15T09:00:00.000Z"
    }
  ],
  "meta": { "total": 1 }
}
```

### `POST /instructor/courses`
- **Role:** `INSTRUCTOR` or `ADMIN` (new courses always start as `DRAFT`; `instructorId` is set server-side from the authenticated token)
- **Request fields:**
  - `title` (string, required, **5–100 chars**)
  - `description` (string, required, 20–1200 chars)
  - `category` (string, required, 2–60 chars)
  - `level` (`BEGINNER` | `INTERMEDIATE` | `ADVANCED`, required)
  - `price` (number, required, `0` to `9999.99`)

**Example Request:**
```json
{
  "title": "Kubernetes Operations Lab",
  "description": "Deploy resilient stateless and stateful workloads with zero-downtime rollouts.",
  "category": "Cloud Computing",
  "level": "INTERMEDIATE",
  "price": 74.5
}
```

**Example Response (`201`):**
```json
{
  "data": {
    "id": "preview-course-k8s",
    "title": "Kubernetes Operations Lab",
    "slug": "kubernetes-operations-lab",
    "description": "Deploy resilient stateless and stateful workloads with zero-downtime rollouts.",
    "category": "Cloud Computing",
    "level": "INTERMEDIATE",
    "status": "DRAFT",
    "price": 74.5,
    "instructor": { "id": "instructor-1", "name": "Dr. Maya Chen", "role": "INSTRUCTOR" },
    "lessonCount": 0,
    "enrollmentCount": 0,
    "createdAt": "2027-01-02T10:10:00.000Z",
    "updatedAt": "2027-01-02T10:10:00.000Z"
  }
}
```

### `PATCH /instructor/courses/:id`
- **Role:** Course owner (`INSTRUCTOR`) or `ADMIN`
- **Request fields:** At least one of `title` (5–100 chars), `description` (20–1200 chars), `category` (2–60 chars), `level`, or `price` (`>= 0`)

**Example Request:**
```json
{
  "title": "Kubernetes Operations Workshop",
  "price": 69
}
```

**Example Response (`200`):**
```json
{
  "data": {
    "id": "preview-course-k8s",
    "title": "Kubernetes Operations Workshop",
    "slug": "kubernetes-operations-lab",
    "status": "DRAFT",
    "price": 69,
    "updatedAt": "2027-01-02T10:12:00.000Z"
  }
}
```

### `PATCH /instructor/courses/:id/publish`
- **Role:** Course owner (`INSTRUCTOR`) or `ADMIN`
- **Request fields:** `status` (`"DRAFT"` | `"PUBLISHED"`, required)

**Example Request:**
```json
{
  "status": "PUBLISHED"
}
```

**Example Response (`200`):**
```json
{
  "data": {
    "id": "preview-course-k8s",
    "title": "Kubernetes Operations Workshop",
    "status": "PUBLISHED",
    "updatedAt": "2027-01-02T10:15:00.000Z"
  }
}
```

### `DELETE /instructor/courses/:id`
- **Role:** Course owner (`INSTRUCTOR`) or `ADMIN` (cascades lessons and enrollments)
- **Request fields:** None

**Example Response (`200`):**
```json
{
  "data": {
    "deleted": true
  }
}
```

---

## Instructor & Admin Lesson Management Endpoints

All lesson routes require `INSTRUCTOR` (must own parent course) or `ADMIN`. Students and non-owning instructors receive `403 FORBIDDEN`.

### `GET /instructor/courses/:courseId/lessons`
- **Role:** Course owner (`INSTRUCTOR`) or `ADMIN`
- **Request fields:** None

**Example Response (`200`):**
```json
{
  "data": [
    {
      "id": "preview-lesson-7-1",
      "title": "Reading EXPLAIN ANALYZE Query Plans",
      "content": "Interpret sequential scans, index scans, join strategies, and buffer hit counts.",
      "videoUrl": "https://videos.studynest.edu/pg-perf/01-explain-analyze",
      "order": 1,
      "createdAt": "2026-01-15T09:00:00.000Z"
    }
  ],
  "meta": { "total": 1 }
}
```

### `POST /instructor/courses/:courseId/lessons`
- **Role:** Course owner (`INSTRUCTOR`) or `ADMIN`
- **Request fields:**
  - `title` (string, required, 3–120 chars)
  - `content` (string, required, 10–5000 chars)
  - `videoUrl` (string, required, valid `http://` or `https://` URL)
  - `order` (integer `>= 1`, optional; appends at end when omitted)

**Example Request:**
```json
{
  "title": "Connection Pooling in Production",
  "content": "Compare transaction pooling and session pooling modes for Prisma workloads.",
  "videoUrl": "https://videos.studynest.edu/pg-perf/03-pooling"
}
```

**Example Response (`201`):**
```json
{
  "data": {
    "id": "preview-lesson-7-3",
    "title": "Connection Pooling in Production",
    "content": "Compare transaction pooling and session pooling modes for Prisma workloads.",
    "videoUrl": "https://videos.studynest.edu/pg-perf/03-pooling",
    "order": 3,
    "createdAt": "2027-01-02T10:20:00.000Z"
  }
}
```

### `PATCH /instructor/courses/:courseId/lessons/reorder`
- **Role:** Course owner (`INSTRUCTOR`) or `ADMIN`
- **Request fields:** `lessonIds` (array of strings, required — must list every lesson ID in the course exactly once in the target order)
- **Integrity note:** Backend applies a two-phase positive offset shift inside a Prisma transaction so both `UNIQUE(courseId, order)` and `CHECK(order >= 1)` are respected.

**Example Request:**
```json
{
  "lessonIds": ["preview-lesson-7-2", "preview-lesson-7-1"]
}
```

**Example Response (`200`):**
```json
{
  "data": [
    { "id": "preview-lesson-7-2", "title": "Composite, Partial & Covering Indexes", "order": 1 },
    { "id": "preview-lesson-7-1", "title": "Reading EXPLAIN ANALYZE Query Plans", "order": 2 }
  ],
  "meta": { "total": 2 }
}
```

### `PATCH /instructor/courses/:courseId/lessons/:lessonId`
- **Role:** Course owner (`INSTRUCTOR`) or `ADMIN`
- **Request fields:** At least one of `title` (3–120 chars), `content` (10–5000 chars), or `videoUrl` (`http://`/`https://`)

**Example Request:**
```json
{
  "title": "Reading EXPLAIN (ANALYZE, BUFFERS) Plans"
}
```

**Example Response (`200`):**
```json
{
  "data": {
    "id": "preview-lesson-7-1",
    "title": "Reading EXPLAIN (ANALYZE, BUFFERS) Plans",
    "content": "Interpret sequential scans, index scans, join strategies, and buffer hit counts.",
    "videoUrl": "https://videos.studynest.edu/pg-perf/01-explain-analyze",
    "order": 1,
    "createdAt": "2026-01-15T09:00:00.000Z"
  }
}
```

### `DELETE /instructor/courses/:courseId/lessons/:lessonId`
- **Role:** Course owner (`INSTRUCTOR`) or `ADMIN` (re-normalizes remaining lessons to sequential `1..N` inside a transaction)
- **Request fields:** None

**Example Response (`200`):**
```json
{
  "data": {
    "deleted": true
  }
}
```
