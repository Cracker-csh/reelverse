import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env';
import { apiRateLimiter } from './middleware/rateLimit';
import { AppError, errorHandler, notFoundHandler } from './utils/errors';
import { prisma } from './utils/prisma';
import { POSTERS_DIR } from './services/posterService';
import authRoutes from './routes/authRoutes';
import movieRoutes from './routes/movieRoutes';
import ratingRoutes from './routes/ratingRoutes';
import reviewRoutes from './routes/reviewRoutes';
import watchlistRoutes from './routes/watchlistRoutes';
import recommendationRoutes from './routes/recommendationRoutes';
import analyticsRoutes from './routes/analyticsRoutes';
import posterRoutes from './routes/posterRoutes';

const DEFAULT_ALLOWED_ORIGINS = [
  'https://reelverse-alpha.vercel.app',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
];

const VERCEL_PREVIEW_ORIGIN_PATTERN =
  /^https:\/\/reelverse(-[a-z0-9-]+)?-cracker-cshs-projects\.vercel\.app$/;

function isOriginAllowed(origin: string | undefined, configuredOrigins: string[]): boolean {
  if (!origin) return true; // Non-browser clients (curl, health probes, server-to-server)
  if (configuredOrigins.includes(origin)) return true;
  if (DEFAULT_ALLOWED_ORIGINS.includes(origin)) return true;
  if (VERCEL_PREVIEW_ORIGIN_PATTERN.test(origin)) return true;
  return false;
}

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  const configuredOrigins = env.corsOrigin
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin(origin, callback) {
        if (isOriginAllowed(origin, configuredOrigins)) {
          callback(null, true);
        } else {
          callback(
            new AppError(
              'Origin not allowed by CORS policy.',
              403,
              'CORS_FORBIDDEN'
            )
          );
        }
      },
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      credentials: true,
      optionsSuccessStatus: 204,
    })
  );

  app.use(express.json({ limit: '100kb' }));
  app.use('/api', apiRateLimiter);

  app.get('/api/health', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.json({
        status: 'ok',
        api: 'available',
        database: 'connected',
        environment: env.nodeEnv,
        service: 'reelverse-api',
      });
    } catch {
      res.status(503).json({
        status: 'degraded',
        api: 'available',
        database: 'disconnected',
        environment: env.nodeEnv,
        service: 'reelverse-api',
      });
    }
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/movies', movieRoutes);
  app.use('/api/ratings', ratingRoutes);
  app.use('/api/reviews', reviewRoutes);
  app.use('/api/watchlist', watchlistRoutes);
  app.use('/api/recommendations', recommendationRoutes);
  app.use('/api/analytics', analyticsRoutes);
  app.use('/api/posters', posterRoutes);
  app.use(
    '/posters',
    express.static(POSTERS_DIR, {
      maxAge: '7d',
      setHeaders: (res) => {
        res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      },
    })
  );

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
