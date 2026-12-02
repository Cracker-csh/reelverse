import { prisma } from '../utils/prisma';

export const MIN_RATINGS_THRESHOLD_TOP_MOVIE = 3;

export async function getAnalyticsOverview() {
  const [totalMovies, totalUsers, totalReviews, ratings, genresWithMovies] =
    await Promise.all([
      prisma.movie.count(),
      prisma.user.count(),
      prisma.review.count(),
      prisma.rating.findMany({
        select: {
          score: true,
          isDemo: true,
          movieId: true,
          movie: {
            select: {
              id: true,
              title: true,
              releaseYear: true,
              posterPath: true,
              posterUrl: true,
            },
          },
        },
      }),
      prisma.genre.findMany({
        include: {
          movies: {
            include: {
              movie: {
                include: {
                  ratings: { select: { score: true } },
                },
              },
            },
          },
        },
      }),
    ]);

  const totalRatings = ratings.length;
  const demoRatingsCount = ratings.filter((r) => r.isDemo).length;
  const userRatingsCount = totalRatings - demoRatingsCount;

  const overallAverageRating =
    totalRatings > 0
      ? Number(
          (ratings.reduce((sum, r) => sum + r.score, 0) / totalRatings).toFixed(2)
        )
      : 0;

  // Most popular genre by total rating volume (fallback to movie count if 0 ratings)
  let mostPopularGenre: { name: string; ratingCount: number; movieCount: number } | null =
    null;

  for (const g of genresWithMovies) {
    const ratingCount = g.movies.reduce(
      (acc, mg) => acc + mg.movie.ratings.length,
      0
    );
    const movieCount = g.movies.length;
    if (
      !mostPopularGenre ||
      ratingCount > mostPopularGenre.ratingCount ||
      (ratingCount === mostPopularGenre.ratingCount &&
        movieCount > mostPopularGenre.movieCount)
    ) {
      mostPopularGenre = { name: g.name, ratingCount, movieCount };
    }
  }

  // Highest-rated movie meeting minimum rating threshold (>= 3 ratings)
  const movieRatingMap = new Map<
    number,
    {
      id: number;
      title: string;
      releaseYear: number;
      posterPath: string;
      posterUrl: string | null;
      sum: number;
      count: number;
    }
  >();

  for (const r of ratings) {
    const entry = movieRatingMap.get(r.movieId) ?? {
      id: r.movie.id,
      title: r.movie.title,
      releaseYear: r.movie.releaseYear,
      posterPath: r.movie.posterPath,
      posterUrl: r.movie.posterUrl,
      sum: 0,
      count: 0,
    };
    entry.sum += r.score;
    entry.count += 1;
    movieRatingMap.set(r.movieId, entry);
  }

  const qualifiedMovies = Array.from(movieRatingMap.values())
    .filter((m) => m.count >= MIN_RATINGS_THRESHOLD_TOP_MOVIE)
    .map((m) => ({
      id: m.id,
      title: m.title,
      releaseYear: m.releaseYear,
      posterPath: m.posterPath,
      posterUrl: m.posterUrl,
      avgRating: Number((m.sum / m.count).toFixed(2)),
      ratingCount: m.count,
    }))
    .sort((a, b) => b.avgRating - a.avgRating || b.ratingCount - a.ratingCount);

  return {
    totalMovies,
    totalUsers,
    totalRatings,
    demoRatingsCount,
    userRatingsCount,
    totalReviews,
    overallAverageRating,
    mostPopularGenre,
    highestRatedMovie: qualifiedMovies[0] ?? null,
    minRatingsThreshold: MIN_RATINGS_THRESHOLD_TOP_MOVIE,
    hasSufficientData: totalRatings > 0,
  };
}

export async function getRatingsAnalytics() {
  const [ratings, moviesWithReviews, usersWithRatings] = await Promise.all([
    prisma.rating.findMany({
      include: {
        movie: {
          select: { id: true, title: true, releaseYear: true },
        },
      },
    }),
    prisma.movie.findMany({
      include: {
        _count: { select: { reviews: true, ratings: true } },
        ratings: { select: { score: true } },
        genres: { include: { genre: true } },
      },
    }),
    prisma.user.findMany({
      select: {
        id: true,
        name: true,
        isDemo: true,
        ratings: { select: { score: true } },
      },
    }),
  ]);

  // 1-5 Star Distribution with demo vs live split
  const distribution = [1, 2, 3, 4, 5].map((star) => {
    const matching = ratings.filter((r) => r.score === star);
    const demoCount = matching.filter((r) => r.isDemo).length;
    const liveCount = matching.length - demoCount;
    return {
      star: `${star} Star${star > 1 ? 's' : ''}`,
      score: star,
      count: matching.length,
      demoCount,
      liveCount,
      percentage:
        ratings.length > 0
          ? Number(((matching.length / ratings.length) * 100).toFixed(1))
          : 0,
    };
  });

  // Top Rated Movies (enforcing minimum rating threshold)
  const topRatedMovies = moviesWithReviews
    .filter((m) => m.ratings.length >= MIN_RATINGS_THRESHOLD_TOP_MOVIE)
    .map((m) => {
      const avg =
        m.ratings.reduce((sum, r) => sum + r.score, 0) / m.ratings.length;
      return {
        id: m.id,
        title: m.title,
        releaseYear: m.releaseYear,
        posterPath: m.posterPath,
        posterUrl: m.posterUrl,
        avgRating: Number(avg.toFixed(2)),
        ratingCount: m.ratings.length,
        reviewCount: m._count.reviews,
        genres: m.genres.map((g) => g.genre.name),
      };
    })
    .sort((a, b) => b.avgRating - a.avgRating || b.ratingCount - a.ratingCount)
    .slice(0, 10);

  // Most Reviewed Movies
  const mostReviewedMovies = moviesWithReviews
    .filter((m) => m._count.reviews > 0)
    .map((m) => {
      const avg =
        m.ratings.length > 0
          ? m.ratings.reduce((sum, r) => sum + r.score, 0) / m.ratings.length
          : 0;
      return {
        id: m.id,
        title: m.title,
        releaseYear: m.releaseYear,
        posterPath: m.posterPath,
        posterUrl: m.posterUrl,
        reviewCount: m._count.reviews,
        ratingCount: m._count.ratings,
        avgRating: Number(avg.toFixed(2)),
      };
    })
    .sort((a, b) => b.reviewCount - a.reviewCount || b.ratingCount - a.ratingCount)
    .slice(0, 6);

  // User Rating Behavior
  const activeUsers = usersWithRatings.filter((u) => u.ratings.length > 0);
  const avgRatingsPerUser =
    activeUsers.length > 0
      ? Number((ratings.length / activeUsers.length).toFixed(1))
      : 0;

  let generousRaters = 0;
  let balancedRaters = 0;
  let criticalRaters = 0;

  for (const u of activeUsers) {
    const userAvg =
      u.ratings.reduce((s, r) => s + r.score, 0) / u.ratings.length;
    if (userAvg >= 4.0) generousRaters += 1;
    else if (userAvg >= 3.0) balancedRaters += 1;
    else criticalRaters += 1;
  }

  return {
    totalRatings: ratings.length,
    minRatingsThreshold: MIN_RATINGS_THRESHOLD_TOP_MOVIE,
    distribution,
    topRatedMovies,
    mostReviewedMovies,
    userBehavior: {
      activeRaters: activeUsers.length,
      avgRatingsPerUser,
      segments: [
        { label: 'Generous (>= 4.0★)', count: generousRaters },
        { label: 'Balanced (3.0 - 3.9★)', count: balancedRaters },
        { label: 'Critical (< 3.0★)', count: criticalRaters },
      ],
    },
  };
}

