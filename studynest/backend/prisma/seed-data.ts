export type SeedRole = 'STUDENT' | 'INSTRUCTOR' | 'ADMIN';
export type SeedLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
export type SeedCourseStatus = 'DRAFT' | 'PUBLISHED';

export interface SeedUser {
  name: string;
  email: string;
  role: SeedRole;
}

export interface SeedLesson {
  title: string;
  content: string;
  videoUrl: string;
  order: number;
}

export interface SeedCourse {
  title: string;
  slug: string;
  description: string;
  category: string;
  level: SeedLevel;
  status: SeedCourseStatus;
  price: number;
  instructorEmail: string;
  lessons: SeedLesson[];
}

export interface SeedEnrollment {
  studentEmail: string;
  courseSlug: string;
  progressPercentage: number;
}

export const SEED_INSTRUCTORS: SeedUser[] = [
  {
    name: 'Dr. Maya Chen',
    email: 'maya.chen@studynest.edu',
    role: 'INSTRUCTOR',
  },
  {
    name: 'Devon Brooks',
    email: 'devon.brooks@studynest.edu',
    role: 'INSTRUCTOR',
  },
];

export const SEED_STUDENTS: SeedUser[] = [
  {
    name: 'Aria Patel',
    email: 'aria.patel@example.edu',
    role: 'STUDENT',
  },
  {
    name: "Liam O'Connor",
    email: 'liam.oconnor@example.edu',
    role: 'STUDENT',
  },
  {
    name: 'Sofia Morales',
    email: 'sofia.morales@example.edu',
    role: 'STUDENT',
  },
  {
    name: 'Noah Takahashi',
    email: 'noah.takahashi@example.edu',
    role: 'STUDENT',
  },
  {
    name: 'Zara Al-Mansoor',
    email: 'zara.almansoor@example.edu',
    role: 'STUDENT',
  },
  {
    name: 'Ethan Kowalski',
    email: 'ethan.kowalski@example.edu',
    role: 'STUDENT',
  },
];

