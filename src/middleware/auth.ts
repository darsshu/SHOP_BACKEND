import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env, isJwtConfigured } from '../config/env';
import { AUTH_COOKIE_NAME } from '../utils/cookies';

export interface AuthPayload {
  sub: string;
  email: string;
  role: 'admin';
  name: string;
}

declare global {
  namespace Express {
    interface Request {
      admin?: AuthPayload;
    }
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (!isJwtConfigured) {
    res.status(503).json({
      success: false,
      message: 'Authentication is not configured. Set a strong JWT_SECRET in BACKEND/.env.',
    });
    return;
  }

  const token = req.cookies?.[AUTH_COOKIE_NAME];
  if (!token || typeof token !== 'string') {
    res.status(401).json({ success: false, message: 'Authentication required' });
    return;
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as AuthPayload;
    if (!decoded || decoded.role !== 'admin' || !decoded.sub) {
      res.status(403).json({ success: false, message: 'Forbidden' });
      return;
    }
    req.admin = decoded;
    next();
  } catch {
    res.status(401).json({ success: false, message: 'Invalid or expired session' });
  }
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!req.admin || req.admin.role !== 'admin') {
    res.status(403).json({ success: false, message: 'Administrator access required' });
    return;
  }
  next();
}
