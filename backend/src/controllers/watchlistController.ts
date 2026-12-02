import { NextFunction, Response } from 'express';
import { prisma } from '../utils/prisma';
import { AppError } from '../utils/errors';
import { watchlistSchema } from '../validators/schemas';
import { AuthenticatedRequest } from '../middleware/auth';

export async function getWatchlist(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
    }

    const items = await prisma.watchlist.findMany({
      where: { userId: req.user.userId },
      orderBy: { createdAt: 'desc' },
      include: {
        movie: {
          include: {
            genres: { include: { genre: true } },
            ratings: { select: { userId: true, score: true } },
          },
        },
      },
    });

    const movies = items.map((item) => {
      const m = item.movie;
      const ratingCount = m.ratings.length;
      const avgRating =
        ratingCount > 0
          ? Number(
              (
                m.ratings.reduce((sum, r) => sum + r.score, 0) / ratingCount
              ).toFixed(2)
            )
          : 0;
      const userRating =
        m.ratings.find((r) => r.userId === req.user!.userId)?.score ?? null;

      return {
        watchlistId: item.id,
        addedAt: item.createdAt,
        id: m.id,
        title: m.title,
        description: m.description,
        releaseYear: m.releaseYear,
        duration: m.duration,
        director: m.director,
        posterPath: m.posterPath,
        posterUrl: m.posterUrl,
        popularity: m.popularity,
        genres: m.genres.map((mg) => mg.genre.name),
        avgRating,
        ratingCount,
        userRating,
        inWatchlist: true,
      };
    });

    res.json({ movies });
  } catch (err) {
    next(err);
  }
}

export async function addToWatchlist(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
    }

    const parsed = watchlistSchema.parse(req.body);
    const movie = await prisma.movie.findUnique({
      where: { id: parsed.movieId },
    });
    if (!movie) {
      throw new AppError('Movie not found.', 404, 'MOVIE_NOT_FOUND');
    }

    const item = await prisma.watchlist.upsert({
      where: {
        userId_movieId: {
          userId: req.user.userId,
          movieId: parsed.movieId,
        },
      },
      create: {
        userId: req.user.userId,
        movieId: parsed.movieId,
      },
      update: {},
    });

    res.status(201).json({ item, inWatchlist: true });
  } catch (err) {
    next(err);
  }
}

export async function removeFromWatchlist(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
    }

    const movieId = Number(req.params.movieId);
    if (!Number.isInteger(movieId) || movieId <= 0) {
      throw new AppError('Invalid movie ID.', 400, 'INVALID_ID');
    }

    await prisma.watchlist.deleteMany({
      where: {
        userId: req.user.userId,
        movieId,
      },
    });

    res.json({ removed: true, movieId, inWatchlist: false });
  } catch (err) {
    next(err);
  }
}
