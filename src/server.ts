import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import { allowedOrigins, env, isOriginAllowed, isProduction } from './config/env';
import { connectDatabase } from './config/db';
import { apiLimiter } from './middleware/rateLimit';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import healthRouter from './routes/health';
import publicRouter from './routes/public';
import inquiriesRouter from './routes/inquiries';
import authRouter from './routes/auth';
import adminRouter from './routes/admin';

const app = express();

// Required on Render/Vercel reverse proxies so rate limiting & Secure cookies work accurately
app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) {
        callback(null, true);
        return;
      }
      if (isOriginAllowed(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
  })
);

app.use(cookieParser());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

if (!isProduction) {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

app.use('/api', apiLimiter);

app.get('/', (_req, res) => {
  res.json({
    service: 'Single-Product Business API',
    health: '/api/health',
  });
});

app.use('/api/health', healthRouter);
app.use('/api/public', publicRouter);
app.use('/api/inquiries', inquiriesRouter);
app.use('/api/auth', authRouter);
app.use('/api/admin', adminRouter);

app.use(notFoundHandler);
app.use(errorHandler);

async function bootstrap() {
  const port = env.PORT || 5000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`[API] Server listening on port ${port} (${env.NODE_ENV})`);
    console.log(`[API] Allowed CORS origins: ${allowedOrigins.join(', ') || '(none)'}`);
  });

  await connectDatabase();
}

bootstrap().catch((err) => {
  console.error('[API] Fatal startup error:', err);
  process.exit(1);
});
