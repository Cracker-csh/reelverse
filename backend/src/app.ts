import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env';
import { apiRateLimiter } from './middleware/rateLimit';
import { errorHandler, notFoundHandler } from './utils/errors';
import { POSTERS_DIR } from './services/posterService';
import authRoutes from './routes/authRoutes';
import movieRoutes from './routes/movieRoutes';
import ratingRoutes from './routes/ratingRoutes';
import reviewRoutes from './routes/reviewRoutes';
import watchlistRoutes from './routes/watchlistRoutes';
import recommendationRoutes from './routes/recommendationRoutes';
import analyticsRoutes from './routes/analyticsRoutes';
import posterRoutes from './routes/posterRoutes';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  const allowedOrigins = env.corsOrigin
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
        } else {
          callback(new Error('Not allowed by CORS policy'));
        }
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '100kb' }));
  app.use('/api', apiRateLimiter);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'reelverse-api' });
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
