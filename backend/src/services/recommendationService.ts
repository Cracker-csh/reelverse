import { prisma } from '../utils/prisma';

export interface MovieCandidate {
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
}

export interface UserRatingRecord {
  userId: number;
  movieId: number;
  score: number;
}

export interface GenreAffinity {
  genre: string;
  score: number;
  ratingCount: number;
  averageGiven: number;
}

export interface RecommendedMovieItem {
  movie: MovieCandidate;
  hybridScore: number;
  matchPercentage: number;
  contentScore: number;
  collaborativeScore: number | null;
  communityScore: number;
  explanation: string;
  reasons: string[];
}

export interface BecauseYouLikedGroup {
  anchorMovie: {
    id: number;
    title: string;
    releaseYear: number;
    userScore: number;
    genres: string[];
  };
  recommendations: RecommendedMovieItem[];
}

export interface RecommendationResponse {
  coldStart: boolean;
  userRatingsCount: number;
  ratingsRequiredForFullPersonalization: number;
  ratingsNeeded: number;
  favoriteGenres: GenreAffinity[];
  recommendedForYou: RecommendedMovieItem[];
  becauseYouLiked: BecauseYouLikedGroup[];
  similarMovies: RecommendedMovieItem[];
  popularInFavouriteGenres: RecommendedMovieItem[];
  highlyRatedMovies: RecommendedMovieItem[];
  algorithmInfo: {
    formulaWithCollab: string;
    formulaWithoutCollab: string;
    minSharedRatingsForCF: number;
    coldStartThreshold: number;
    bayesianPriorCount: number;
  };
}

export const COLD_START_THRESHOLD = 3;
export const MIN_SHARED_RATINGS_FOR_CF = 2;
export const BAYESIAN_PRIOR_M = 3;

/**
 * Computes Bayesian damped average rating in [1, 5] and normalizes to [0, 1].
 * Prevents single-rating outliers from dominating community quality scores.
 */
export function computeBayesianCommunityScore(
  avgRating: number,
  ratingCount: number,
  globalMean = 3.8
): number {
  if (ratingCount === 0) {
    return (globalMean - 1) / 4;
  }
  const bayesian =
    (ratingCount * avgRating + BAYESIAN_PRIOR_M * globalMean) /
    (ratingCount + BAYESIAN_PRIOR_M);
  return Math.max(0, Math.min(1, (bayesian - 1) / 4));
}

/**
 * Builds a user's weighted genre affinity profile from their rating history.
 * Higher ratings (4-5 stars) contribute strongly positive weights;
 * neutral ratings (3 stars) contribute mildly; low ratings (1-2 stars) penalize.
 */
export function buildUserGenreProfile(
  userRatings: Array<{ movieId: number; score: number }>,
  movieGenresMap: Map<number, string[]>
): {
  positiveVector: Map<string, number>;
  affinities: GenreAffinity[];
} {
  const rawSums = new Map<string, number>();
  const scoreTotals = new Map<string, number>();
  const counts = new Map<string, number>();

  for (const rating of userRatings) {
    const genres = movieGenresMap.get(rating.movieId) ?? [];
    // Weight function: 5 -> +3.0, 4 -> +2.0, 3 -> +0.8, 2 -> -0.6, 1 -> -1.4
    const weight =
      rating.score >= 4
        ? rating.score - 2
        : rating.score === 3
          ? 0.8
          : (rating.score - 3) * 0.7;

    for (const genre of genres) {
      rawSums.set(genre, (rawSums.get(genre) ?? 0) + weight);
      scoreTotals.set(genre, (scoreTotals.get(genre) ?? 0) + rating.score);
      counts.set(genre, (counts.get(genre) ?? 0) + 1);
    }
  }

  const positiveVector = new Map<string, number>();
  const affinities: GenreAffinity[] = [];

  for (const [genre, raw] of rawSums.entries()) {
    const clamped = Math.max(0, raw);
    if (clamped > 0) {
      positiveVector.set(genre, clamped);
    }
    const count = counts.get(genre) ?? 1;
    affinities.push({
      genre,
      score: Number(raw.toFixed(2)),
      ratingCount: count,
      averageGiven: Number(((scoreTotals.get(genre) ?? 0) / count).toFixed(2)),
    });
  }

  affinities.sort((a, b) => b.score - a.score || b.averageGiven - a.averageGiven);
  return { positiveVector, affinities };
}

