import cors, { type CorsOptions } from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import authRouter from './routes/authRoutes.js';
import courseRouter from './routes/courseRoutes.js';
import dashboardRouter from './routes/dashboardRoutes.js';
import healthRouter from './routes/healthRoutes.js';

export function createApp(): Express {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Security headers
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  // Explicit origin allowlist for browser clients (Cloudflare Pages + local dev)
  const devLocalOrigins =
    env.NODE_ENV !== 'production' ? ['http://localhost:5173', 'http://localhost:3000'] : [];
  const allowlist = new Set([...env.allowedOrigins, ...devLocalOrigins]);

  const corsOptions: CorsOptions = {
    origin(origin, callback) {
      // Allow same-origin / server-to-server requests without an Origin header
      if (!origin) {
        callback(null, true);
        return;
      }

      const normalized = origin.replace(/\/+$/, '');
      if (allowlist.has(normalized)) {
        callback(null, true);
        return;
      }

      callback(new Error('CORS_ORIGIN_DENIED'));
    },
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Accept', 'Authorization'],
    maxAge: 600,
  };

  app.use(cors(corsOptions));
  app.use(express.json({ limit: '100kb' }));

  // Mount REST API endpoints
  app.use('/api', healthRouter);
  app.use('/api/auth', authRouter);
  app.use('/api', courseRouter);
  app.use('/api', dashboardRouter);

  // Centralized 404 & error handling
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