export const SEED_COURSES: SeedCourse[] = [
  {
    title: 'Modern Full-Stack Web Engineering',
    slug: 'modern-full-stack-web-engineering',
    description:
      'Design and ship end-to-end web applications using React, TypeScript, Express REST APIs, Prisma ORM, and relational PostgreSQL modeling with production deployment practices.',
    category: 'Web Development',
    level: 'INTERMEDIATE',
    status: 'PUBLISHED',
    price: 79.0,
    instructorEmail: 'maya.chen@studynest.edu',
    lessons: [
      {
        title: 'Monorepo Architecture & Developer Tooling',
        content:
          'Structure a clean full-stack repository separating client UI, REST API services, shared environment contracts, and automated linting.',
        videoUrl: 'https://videos.studynest.edu/web-engineering/01-monorepo-setup',
        order: 1,
      },
      {
        title: 'Relational Data Modeling with Prisma',
        content:
          'Translate product requirements into normalized PostgreSQL tables, foreign keys, unique composite indexes, and repeatable migration scripts.',
        videoUrl: 'https://videos.studynest.edu/web-engineering/02-prisma-modeling',
        order: 2,
      },
      {
        title: 'Building Express Controllers & Validation',
        content:
          'Separate HTTP routing from database services while enforcing strict Zod input validation, CORS allowlists, and centralized error handling.',
        videoUrl: 'https://videos.studynest.edu/web-engineering/03-express-validation',
        order: 3,
      },
      {
        title: 'Accessible React State & API Integration',
        content:
          'Connect a typed React interface to live API endpoints with resilient loading skeletons, empty states, debounced search, and error recovery.',
        videoUrl: 'https://videos.studynest.edu/web-engineering/04-react-api-hooks',
        order: 4,
      },
      {
        title: 'Production Builds & Edge Deployment',
        content:
          'Deploy static frontends to Cloudflare Pages, run containerized Node APIs against managed PostgreSQL, and verify health endpoints.',
        videoUrl: 'https://videos.studynest.edu/web-engineering/05-production-deploy',
        order: 5,
      },
    ],
  },
  {
    title: 'TypeScript & React Architecture',
    slug: 'typescript-react-architecture',
    description:
      'Build predictable, maintainable frontend interfaces with strict TypeScript patterns, modular component composition, custom hooks, and responsive Tailwind CSS layouts.',
    category: 'Web Development',
    level: 'BEGINNER',
    status: 'PUBLISHED',
    price: 49.0,
    instructorEmail: 'maya.chen@studynest.edu',
    lessons: [
      {
        title: 'Strict Types for UI Props & API Contracts',
        content:
          'Model domain types safely using discriminated unions, generics, and narrow type guards so runtime surprises are caught at compile time.',
        videoUrl: 'https://videos.studynest.edu/ts-react/01-strict-types',
        order: 1,
      },
      {
        title: 'Reusable Component Composition Patterns',
        content:
          'Keep presentation components concise and testable by isolating layout shells, domain cards, and accessible dialog controls.',
        videoUrl: 'https://videos.studynest.edu/ts-react/02-composition',
        order: 2,
      },
      {
        title: 'Custom Hooks for Async Data Flows',
        content:
          'Encapsulate abortable fetch requests, filter synchronization, and theme persistence inside clean, reusable React hooks.',
        videoUrl: 'https://videos.studynest.edu/ts-react/03-custom-hooks',
        order: 3,
      },
      {
        title: 'Responsive Layouts & Light/Dark Theming',
        content:
          'Craft mobile-first grid systems, keyboard focus indicators, and balanced light/dark palettes using modern Tailwind CSS tokens.',
        videoUrl: 'https://videos.studynest.edu/ts-react/04-tailwind-theming',
        order: 4,
      },
    ],
  },
  {
    title: 'Applied Network Cybersecurity',
    slug: 'applied-network-cybersecurity',
    description:
      'Inspect real-world packet flows, harden TLS and HTTP API boundaries, detect lateral movement patterns, and build repeatable incident triage playbooks.',
    category: 'Cybersecurity',
    level: 'INTERMEDIATE',
    status: 'PUBLISHED',
    price: 89.0,
    instructorEmail: 'devon.brooks@studynest.edu',
    lessons: [
      {
        title: 'Threat Modeling Web & API Attack Surfaces',
        content:
          'Map trust boundaries across browsers, reverse proxies, API gateways, and managed databases to prioritize the highest-risk controls.',
        videoUrl: 'https://videos.studynest.edu/network-sec/01-threat-modeling',
        order: 1,
      },
      {
        title: 'HTTP Security Headers & CORS Hardening',
        content:
          'Configure Helmet, strict Content Security Policies, explicit CORS origin lists, and safe cookie flags to neutralize common browser exploits.',
        videoUrl: 'https://videos.studynest.edu/network-sec/02-http-hardening',
        order: 2,
      },
      {
        title: 'Packet Analysis & Anomaly Detection',
        content:
          'Read TLS handshakes, DNS query telemetry, and TCP connection bursts to distinguish benign spikes from automated scanning.',
        videoUrl: 'https://videos.studynest.edu/network-sec/03-packet-analysis',
        order: 3,
      },
      {
        title: 'Structured Incident Response Playbooks',
        content:
          'Execute containment, credential rotation, log preservation, and blameless post-incident reviews across distributed engineering teams.',
        videoUrl: 'https://videos.studynest.edu/network-sec/04-incident-response',
        order: 4,
      },
    ],
  },
  {
    title: 'Zero-Trust Security Foundations',
    slug: 'zero-trust-security-foundations',
    description:
      'Learn identity-first access control, password hashing standards, least-privilege database roles, and secret hygiene essentials for modern cloud software.',
    category: 'Cybersecurity',
    level: 'BEGINNER',
    status: 'PUBLISHED',
    price: 59.0,
    instructorEmail: 'devon.brooks@studynest.edu',
    lessons: [
      {
        title: 'Core Principles of Zero-Trust Architecture',
        content:
          'Move beyond perimeter firewalls with continuous verification, explicit authentication, and fine-grained authorization checks.',
        videoUrl: 'https://videos.studynest.edu/zero-trust/01-principles',
        order: 1,
      },
      {
        title: 'Secure Password Hashing with Bcrypt',
        content:
          'Understand salting, adaptive cost factors, constant-time comparisons, and why plaintext credentials must never reach logs or API payloads.',
        videoUrl: 'https://videos.studynest.edu/zero-trust/02-password-hashing',
        order: 2,
      },
      {
        title: 'Secrets Management & Least-Privilege Roles',
        content:
          'Separate local .env templates from production vaults and restrict database users strictly to the tables and actions each service needs.',
        videoUrl: 'https://videos.studynest.edu/zero-trust/03-secrets-hygiene',
        order: 3,
      },
    ],
  },
  {
    title: 'Practical Machine Learning Systems',
    slug: 'practical-machine-learning-systems',
    description:
      'Bridge statistical modeling and reliable backend software: feature pipelines, evaluation harnesses, experiment reproducibility, and latency-aware inference APIs.',
    category: 'Artificial Intelligence',
    level: 'ADVANCED',
    status: 'PUBLISHED',
    price: 119.0,
    instructorEmail: 'maya.chen@studynest.edu',
    lessons: [
      {
        title: 'Framing Measurable ML Objectives',
        content:
          'Connect business metrics to offline evaluation targets, baseline heuristics, and well-defined error budgets before training starts.',
        videoUrl: 'https://videos.studynest.edu/ml-systems/01-objectives',
        order: 1,
      },
      {
        title: 'Deterministic Feature Pipelines & Validation',
        content:
          'Prevent training-serving skew and silent data drift using schema assertions, reproducible dataset snapshots, and clean transforms.',
        videoUrl: 'https://videos.studynest.edu/ml-systems/02-feature-pipelines',
        order: 2,
      },
      {
        title: 'Model Calibration & Slice Evaluation',
        content:
          'Measure precision-recall trade-offs, probability calibration, and subgroup performance rather than relying on a single aggregate accuracy score.',
        videoUrl: 'https://videos.studynest.edu/ml-systems/03-evaluation',
        order: 3,
      },
      {
        title: 'Serving Inference Behind Typed APIs',
        content:
          'Wrap model predictions with strict input validation, bounded timeouts, graceful fallback responses, and structured latency metrics.',
        videoUrl: 'https://videos.studynest.edu/ml-systems/04-inference-apis',
        order: 4,
      },
      {
        title: 'Monitoring Drift & Continuous Retraining',
        content:
          'Detect distribution shifts early, automate safe shadow deployments, and establish rollback procedures for degraded releases.',
        videoUrl: 'https://videos.studynest.edu/ml-systems/05-monitoring',
        order: 5,
      },
    ],
  },
  {
    title: 'Cloud-Native Infrastructure & DevOps',
    slug: 'cloud-native-infrastructure-devops',
    description:
      'Master containerized Node.js deployments, Supabase & managed PostgreSQL connection pooling, CI quality gates, and global edge delivery with Cloudflare Pages.',
    category: 'Cloud Computing',
    level: 'ADVANCED',
    status: 'PUBLISHED',
    price: 99.0,
    instructorEmail: 'devon.brooks@studynest.edu',
    lessons: [
      {
        title: 'Multi-Stage Docker Builds for Node Services',
        content:
          'Package TypeScript APIs into slim, non-root Alpine images with cached dependency layers and reproducible production startup scripts.',
        videoUrl: 'https://videos.studynest.edu/cloud-devops/01-docker-builds',
        order: 1,
      },
      {
        title: 'Managed PostgreSQL & Connection Pooling',
        content:
          'Configure pooled runtime URLs and direct migration URLs for Supabase PostgreSQL while keeping SSL verification and query timeouts strict.',
        videoUrl: 'https://videos.studynest.edu/cloud-devops/02-pg-pooling',
        order: 2,
      },
      {
        title: 'Edge Frontends with Cloudflare Pages',
        content:
          'Optimize Vite static builds, SPA rewrite rules, immutable asset caching, and environment-scoped API base URLs across preview branches.',
        videoUrl: 'https://videos.studynest.edu/cloud-devops/03-cloudflare-pages',
        order: 3,
      },
      {
        title: 'Automated CI Pipelines & Observability',
        content:
          'Run type checks, ESLint, Prettier checks, and schema validation on every pull request alongside clean health checks and structured logs.',
        videoUrl: 'https://videos.studynest.edu/cloud-devops/04-ci-observability',
        order: 4,
      },
    ],
  },
  {
    title: 'PostgreSQL Performance & Indexing',
    slug: 'postgresql-performance-indexing',
    description:
      'Analyze query plans with EXPLAIN, design composite B-tree and partial indexes, eliminate N+1 bottlenecks in Prisma, and tune connection pooling for production workloads.',
    category: 'Web Development',
    level: 'ADVANCED',
    status: 'DRAFT',
    price: 89.0,
    instructorEmail: 'maya.chen@studynest.edu',
    lessons: [
      {
        title: 'Reading EXPLAIN ANALYZE Query Plans',
        content:
          'Interpret sequential scans, index scans, join strategies, and buffer hit counts to locate expensive queries quickly.',
        videoUrl: 'https://videos.studynest.edu/pg-perf/01-explain-analyze',
        order: 1,
      },
      {
        title: 'Composite, Partial & Covering Indexes',
        content:
          'Select optimal column ordering for multi-predicate filters while keeping write amplification and index bloat low.',
        videoUrl: 'https://videos.studynest.edu/pg-perf/02-indexing-patterns',
        order: 2,
      },
    ],
  },
  {
    title: 'API Security & Hardening Workshop',
    slug: 'api-security-hardening-workshop',
    description:
      'Hands-on defense against broken object-level authorization, injection flaws, replay attacks, and misconfigured CORS policies in Express and REST backends.',
    category: 'Cybersecurity',
    level: 'INTERMEDIATE',
    status: 'DRAFT',
    price: 69.0,
    instructorEmail: 'devon.brooks@studynest.edu',
    lessons: [
      {
        title: 'Preventing Broken Object-Level Authorization',
        content:
          'Verify resource ownership on every mutating and private read endpoint instead of relying on hidden frontend controls.',
        videoUrl: 'https://videos.studynest.edu/api-sec/01-bola-defense',
        order: 1,
      },
      {
        title: 'Strict Payload Validation & Rate Limiting',
        content:
          'Combine Zod schemas, body size caps, and route-level throttling to block malformed requests and brute-force abuse.',
        videoUrl: 'https://videos.studynest.edu/api-sec/02-validation-throttling',
        order: 2,
      },
    ],
  },
];

