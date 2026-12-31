import type { Request, Response, NextFunction } from 'express';
import { getDatabaseStatus } from '../config/db';

export function requireDatabase(_req: Request, res: Response, next: NextFunction): void {
  if (getDatabaseStatus() !== 'connected') {
    res.status(503).json({
      success: false,
      message:
        'Database is not connected yet. Configure MONGODB_URI with your MongoDB Atlas password in BACKEND/.env.',
    });
    return;
  }
  next();
}
