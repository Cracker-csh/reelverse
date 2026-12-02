import { NextFunction, Request, Response } from 'express';
import { prisma } from '../utils/prisma';
import { AppError } from '../utils/errors';
import { createRatingSchema, updateRatingSchema } from '../validators/schemas';
import { AuthenticatedRequest } from '../middleware/auth';

async function getMovieRatingSummary(movieId: number) {
  const ratings = await prisma.rating.findMany({
    where: { movieId },
    select: { score: true },
  });
  const ratingCount = ratings.length;
  const avgRating =
    ratingCount > 0
      ? Number(
          (ratings.reduce((sum, r) => sum + r.score, 0) / ratingCount).toFixed(2)
        )
      : 0;

  const distribution = [5, 4, 3, 2, 1].map((star) => {
    const count = ratings.filter((r) => r.score === star).length;
    return {
      star,
      count,
      percentage: ratingCount > 0 ? Math.round((count / ratingCount) * 100) : 0,
    };
  });

  return { avgRating, ratingCount, distribution };
}

export async function createOrUpdateRating(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
    }

    const parsed = createRatingSchema.parse(req.body);

    const movie = await prisma.movie.findUnique({
      where: { id: parsed.movieId },
    });
    if (!movie) {
      throw new AppError('Movie not found.', 404, 'MOVIE_NOT_FOUND');
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: { isDemo: true },
    });

    const existing = await prisma.rating.findUnique({
      where: {
        userId_movieId: {
          userId: req.user.userId,
          movieId: parsed.movieId,
        },
      },
    });

    const rating = await prisma.rating.upsert({
      where: {
        userId_movieId: {
          userId: req.user.userId,
          movieId: parsed.movieId,
        },
      },
      create: {
        userId: req.user.userId,
        movieId: parsed.movieId,
        score: parsed.score,
        isDemo: user?.isDemo ?? false,
      },
      update: {
        score: parsed.score,
      },
    });

    const summary = await getMovieRatingSummary(parsed.movieId);

    res.status(existing ? 200 : 201).json({
      rating,
      updated: Boolean(existing),
      summary,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateRatingById(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
    }

    const ratingId = Number(req.params.id);
    if (!Number.isInteger(ratingId) || ratingId <= 0) {
      throw new AppError('Invalid rating ID.', 400, 'INVALID_ID');
    }

    const parsed = updateRatingSchema.parse(req.body);

    const existing = await prisma.rating.findUnique({
      where: { id: ratingId },
    });
    if (!existing) {
      throw new AppError('Rating not found.', 404, 'RATING_NOT_FOUND');
    }
    if (existing.userId !== req.user.userId) {
      throw new AppError(
        'You are not authorized to modify this rating.',
        403,
        'FORBIDDEN'
      );
    }

    const rating = await prisma.rating.update({
      where: { id: ratingId },
      data: { score: parsed.score },
    });

    const summary = await getMovieRatingSummary(existing.movieId);
    res.json({ rating, summary });
  } catch (err) {
    next(err);
  }
}

export async function getMovieRatings(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const movieId = Number(req.params.movieId);
    if (!Number.isInteger(movieId) || movieId <= 0) {
      throw new AppError('Invalid movie ID.', 400, 'INVALID_ID');
    }

    const movie = await prisma.movie.findUnique({ where: { id: movieId } });
    if (!movie) {
      throw new AppError('Movie not found.', 404, 'MOVIE_NOT_FOUND');
    }

    const summary = await getMovieRatingSummary(movieId);
    res.json({ movieId, ...summary });
  } catch (err) {
    next(err);
  }
}