export const SEED_ENROLLMENTS: SeedEnrollment[] = [
  {
    studentEmail: 'aria.patel@example.edu',
    courseSlug: 'modern-full-stack-web-engineering',
    progressPercentage: 80,
  },
  {
    studentEmail: 'aria.patel@example.edu',
    courseSlug: 'zero-trust-security-foundations',
    progressPercentage: 100,
  },
  {
    studentEmail: 'liam.oconnor@example.edu',
    courseSlug: 'typescript-react-architecture',
    progressPercentage: 50,
  },
  {
    studentEmail: 'liam.oconnor@example.edu',
    courseSlug: 'modern-full-stack-web-engineering',
    progressPercentage: 25,
  },
  {
    studentEmail: 'sofia.morales@example.edu',
    courseSlug: 'applied-network-cybersecurity',
    progressPercentage: 75,
  },
  {
    studentEmail: 'sofia.morales@example.edu',
    courseSlug: 'cloud-native-infrastructure-devops',
    progressPercentage: 40,
  },
  {
    studentEmail: 'noah.takahashi@example.edu',
    courseSlug: 'practical-machine-learning-systems',
    progressPercentage: 60,
  },
  {
    studentEmail: 'noah.takahashi@example.edu',
    courseSlug: 'modern-full-stack-web-engineering',
    progressPercentage: 100,
  },
  {
    studentEmail: 'zara.almansoor@example.edu',
    courseSlug: 'zero-trust-security-foundations',
    progressPercentage: 33,
  },
  {
    studentEmail: 'zara.almansoor@example.edu',
    courseSlug: 'applied-network-cybersecurity',
    progressPercentage: 15,
  },
  {
    studentEmail: 'zara.almansoor@example.edu',
    courseSlug: 'typescript-react-architecture',
    progressPercentage: 90,
  },
  {
    studentEmail: 'ethan.kowalski@example.edu',
    courseSlug: 'cloud-native-infrastructure-devops',
    progressPercentage: 0,
  },
  {
    studentEmail: 'ethan.kowalski@example.edu',
    courseSlug: 'practical-machine-learning-systems',
    progressPercentage: 20,
  },
  {
    studentEmail: 'ethan.kowalski@example.edu',
    courseSlug: 'typescript-react-architecture',
    progressPercentage: 100,
  },
];