/**
 * Content-Based Filtering:
 * Cosine similarity between user's positive genre affinity vector and candidate movie's genre vector.
 */
export function computeContentSimilarity(
  positiveVector: Map<string, number>,
  candidateGenres: string[]
): { score: number; matchedGenres: string[] } {
  if (positiveVector.size === 0 || candidateGenres.length === 0) {
    return { score: 0, matchedGenres: [] };
  }

  let dotProduct = 0;
  let userNormSq = 0;
  const matchedGenres: string[] = [];

  for (const val of positiveVector.values()) {
    userNormSq += val * val;
  }

  for (const genre of candidateGenres) {
    const weight = positiveVector.get(genre) ?? 0;
    if (weight > 0) {
      dotProduct += weight;
      matchedGenres.push(genre);
    }
  }

  const movieNorm = Math.sqrt(candidateGenres.length);
  const userNorm = Math.sqrt(userNormSq);

  if (userNorm === 0 || movieNorm === 0) {
    return { score: 0, matchedGenres: [] };
  }

  const cosine = dotProduct / (userNorm * movieNorm);
  return {
    score: Math.max(0, Math.min(1, cosine)),
    matchedGenres: matchedGenres.sort(
      (a, b) => (positiveVector.get(b) ?? 0) - (positiveVector.get(a) ?? 0)
    ),
  };
}

/**
 * Item-Based Collaborative Filtering:
 * Computes adjusted cosine similarity between two movies using co-rated users.
 * Enforces MIN_SHARED_RATINGS_FOR_CF to prevent noisy recommendations from sparse overlap.
 */
export function computeItemSimilarity(
  movieA: number,
  movieB: number,
  ratingsByMovie: Map<number, Map<number, number>>,
  userMeans: Map<number, number>
): { similarity: number; sharedUsers: number } {
  const ratingsA = ratingsByMovie.get(movieA);
  const ratingsB = ratingsByMovie.get(movieB);
  if (!ratingsA || !ratingsB) {
    return { similarity: 0, sharedUsers: 0 };
  }

  const commonUsers: number[] = [];
  for (const userId of ratingsA.keys()) {
    if (ratingsB.has(userId)) {
      commonUsers.push(userId);
    }
  }

  if (commonUsers.length < MIN_SHARED_RATINGS_FOR_CF) {
    return { similarity: 0, sharedUsers: commonUsers.length };
  }

  let numerator = 0;
  let denomA = 0;
  let denomB = 0;

  for (const userId of commonUsers) {
    const mean = userMeans.get(userId) ?? 3.5;
    const diffA = (ratingsA.get(userId) ?? mean) - mean;
    const diffB = (ratingsB.get(userId) ?? mean) - mean;
    numerator += diffA * diffB;
    denomA += diffA * diffA;
    denomB += diffB * diffB;
  }

  let rawSim = 0;
  if (denomA > 0 && denomB > 0) {
    rawSim = numerator / (Math.sqrt(denomA) * Math.sqrt(denomB));
  } else {
    // Fallback to raw cosine when users gave uniform ratings
    let rawNum = 0;
    let rawDA = 0;
    let rawDB = 0;
    for (const userId of commonUsers) {
      const a = ratingsA.get(userId) ?? 0;
      const b = ratingsB.get(userId) ?? 0;
      rawNum += a * b;
      rawDA += a * a;
      rawDB += b * b;
    }
    rawSim = rawDA > 0 && rawDB > 0 ? rawNum / (Math.sqrt(rawDA) * Math.sqrt(rawDB)) : 0;
  }

  // Significance shrinkage: dampens pairs with small co-rating count
  const shrinkage = commonUsers.length / (commonUsers.length + 2);
  return {
    similarity: Math.max(-1, Math.min(1, rawSim * shrinkage)),
    sharedUsers: commonUsers.length,
  };
}

/**
 * Pure Hybrid Scoring Engine (unit-testable without database dependency).
 */
