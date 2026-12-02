import { NextFunction, Request, Response } from 'express';
import { prisma } from '../utils/prisma';
import { AppError } from '../utils/errors';
import { movieListQuerySchema } from '../validators/schemas';
import { AuthenticatedRequest } from '../middleware/auth';
import { getSimilarMoviesForMovie } from '../services/recommendationService';
import { resolveAndPersistTmdbPoster } from '../services/posterService';

interface FormattedMovie {
  id: number;
  title: string;
  description: string;
  releaseYear: number;
  duration: number;
  director: string;
  posterPath: string;
  posterUrl: string | null;
  tagline: string | null;
  popularity: number;
  genres: string[];
  avgRating: number;
  ratingCount: number;
  reviewCount: number;
  userRating: number | null;
  userRatingId: number | null;
  inWatchlist: boolean;
}

export async function listMovies(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = movieListQuerySchema.parse(req.query);
    const userId = req.user?.userId;

    const whereClause: Record<string, unknown> = {};
    if (query.q) {
      whereClause.OR = [
        { title: { contains: query.q } },
        { director: { contains: query.q } },
      ];
    }
    if (query.year) {
      whereClause.releaseYear = query.year;
    }
    if (query.genre && query.genre.toLowerCase() !== 'all') {
      whereClause.genres = {
        some: {
          genre: {
            name: { equals: query.genre },
          },
        },
      };
    }

    const moviesRaw = await prisma.movie.findMany({
      where: whereClause,
      include: {
        genres: { include: { genre: true } },
        ratings: { select: { id: true, userId: true, score: true } },
        _count: { select: { reviews: true } },
        ...(userId
          ? {
              watchlist: {
                where: { userId },
                select: { id: true },
              },
            }
          : {}),
      },
    });

    let formatted: FormattedMovie[] = moviesRaw.map((m) => {
      const ratingCount = m.ratings.length;
      const avgRating =
        ratingCount > 0
          ? Number(
              (
                m.ratings.reduce((sum, r) => sum + r.score, 0) / ratingCount
              ).toFixed(2)
            )
          : 0;
      const userRatingRecord = userId
        ? m.ratings.find((r) => r.userId === userId)
        : undefined;

      return {
        id: m.id,
        title: m.title,
        description: m.description,
        releaseYear: m.releaseYear,
        duration: m.duration,
        director: m.director,
        posterPath: m.posterPath,
        posterUrl: m.posterUrl,
        tagline: m.tagline,
        popularity: m.popularity,
        genres: m.genres.map((mg) => mg.genre.name),
        avgRating,
        ratingCount,
        reviewCount: m._count.reviews,
        userRating: userRatingRecord?.score ?? null,
        userRatingId: userRatingRecord?.id ?? null,
        inWatchlist: Boolean(
          'watchlist' in m && Array.isArray(m.watchlist) && m.watchlist.length > 0
        ),
      };
    });

    if (query.minRating && query.minRating > 0) {
      formatted = formatted.filter((m) => m.avgRating >= query.minRating!);
    }

    const dir = query.order === 'asc' ? 1 : -1;
    formatted.sort((a, b) => {
      switch (query.sort) {
        case 'rating':
          return (a.avgRating - b.avgRating) * dir || (a.ratingCount - b.ratingCount) * dir;
        case 'year':
          return (a.releaseYear - b.releaseYear) * dir;
        case 'title':
          return a.title.localeCompare(b.title) * dir;
        case 'popularity':
        default:
          return (a.popularity - b.popularity) * dir;
      }
    });

    const total = formatted.length;
    const totalPages = Math.max(1, Math.ceil(total / query.limit));
    const offset = (query.page - 1) * query.limit;
    const movies = formatted.slice(offset, offset + query.limit);

    res.json({
      movies,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages,
        hasMore: query.page < totalPages,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function searchMovies(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  return listMovies(req, res, next);
}

export async function listGenres(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const genres = await prisma.genre.findMany({
      include: {
        _count: { select: { movies: true } },
      },
      orderBy: { name: 'asc' },
    });

    const yearsRaw = await prisma.movie.findMany({
      select: { releaseYear: true },
      distinct: ['releaseYear'],
      orderBy: { releaseYear: 'desc' },
    });

    res.json({
      genres: genres.map((g) => ({
        id: g.id,
        name: g.name,
        movieCount: g._count.movies,
      })),
      years: yearsRaw.map((y) => y.releaseYear),
    });
  } catch (err) {
    next(err);
  }
}

export async function getMovieById(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const movieId = Number(req.params.id);
    if (!Number.isInteger(movieId) || movieId <= 0) {
      throw new AppError('Invalid movie ID.', 400, 'INVALID_ID');
    }

    const userId = req.user?.userId;

    const movie = await prisma.movie.findUnique({
      where: { id: movieId },
      include: {
        genres: { include: { genre: true } },
        ratings: {
          select: { id: true, userId: true, score: true, isDemo: true },
        },
        reviews: {
          orderBy: { createdAt: 'desc' },
          include: {
            user: { select: { id: true, name: true, isDemo: true } },
          },
        },
      },
    });

    if (!movie) {
      throw new AppError('Movie not found.', 404, 'MOVIE_NOT_FOUND');
    }

    let posterUrl = movie.posterUrl;
    if (!posterUrl) {
      posterUrl = await resolveAndPersistTmdbPoster(
        movie.id,
        movie.title,
        movie.releaseYear
      );
    }

    const ratingCount = movie.ratings.length;
    const avgRating =
      ratingCount > 0
        ? Number(
            (
              movie.ratings.reduce((sum, r) => sum + r.score, 0) / ratingCount
            ).toFixed(2)
          )
        : 0;

    const ratingDistribution = [5, 4, 3, 2, 1].map((star) => {
      const count = movie.ratings.filter((r) => r.score === star).length;
      return {
        star,
        count,
        percentage: ratingCount > 0 ? Math.round((count / ratingCount) * 100) : 0,
      };
    });

    const userRatingRecord = userId
      ? movie.ratings.find((r) => r.userId === userId)
      : undefined;

    let inWatchlist = false;
    if (userId) {
      const wl = await prisma.watchlist.findUnique({
        where: { userId_movieId: { userId, movieId } },
      });
      inWatchlist = Boolean(wl);
    }

    const ratingByUser = new Map(movie.ratings.map((r) => [r.userId, r.score]));
    const similarMovies = await getSimilarMoviesForMovie(movieId, 4);

    res.json({
      movie: {
        id: movie.id,
        title: movie.title,
        description: movie.description,
        releaseYear: movie.releaseYear,
        duration: movie.duration,
        director: movie.director,
        posterPath: movie.posterPath,
        posterUrl,
        tagline: movie.tagline,
        popularity: movie.popularity,
        genres: movie.genres.map((mg) => mg.genre.name),
        avgRating,
        ratingCount,
        ratingDistribution,
        userRating: userRatingRecord?.score ?? null,
        userRatingId: userRatingRecord?.id ?? null,
        inWatchlist,
        reviews: movie.reviews.map((rev) => ({
          id: rev.id,
          content: rev.content,
          isDemo: rev.isDemo,
          createdAt: rev.createdAt,
          user: rev.user,
          authorScore: ratingByUser.get(rev.userId) ?? null,
        })),
      },
      similarMovies,
    });
  } catch (err) {
    next(err);
  }
}
