import crypto from 'crypto';
import type { Request, Response, NextFunction } from 'express';
import { isOriginAllowed } from '../config/env';
import { CSRF_COOKIE_NAME } from '../utils/cookies';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function timingSafeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Protects cookie-authenticated state-changing admin routes against CSRF:
 * 1) Validates Origin/Referer against exact FRONTEND_URL allowlist when present.
 * 2) Compares X-CSRF-Token header with HttpOnly shop_csrf_token cookie via timingSafeEqual.
 */
export function verifyCsrf(req: Request, res: Response, next: NextFunction): void {
  if (SAFE_METHODS.has(req.method.toUpperCase())) {
    next();
    return;
  }

  const origin = req.headers.origin;
  const referer = req.headers.referer;

  if (origin && !isOriginAllowed(origin)) {
    res.status(403).json({ success: false, message: 'Origin not permitted' });
    return;
  }

  if (!origin && referer) {
    try {
      const refOrigin = new URL(referer).origin;
      if (!isOriginAllowed(refOrigin)) {
        res.status(403).json({ success: false, message: 'Referer origin not permitted' });
        return;
      }
    } catch {
      res.status(403).json({ success: false, message: 'Invalid referer header' });
      return;
    }
  }

  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const headerToken = req.headers['x-csrf-token'];

  if (
    typeof cookieToken !== 'string' ||
    typeof headerToken !== 'string' ||
    cookieToken.length < 32 ||
    !timingSafeCompare(cookieToken, headerToken)
  ) {
    res.status(403).json({
      success: false,
      message: 'CSRF token missing or invalid. Please refresh and try again.',
    });
    return;
  }

  next();
}
