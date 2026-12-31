import { Router } from 'express';
import { getDatabaseStatus } from '../config/db';
import { isJwtConfigured } from '../config/env';

const router = Router();

router.get('/', (_req, res) => {
  const dbStatus = getDatabaseStatus();
  res.status(200).json({
    status: 'ok',
    service: 'shop-backend',
    database: dbStatus,
    authConfigured: isJwtConfigured,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

export default router;
