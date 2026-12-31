import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required').default(''),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters').default(''),
  JWT_EXPIRES_IN: z.string().default('1d'),
  ADMIN_EMAIL: z.string().email().optional().or(z.literal('')),
  ADMIN_PASSWORD: z.string().optional().or(z.literal('')),
  FRONTEND_URL: z.string().default('http://localhost:3000'),
  DEFAULT_WHATSAPP_NUMBER: z.string().optional().default(''),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  throw new Error('Environment validation failed');
}

export const env = parsed.data;

export const isProduction = env.NODE_ENV === 'production';

export const allowedOrigins = env.FRONTEND_URL.split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const PRIVATE_LAN_ORIGIN_RE =
  /^http:\/\/(localhost|127\.0\.0\.1|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3})(:\d+)?$/;

export function isOriginAllowed(originHeader: string | undefined): boolean {
  if (!originHeader) return true;
  const normalized = originHeader.replace(/\/+$/, '');
  if (allowedOrigins.includes(normalized)) return true;
  // Allow private LAN origins only in non-production for mobile device testing
  if (!isProduction && PRIVATE_LAN_ORIGIN_RE.test(normalized)) {
    return true;
  }
  return false;
}

export const isMongoPlaceholder =
  !env.MONGODB_URI || env.MONGODB_URI.includes('<DB_PASSWORD>');

export const isJwtConfigured =
  Boolean(env.JWT_SECRET) &&
  env.JWT_SECRET.length >= 32 &&
  !env.JWT_SECRET.includes('<SECURE_RANDOM_SECRET>');