export function generateHybridRecommendations(params: {
  targetUserId: number | null;
  movies: MovieCandidate[];
  allRatings: UserRatingRecord[];
}): RecommendationResponse {
  const { targetUserId, movies, allRatings } = params;

  const movieMap = new Map<number, MovieCandidate>();
  const movieGenresMap = new Map<number, string[]>();
  for (const m of movies) {
    movieMap.set(m.id, m);
    movieGenresMap.set(m.id, m.genres);
  }

  const globalMean =
    allRatings.length > 0
      ? allRatings.reduce((acc, r) => acc + r.score, 0) / allRatings.length
      : 3.8;

  const maxPopularity = Math.max(1, ...movies.map((m) => m.popularity));

  // Build user rating indexes
  const ratingsByMovie = new Map<number, Map<number, number>>();
  const userSum = new Map<number, number>();
  const userCount = new Map<number, number>();
  const targetUserRatings: Array<{ movieId: number; score: number }> = [];
  const ratedMovieIds = new Set<number>();

  for (const r of allRatings) {
    if (!ratingsByMovie.has(r.movieId)) {
      ratingsByMovie.set(r.movieId, new Map());
    }
    ratingsByMovie.get(r.movieId)!.set(r.userId, r.score);
    userSum.set(r.userId, (userSum.get(r.userId) ?? 0) + r.score);
    userCount.set(r.userId, (userCount.get(r.userId) ?? 0) + 1);

    if (targetUserId !== null && r.userId === targetUserId) {
      targetUserRatings.push({ movieId: r.movieId, score: r.score });
      ratedMovieIds.add(r.movieId);
    }
  }

  const userMeans = new Map<number, number>();
  for (const [uid, sum] of userSum.entries()) {
    userMeans.set(uid, sum / (userCount.get(uid) ?? 1));
  }

  const userRatingsCount = targetUserRatings.length;
  const coldStart = targetUserId === null || userRatingsCount < COLD_START_THRESHOLD;
  const ratingsNeeded = Math.max(0, COLD_START_THRESHOLD - userRatingsCount);

  const { positiveVector, affinities } = buildUserGenreProfile(
    targetUserRatings,
    movieGenresMap
  );

  const candidateMovies = movies.filter((m) => !ratedMovieIds.has(m.id));
  const scoredCandidates: RecommendedMovieItem[] = [];

  for (const candidate of candidateMovies) {
    const communityScore = computeBayesianCommunityScore(
      candidate.avgRating,
      candidate.ratingCount,
      globalMean
    );
    const popNorm = candidate.popularity / maxPopularity;

    if (userRatingsCount === 0) {
      // Pure cold start: popular & highly rated movies
      const coldScore = 0.65 * communityScore + 0.35 * popNorm;
      const reasons: string[] = [];
      if (candidate.ratingCount >= 3 && candidate.avgRating >= 4.0) {
        reasons.push(`Highly rated by community (${candidate.avgRating.toFixed(1)}/5)`);
      }
      if (candidate.popularity >= maxPopularity * 0.7) {
        reasons.push('Trending across Reelverse viewers');
      }
      if (reasons.length === 0) {
        reasons.push(`Standout ${candidate.genres.slice(0, 2).join(' & ')} release`);
      }

      scoredCandidates.push({
        movie: candidate,
        hybridScore: Number(coldScore.toFixed(4)),
        matchPercentage: Math.round(Math.min(98, Math.max(62, coldScore * 100))),
        contentScore: 0,
        collaborativeScore: null,
        communityScore: Number(communityScore.toFixed(4)),
        explanation:
          candidate.ratingCount >= 3
            ? `Popular community favourite (${candidate.avgRating.toFixed(1)}★ from ${candidate.ratingCount} ratings). Rate 3 movies to personalize.`
            : `Featured ${candidate.genres.slice(0, 2).join(' & ')} selection. Rate 3 movies to unlock tailored recommendations.`,
        reasons,
      });
      continue;
    }

    // Content-Based Filtering
    const { score: contentScore, matchedGenres } = computeContentSimilarity(
      positiveVector,
      candidate.genres
    );

    // Item-Based Collaborative Filtering
    let weightedCollabSum = 0;
    let simWeightSum = 0;
    let bestAnchorTitle: string | null = null;
    let bestAnchorContribution = 0;

    for (const ur of targetUserRatings) {
      const { similarity } = computeItemSimilarity(
        candidate.id,
        ur.movieId,
        ratingsByMovie,
        userMeans
      );
      if (similarity > 0.05) {
        weightedCollabSum += similarity * ur.score;
        simWeightSum += similarity;
        const contribution = similarity * ur.score;
        if (contribution > bestAnchorContribution) {
          bestAnchorContribution = contribution;
          bestAnchorTitle = movieMap.get(ur.movieId)?.title ?? null;
        }
      }
    }

    const collaborativeScore =
      simWeightSum > 0
        ? Math.max(0, Math.min(1, (weightedCollabSum / simWeightSum - 1) / 4))
        : null;

    // Documented Hybrid Combination Formula:
    // Content-based filtering is always the primary driver.
    // With CF signal:    0.50 * Content + 0.30 * Collaborative + 0.20 * Community
    // Without CF signal: 0.72 * Content + 0.28 * Community
    const hybridScore =
      collaborativeScore !== null
        ? 0.5 * contentScore + 0.3 * collaborativeScore + 0.2 * communityScore
        : 0.72 * contentScore + 0.28 * communityScore;

    const reasons: string[] = [];
    if (matchedGenres.length > 0 && contentScore >= 0.35) {
      reasons.push(`Matches your affinity for ${matchedGenres.slice(0, 2).join(' & ')}`);
    }
    if (collaborativeScore !== null && bestAnchorTitle) {
      reasons.push(`Viewers who liked "${bestAnchorTitle}" rated this highly`);
    }
    if (candidate.ratingCount >= 3 && candidate.avgRating >= 4.0) {
      reasons.push(`Strong community rating (${candidate.avgRating.toFixed(1)}★)`);
    }

    let explanation = '';
    if (matchedGenres.length > 0 && collaborativeScore !== null && bestAnchorTitle) {
      explanation = `Recommended because you rate ${matchedGenres.slice(0, 2).join(' & ')} highly and viewers of "${bestAnchorTitle}" enjoyed it.`;
    } else if (matchedGenres.length > 0) {
      explanation = `Recommended because you frequently rate ${matchedGenres.slice(0, 2).join(' & ')} movies highly.`;
    } else if (bestAnchorTitle) {
      explanation = `Recommended based on similar rating patterns to "${bestAnchorTitle}".`;
    } else {
      explanation = `Strong community ratings (${candidate.avgRating.toFixed(1)}★) with broad appeal.`;
    }

    scoredCandidates.push({
      movie: candidate,
      hybridScore: Number(hybridScore.toFixed(4)),
      matchPercentage: Math.round(Math.min(99, Math.max(45, hybridScore * 100))),
      contentScore: Number(contentScore.toFixed(4)),
      collaborativeScore:
        collaborativeScore !== null ? Number(collaborativeScore.toFixed(4)) : null,
      communityScore: Number(communityScore.toFixed(4)),
      explanation,
      reasons,
    });
  }

  scoredCandidates.sort((a, b) => b.hybridScore - a.hybridScore);

  const recommendedForYou = scoredCandidates.slice(0, 8);

  // "Because You Liked These Movies"
  const topRatedAnchors = targetUserRatings
    .filter((r) => r.score >= 4)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const becauseYouLiked: BecauseYouLikedGroup[] = [];
  for (const anchor of topRatedAnchors) {
    const anchorMovie = movieMap.get(anchor.movieId);
    if (!anchorMovie) continue;

    const anchorGenres = new Set(anchorMovie.genres);
    const related = candidateMovies
      .map((cand) => {
        const overlap = cand.genres.filter((g) => anchorGenres.has(g));
        const jaccard =
          overlap.length /
          Math.max(1, new Set([...anchorMovie.genres, ...cand.genres]).size);
        const { similarity } = computeItemSimilarity(
          cand.id,
          anchorMovie.id,
          ratingsByMovie,
          userMeans
        );
        const community = computeBayesianCommunityScore(
          cand.avgRating,
          cand.ratingCount,
          globalMean
        );
        const collabNorm = similarity > 0 ? similarity : 0;
        const score = 0.55 * jaccard + 0.25 * collabNorm + 0.2 * community;

        return {
          movie: cand,
          hybridScore: Number(score.toFixed(4)),
          matchPercentage: Math.round(Math.min(98, Math.max(50, score * 100))),
          contentScore: Number(jaccard.toFixed(4)),
          collaborativeScore: similarity > 0 ? Number(similarity.toFixed(4)) : null,
          communityScore: Number(community.toFixed(4)),
          explanation:
            overlap.length > 0
              ? `Shares ${overlap.join(' & ')} DNA with "${anchorMovie.title}".`
              : `Co-enjoyed by fans of "${anchorMovie.title}".`,
          reasons: [
            overlap.length > 0
              ? `Shared genres: ${overlap.join(', ')}`
              : 'Collaborative audience overlap',
          ],
        } satisfies RecommendedMovieItem;
      })
      .filter((item) => item.contentScore > 0 || (item.collaborativeScore ?? 0) > 0.1)
      .sort((a, b) => b.hybridScore - a.hybridScore)
      .slice(0, 4);

    if (related.length > 0) {
      becauseYouLiked.push({
        anchorMovie: {
          id: anchorMovie.id,
          title: anchorMovie.title,
          releaseYear: anchorMovie.releaseYear,
          userScore: anchor.score,
          genres: anchorMovie.genres,
        },
        recommendations: related,
      });
    }
  }

  // "Similar Movies" (content + collaborative similarity to top rated or top popular movie)
  const similarMovies = scoredCandidates
    .filter((item) => item.contentScore >= 0.35 || (item.collaborativeScore ?? 0) >= 0.45)
    .slice(0, 6);

  // "Popular in Your Favourite Genres"
  const topGenreNames = new Set(
    affinities.filter((a) => a.score > 0).slice(0, 3).map((a) => a.genre)
  );
  const popularInFavouriteGenres = (
    topGenreNames.size > 0
      ? scoredCandidates.filter((item) =>
          item.movie.genres.some((g) => topGenreNames.has(g))
        )
      : scoredCandidates
  )
    .slice()
    .sort((a, b) => b.movie.popularity - a.movie.popularity)
    .slice(0, 6);

  // "Highly Rated Movies" (respecting minimum 3 ratings for statistical reliability)
  const highlyRatedMovies = scoredCandidates
    .filter((item) => item.movie.ratingCount >= 3)
    .slice()
    .sort(
      (a, b) =>
        computeBayesianCommunityScore(b.movie.avgRating, b.movie.ratingCount, globalMean) -
        computeBayesianCommunityScore(a.movie.avgRating, a.movie.ratingCount, globalMean)
    )
    .slice(0, 6);

  return {
    coldStart,
    userRatingsCount,
    ratingsRequiredForFullPersonalization: COLD_START_THRESHOLD,
    ratingsNeeded,
    favoriteGenres: affinities.slice(0, 5),
    recommendedForYou,
    becauseYouLiked,
    similarMovies: similarMovies.length > 0 ? similarMovies : recommendedForYou.slice(0, 6),
    popularInFavouriteGenres,
    highlyRatedMovies,
    algorithmInfo: {
      formulaWithCollab: '0.50 * Content + 0.30 * Collaborative + 0.20 * BayesianCommunity',
      formulaWithoutCollab: '0.72 * Content + 0.28 * BayesianCommunity',
      minSharedRatingsForCF: MIN_SHARED_RATINGS_FOR_CF,
      coldStartThreshold: COLD_START_THRESHOLD,
      bayesianPriorCount: BAYESIAN_PRIOR_M,
    },
  };
}

