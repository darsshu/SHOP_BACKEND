import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { AdminUser } from '../models/AdminUser';
import { loginSchema } from '../validation/schemas';
import { sanitizeInput } from '../utils/sanitize';
import { env, isJwtConfigured } from '../config/env';
import {
  AUTH_COOKIE_NAME,
  CSRF_COOKIE_NAME,
  clearAuthCookies,
  getAuthCookieOptions,
  parseDurationToMs,
  setCsrfCookie,
} from '../utils/cookies';
import { loginLimiter } from '../middleware/rateLimit';
import { requireAuth, requireAdmin } from '../middleware/auth';
import { requireDatabase } from '../middleware/requireDb';

const router = Router();

router.post('/login', loginLimiter, requireDatabase, async (req, res, next) => {
  try {
    if (!isJwtConfigured) {
      res.status(503).json({
        success: false,
        message: 'JWT_SECRET is not securely configured on the server.',
      });
      return;
    }

    const cleanBody = sanitizeInput(req.body);
    const { email, password } = loginSchema.parse(cleanBody);

    const admin = await AdminUser.findOne({ email: email.toLowerCase() }).select('+passwordHash');
    if (!admin) {
      res.status(401).json({ success: false, message: 'Invalid email or password' });
      return;
    }

    const passwordMatches = await bcrypt.compare(password, admin.passwordHash);
    if (!passwordMatches) {
      res.status(401).json({ success: false, message: 'Invalid email or password' });
      return;
    }

    admin.lastLoginAt = new Date();
    await admin.save();

    const expiresInMs = parseDurationToMs(env.JWT_EXPIRES_IN);
    const token = jwt.sign(
      {
        sub: String(admin._id),
        email: admin.email,
        role: 'admin',
        name: admin.name,
      },
      env.JWT_SECRET,
      { expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'] }
    );

    res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions(expiresInMs));
    const csrfToken = setCsrfCookie(res);

    res.json({
      success: true,
      message: 'Signed in successfully',
      data: {
        admin: {
          id: String(admin._id),
          email: admin.email,
          name: admin.name,
          role: admin.role,
          lastLoginAt: admin.lastLoginAt,
        },
        csrfToken,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', (_req, res) => {
  clearAuthCookies(res);
  res.json({ success: true, message: 'Signed out successfully' });
});

router.get('/me', requireAuth, requireAdmin, (req, res) => {
  const existingCsrf = req.cookies?.[CSRF_COOKIE_NAME];
  const csrfToken =
    typeof existingCsrf === 'string' && existingCsrf.length >= 32
      ? existingCsrf
      : setCsrfCookie(res);

  res.json({
    success: true,
    data: {
      admin: {
        id: req.admin!.sub,
        email: req.admin!.email,
        name: req.admin!.name,
        role: req.admin!.role,
      },
      csrfToken,
    },
  });
});

export default router;
