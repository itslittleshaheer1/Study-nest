import 'dotenv/config';
import crypto from 'node:crypto';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  DIRECT_URL: z.string().optional(),
  APP_URL: z.string().default('http://localhost:5173'),
  AUTH_SECRET: z.string().optional(),
  TOKEN_TTL_SECONDS: z.coerce.number().int().min(300).max(86400).default(7200),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
    .join('; ');
  console.error(`Invalid environment configuration: ${details}`);
  process.exit(1);
}

const configuredSecret = parsed.data.AUTH_SECRET?.trim();
if (parsed.data.NODE_ENV === 'production' && (!configuredSecret || configuredSecret.length < 24)) {
  console.warn(
    'AUTH_SECRET is missing or shorter than 24 characters. Using an ephemeral runtime secret; sessions will reset on restart.',
  );
}

const authSecret =
  configuredSecret && configuredSecret.length >= 16
    ? configuredSecret
    : crypto.randomBytes(32).toString('hex');

export const env = {
  ...parsed.data,
  authSecret,
  allowedOrigins: parsed.data.APP_URL.split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean),
};