/**
 * Fetches movies and ratings from SQLite via Prisma and computes recommendations.
 */
export async function getRecommendationsForUser(
  userId: number | null
): Promise<RecommendationResponse> {
  const [moviesRaw, allRatings] = await Promise.all([
    prisma.movie.findMany({
      include: {
        genres: { include: { genre: true } },
        ratings: { select: { score: true } },
      },
    }),
    prisma.rating.findMany({
      select: { userId: true, movieId: true, score: true },
    }),
  ]);

  const movies: MovieCandidate[] = moviesRaw.map((m) => {
    const ratingCount = m.ratings.length;
    const avgRating =
      ratingCount > 0
        ? m.ratings.reduce((acc, r) => acc + r.score, 0) / ratingCount
        : 0;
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
      avgRating: Number(avgRating.toFixed(2)),
      ratingCount,
    };
  });

  return generateHybridRecommendations({
    targetUserId: userId,
    movies,
    allRatings,
  });
}

/**
 * Returns movies similar to a specific movie for the Movie Details page.
 */
export async function getSimilarMoviesForMovie(
  movieId: number,
  limit = 4
): Promise<RecommendedMovieItem[]> {
  const [moviesRaw, allRatings] = await Promise.all([
    prisma.movie.findMany({
      include: {
        genres: { include: { genre: true } },
        ratings: { select: { score: true } },
      },
    }),
    prisma.rating.findMany({
      select: { userId: true, movieId: true, score: true },
    }),
  ]);

  const target = moviesRaw.find((m) => m.id === movieId);
  if (!target) return [];

  const targetGenres = new Set(target.genres.map((g) => g.genre.name));
  const ratingsByMovie = new Map<number, Map<number, number>>();
  const userSum = new Map<number, number>();
  const userCount = new Map<number, number>();

  for (const r of allRatings) {
    if (!ratingsByMovie.has(r.movieId)) ratingsByMovie.set(r.movieId, new Map());
    ratingsByMovie.get(r.movieId)!.set(r.userId, r.score);
    userSum.set(r.userId, (userSum.get(r.userId) ?? 0) + r.score);
    userCount.set(r.userId, (userCount.get(r.userId) ?? 0) + 1);
  }

  const userMeans = new Map<number, number>();
  for (const [uid, sum] of userSum.entries()) {
    userMeans.set(uid, sum / (userCount.get(uid) ?? 1));
  }

  const globalMean =
    allRatings.length > 0
      ? allRatings.reduce((acc, r) => acc + r.score, 0) / allRatings.length
      : 3.8;

  return moviesRaw
    .filter((m) => m.id !== movieId)
    .map((m) => {
      const genres = m.genres.map((g) => g.genre.name);
      const overlap = genres.filter((g) => targetGenres.has(g));
      const unionSize = new Set([...targetGenres, ...genres]).size;
      const contentScore = unionSize > 0 ? overlap.length / unionSize : 0;

      const { similarity } = computeItemSimilarity(
        movieId,
        m.id,
        ratingsByMovie,
        userMeans
      );
      const collabScore = similarity > 0 ? similarity : null;

      const ratingCount = m.ratings.length;
      const avgRating =
        ratingCount > 0
          ? m.ratings.reduce((acc, r) => acc + r.score, 0) / ratingCount
          : 0;
      const communityScore = computeBayesianCommunityScore(
        avgRating,
        ratingCount,
        globalMean
      );

      const hybridScore =
        collabScore !== null
          ? 0.55 * contentScore + 0.25 * collabScore + 0.2 * communityScore
          : 0.72 * contentScore + 0.28 * communityScore;

      const candidate: MovieCandidate = {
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
        genres,
        avgRating: Number(avgRating.toFixed(2)),
        ratingCount,
      };

      return {
        movie: candidate,
        hybridScore: Number(hybridScore.toFixed(4)),
        matchPercentage: Math.round(Math.min(98, Math.max(45, hybridScore * 100))),
        contentScore: Number(contentScore.toFixed(4)),
        collaborativeScore: collabScore !== null ? Number(collabScore.toFixed(4)) : null,
        communityScore: Number(communityScore.toFixed(4)),
        explanation:
          overlap.length > 0
            ? `Shares ${overlap.join(' & ')} themes with ${target.title}.`
            : `Frequently appreciated alongside ${target.title}.`,
        reasons: overlap.length > 0 ? [`Shared genres: ${overlap.join(', ')}`] : ['Audience overlap'],
      } satisfies RecommendedMovieItem;
    })
    .sort((a, b) => b.hybridScore - a.hybridScore)
    .slice(0, limit);
}
