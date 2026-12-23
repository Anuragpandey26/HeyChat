import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.string().transform(Number).default('3000'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  DATABASE_URL: z.string().url(),
  DIRECT_URL: z.string().url().optional(),
  PG_POOL_MAX: z.string().transform(Number).default('10'),
  PG_POOL_MIN: z.string().transform(Number).default('1'),
  PG_IDLE_TIMEOUT_MS: z.string().transform(Number).default('30000'),
  PG_CONNECTION_TIMEOUT_MS: z.string().transform(Number).default('10000'),
  PG_MAX_LIFETIME_SECONDS: z.string().transform(Number).default('1800'),
  PG_BOSS_SCHEMA: z.string().default('pgboss'),
  PG_BOSS_POOL_MAX: z.string().transform(Number).default('3'),
  JWT_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  JWT_EXPIRY: z.string().default('15m'),
  JWT_ALGORITHM: z.string().default('HS256'),
  JWT_REFRESH_EXPIRY_DAYS: z.string().transform(Number).default('7'),
  MAX_IMAGE_SIZE_BYTES: z.string().transform(Number).default('1024'),
  MAX_PDF_SIZE_BYTES: z.string().transform(Number).default('2097152'),
  MAX_VIDEO_SIZE_BYTES: z.string().transform(Number).default('5242880'),
  MAX_AUDIO_SIZE_BYTES: z.string().transform(Number).default('2097152'),
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
  FRONTEND_URL: z.string().url().optional(),
});

// For testing purposes, we allow Cloudinary keys to be optional
const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment variables:', JSON.stringify(parsed.error.format(), null, 2));
  process.exit(1);
}

export const env = parsed.data;