export async function getGenreAnalytics() {
  const genres = await prisma.genre.findMany({
    include: {
      movies: {
        include: {
          movie: {
            include: {
              ratings: { select: { score: true } },
            },
          },
        },
      },
    },
    orderBy: { name: 'asc' },
  });

  const genreStats = genres.map((g) => {
    const allScores: number[] = [];
    for (const mg of g.movies) {
      for (const r of mg.movie.ratings) {
        allScores.push(r.score);
      }
    }
    const ratingCount = allScores.length;
    const avgRating =
      ratingCount > 0
        ? Number(
            (allScores.reduce((acc, s) => acc + s, 0) / ratingCount).toFixed(2)
          )
        : 0;
    const highRatingShare =
      ratingCount > 0
        ? Number(
            ((allScores.filter((s) => s >= 4).length / ratingCount) * 100).toFixed(1)
          )
        : 0;

    return {
      genre: g.name,
      movieCount: g.movies.length,
      ratingCount,
      avgRating,
      highRatingShare,
    };
  });

  return {
    genres: genreStats.sort(
      (a, b) => b.avgRating - a.avgRating || b.ratingCount - a.ratingCount
    ),
  };
}

export async function getTrendsAnalytics() {
  const [movies, ratings] = await Promise.all([
    prisma.movie.findMany({
      include: { ratings: { select: { score: true } } },
      orderBy: { releaseYear: 'asc' },
    }),
    prisma.rating.findMany({
      select: { score: true, createdAt: true, isDemo: true },
      orderBy: { createdAt: 'asc' },
    }),
  ]);

  // Release Year / Era Analysis (grouped by 5-year periods or exact years if sparse)
  const yearMap = new Map<
    number,
    { year: number; movieCount: number; ratingSum: number; ratingCount: number }
  >();

  for (const m of movies) {
    const entry = yearMap.get(m.releaseYear) ?? {
      year: m.releaseYear,
      movieCount: 0,
      ratingSum: 0,
      ratingCount: 0,
    };
    entry.movieCount += 1;
    for (const r of m.ratings) {
      entry.ratingSum += r.score;
      entry.ratingCount += 1;
    }
    yearMap.set(m.releaseYear, entry);
  }

  const releaseYearAnalysis = Array.from(yearMap.values())
    .filter((y) => y.ratingCount > 0)
    .sort((a, b) => a.year - b.year)
    .map((y) => ({
      year: String(y.year),
      releaseYear: y.year,
      movieCount: y.movieCount,
      ratingCount: y.ratingCount,
      avgRating: Number((y.ratingSum / y.ratingCount).toFixed(2)),
    }));

  // Ratings Activity Over Time (grouped by YYYY-MM-DD)
  const activityMap = new Map<
    string,
    { date: string; totalCount: number; demoCount: number; liveCount: number; sum: number }
  >();

  for (const r of ratings) {
    const dateKey = r.createdAt.toISOString().slice(0, 10);
    const entry = activityMap.get(dateKey) ?? {
      date: dateKey,
      totalCount: 0,
      demoCount: 0,
      liveCount: 0,
      sum: 0,
    };
    entry.totalCount += 1;
    if (r.isDemo) entry.demoCount += 1;
    else entry.liveCount += 1;
    entry.sum += r.score;
    activityMap.set(dateKey, entry);
  }

  const ratingsActivity = Array.from(activityMap.values())
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((a) => ({
      date: a.date,
      label: a.date.slice(5),
      count: a.totalCount,
      demoCount: a.demoCount,
      liveCount: a.liveCount,
      avgScore: Number((a.sum / a.totalCount).toFixed(2)),
    }));

  return {
    releaseYearAnalysis,
    ratingsActivity,
  };
}
