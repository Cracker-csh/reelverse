import { NextFunction, Request, Response } from 'express';
import { prisma } from '../utils/prisma';
import { AppError } from '../utils/errors';
import { sanitizeText } from '../utils/sanitize';
import { createReviewSchema } from '../validators/schemas';
import { AuthenticatedRequest } from '../middleware/auth';

export async function createReview(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
    }

    const parsed = createReviewSchema.parse(req.body);
    const sanitizedContent = sanitizeText(parsed.content);

    if (sanitizedContent.length < 10) {
      throw new AppError(
        'Review content must contain at least 10 readable characters.',
        400,
        'INVALID_REVIEW'
      );
    }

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

    const review = await prisma.review.create({
      data: {
        userId: req.user.userId,
        movieId: parsed.movieId,
        content: sanitizedContent,
        isDemo: user?.isDemo ?? false,
      },
      include: {
        user: { select: { id: true, name: true, isDemo: true } },
      },
    });

    const authorRating = await prisma.rating.findUnique({
      where: {
        userId_movieId: { userId: req.user.userId, movieId: parsed.movieId },
      },
      select: { score: true },
    });

    res.status(201).json({
      review: {
        id: review.id,
        content: review.content,
        isDemo: review.isDemo,
        createdAt: review.createdAt,
        user: review.user,
        authorScore: authorRating?.score ?? null,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getMovieReviews(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const movieId = Number(req.params.movieId);
    if (!Number.isInteger(movieId) || movieId <= 0) {
      throw new AppError('Invalid movie ID.', 400, 'INVALID_ID');
    }

    const reviews = await prisma.review.findMany({
      where: { movieId },
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, name: true, isDemo: true } },
      },
    });

    const ratings = await prisma.rating.findMany({
      where: { movieId },
      select: { userId: true, score: true },
    });
    const ratingMap = new Map(ratings.map((r) => [r.userId, r.score]));

    res.json({
      reviews: reviews.map((rev) => ({
        id: rev.id,
        content: rev.content,
        isDemo: rev.isDemo,
        createdAt: rev.createdAt,
        user: rev.user,
        authorScore: ratingMap.get(rev.userId) ?? null,
      })),
    });
  } catch (err) {
    next(err);
  }
}
