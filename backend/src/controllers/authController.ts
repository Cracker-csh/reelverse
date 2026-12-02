import { NextFunction, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../utils/prisma';
import { env } from '../config/env';
import { AppError } from '../utils/errors';
import { sanitizeText } from '../utils/sanitize';
import { loginSchema, registerSchema } from '../validators/schemas';
import { AuthenticatedRequest } from '../middleware/auth';

function signToken(userId: number, email: string): string {
  return jwt.sign({ userId, email }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  });
}

export async function register(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = registerSchema.parse(req.body);
    const cleanName = sanitizeText(parsed.name);

    if (cleanName.length < 2) {
      throw new AppError('Please provide a valid display name.', 400, 'INVALID_NAME');
    }

    const existing = await prisma.user.findUnique({
      where: { email: parsed.email },
    });
    if (existing) {
      throw new AppError(
        'An account with this email already exists.',
        409,
        'EMAIL_IN_USE'
      );
    }

    const passwordHash = await bcrypt.hash(parsed.password, 12);
    const user = await prisma.user.create({
      data: {
        name: cleanName,
        email: parsed.email,
        passwordHash,
        isDemo: false,
      },
      select: {
        id: true,
        name: true,
        email: true,
        isDemo: true,
        createdAt: true,
      },
    });

    const token = signToken(user.id, user.email);
    res.status(201).json({ token, user });
  } catch (err) {
    next(err);
  }
}

export async function login(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = loginSchema.parse(req.body);

    const user = await prisma.user.findUnique({
      where: { email: parsed.email },
    });
    if (!user) {
      throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
    }

    const isMatch = await bcrypt.compare(parsed.password, user.passwordHash);
    if (!isMatch) {
      throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
    }

    const token = signToken(user.id, user.email);
    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        isDemo: user.isDemo,
        createdAt: user.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getMe(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: {
        id: true,
        name: true,
        email: true,
        isDemo: true,
        createdAt: true,
        ratings: {
          orderBy: { updatedAt: 'desc' },
          include: {
            movie: {
              select: {
                id: true,
                title: true,
                releaseYear: true,
                posterPath: true,
                posterUrl: true,
                genres: { include: { genre: true } },
              },
            },
          },
        },
        _count: {
          select: {
            ratings: true,
            reviews: true,
            watchlist: true,
          },
        },
      },
    });

    if (!user) {
      throw new AppError('User account not found.', 404, 'USER_NOT_FOUND');
    }

    const avgRatingGiven =
      user.ratings.length > 0
        ? Number(
            (
              user.ratings.reduce((acc, r) => acc + r.score, 0) / user.ratings.length
            ).toFixed(2)
          )
        : 0;

    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        isDemo: user.isDemo,
        createdAt: user.createdAt,
        stats: {
          ratingsCount: user._count.ratings,
          reviewsCount: user._count.reviews,
          watchlistCount: user._count.watchlist,
          avgRatingGiven,
        },
        recentRatings: user.ratings.slice(0, 10).map((r) => ({
          id: r.id,
          movieId: r.movieId,
          score: r.score,
          updatedAt: r.updatedAt,
          movie: {
            id: r.movie.id,
            title: r.movie.title,
            releaseYear: r.movie.releaseYear,
            posterPath: r.movie.posterPath,
            posterUrl: r.movie.posterUrl,
            genres: r.movie.genres.map((g) => g.genre.name),
          },
        })),
      },
    });
  } catch (err) {
    next(err);
  }
}
