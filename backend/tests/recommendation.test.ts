import { describe, expect, it } from 'vitest';
import {
  buildUserGenreProfile,
  computeBayesianCommunityScore,
  computeContentSimilarity,
  computeItemSimilarity,
  generateHybridRecommendations,
  MIN_SHARED_RATINGS_FOR_CF,
  MovieCandidate,
  UserRatingRecord,
} from '../src/services/recommendationService';

function makeMovie(
  id: number,
  title: string,
  genres: string[],
  avgRating = 4.2,
  ratingCount = 5,
  popularity = 80
): MovieCandidate {
  return {
    id,
    title,
    description: `${title} description`,
    releaseYear: 2020,
    duration: 120,
    director: 'Director',
    posterPath: `/api/posters/${id}`,
    posterUrl: null,
    tagline: null,
    popularity,
    genres,
    avgRating,
    ratingCount,
  };
}

describe('Recommendation Engine Unit Tests', () => {
  it('applies Bayesian smoothing so single-rating outliers do not dominate high-volume quality films', () => {
    const oneVoteFiveStar = computeBayesianCommunityScore(5.0, 1, 3.8);
    const tenVoteFourPointSeven = computeBayesianCommunityScore(4.7, 10, 3.8);
    expect(tenVoteFourPointSeven).toBeGreaterThan(oneVoteFiveStar);
  });

  it('builds weighted user genre profile giving higher weight to 5-star ratings and penalizing 1-star ratings', () => {
    const movieGenres = new Map<number, string[]>([
      [1, ['Sci-Fi', 'Thriller']],
      [2, ['Sci-Fi']],
      [3, ['Horror']],
    ]);

    const { positiveVector, affinities } = buildUserGenreProfile(
      [
        { movieId: 1, score: 5 },
        { movieId: 2, score: 4 },
        { movieId: 3, score: 1 },
      ],
      movieGenres
    );

    expect(positiveVector.get('Sci-Fi')).toBeGreaterThan(
      positiveVector.get('Thriller') ?? 0
    );
    expect(positiveVector.has('Horror')).toBe(false);
    expect(affinities[0].genre).toBe('Sci-Fi');
  });

  it('computes content cosine similarity in [0, 1] matching preferred genres', () => {
    const profile = new Map<string, number>([
      ['Sci-Fi', 5],
      ['Thriller', 3],
    ]);

    const sciFiThriller = computeContentSimilarity(profile, [
      'Sci-Fi',
      'Thriller',
    ]);
    const romance = computeContentSimilarity(profile, ['Romance']);

    expect(sciFiThriller.score).toBeGreaterThan(0.95);
    expect(sciFiThriller.matchedGenres).toEqual(['Sci-Fi', 'Thriller']);
    expect(romance.score).toBe(0);
  });

  it('enforces MIN_SHARED_RATINGS_FOR_CF guard before computing item collaborative similarity', () => {
    const ratingsByMovie = new Map<number, Map<number, number>>([
      [10, new Map([[1, 5]])],
      [20, new Map([[1, 5]])],
      [30, new Map([[1, 5], [2, 5], [3, 4]])],
      [40, new Map([[1, 5], [2, 5], [3, 4]])],
    ]);
    const userMeans = new Map<number, number>([
      [1, 3.5],
      [2, 3.5],
      [3, 3.5],
    ]);

    // Only 1 shared user (< MIN_SHARED_RATINGS_FOR_CF=2) -> must return 0
    const insufficient = computeItemSimilarity(10, 20, ratingsByMovie, userMeans);
    expect(insufficient.sharedUsers).toBe(1);
    expect(insufficient.similarity).toBe(0);

    // 3 shared users (>= 2) -> positive similarity
    const sufficient = computeItemSimilarity(30, 40, ratingsByMovie, userMeans);
    expect(sufficient.sharedUsers).toBeGreaterThanOrEqual(MIN_SHARED_RATINGS_FOR_CF);
    expect(sufficient.similarity).toBeGreaterThan(0.5);
  });

  it('handles cold start (< 3 ratings) gracefully without empty recommendations', () => {
    const movies = [
      makeMovie(1, 'Alpha Sci-Fi', ['Sci-Fi'], 4.8, 6, 95),
      makeMovie(2, 'Beta Drama', ['Drama'], 4.2, 4, 70),
      makeMovie(3, 'Gamma Comedy', ['Comedy'], 3.6, 3, 60),
    ];

    const res = generateHybridRecommendations({
      targetUserId: 99,
      movies,
      allRatings: [
        { userId: 99, movieId: 3, score: 4 },
        { userId: 2, movieId: 1, score: 5 },
      ],
    });

    expect(res.coldStart).toBe(true);
    expect(res.ratingsNeeded).toBe(2);
    expect(res.recommendedForYou.length).toBe(2);
    expect(res.recommendedForYou.some((r) => r.movie.id === 3)).toBe(false);
  });

  it('produces distinct personalized rankings for users with different tastes and excludes rated movies', () => {
    const movies = [
      makeMovie(1, 'Cyber Nexus', ['Sci-Fi', 'Thriller'], 4.3, 5, 85),
      makeMovie(2, 'Star Drift', ['Sci-Fi'], 4.4, 5, 84),
      makeMovie(3, 'Orbital Edge', ['Sci-Fi', 'Action'], 4.5, 5, 86),
      makeMovie(4, 'Midnight Manor', ['Horror', 'Thriller'], 4.5, 5, 86),
      makeMovie(5, 'Haunted Echo', ['Horror'], 4.4, 5, 82),
      makeMovie(6, 'Silent Ward', ['Horror', 'Drama'], 4.3, 5, 80),
      makeMovie(7, 'Quantum Signal', ['Sci-Fi', 'Thriller'], 4.6, 5, 88),
      makeMovie(8, 'Crimson Asylum', ['Horror'], 4.6, 5, 88),
    ];

    const allRatings: UserRatingRecord[] = [
      // User 1 loves Sci-Fi
      { userId: 1, movieId: 1, score: 5 },
      { userId: 1, movieId: 2, score: 5 },
      { userId: 1, movieId: 3, score: 4 },
      // User 2 loves Horror
      { userId: 2, movieId: 4, score: 5 },
      { userId: 2, movieId: 5, score: 5 },
      { userId: 2, movieId: 6, score: 4 },
      // Other raters creating collaborative overlap
      { userId: 3, movieId: 1, score: 5 },
      { userId: 3, movieId: 7, score: 5 },
      { userId: 3, movieId: 5, score: 2 },
      { userId: 4, movieId: 1, score: 5 },
      { userId: 4, movieId: 7, score: 5 },
      { userId: 4, movieId: 4, score: 2 },
      { userId: 5, movieId: 4, score: 5 },
      { userId: 5, movieId: 8, score: 5 },
      { userId: 6, movieId: 4, score: 5 },
      { userId: 6, movieId: 8, score: 5 },
    ];

    const sciFiRecs = generateHybridRecommendations({
      targetUserId: 1,
      movies,
      allRatings,
    });
    const horrorRecs = generateHybridRecommendations({
      targetUserId: 2,
      movies,
      allRatings,
    });

    expect(sciFiRecs.coldStart).toBe(false);
    expect(horrorRecs.coldStart).toBe(false);
    expect(sciFiRecs.recommendedForYou[0].movie.title).toBe('Quantum Signal');
    expect(horrorRecs.recommendedForYou[0].movie.title).toBe('Crimson Asylum');
    // Neither user receives movies they already rated
    expect(sciFiRecs.recommendedForYou.some((r) => r.movie.id === 1)).toBe(false);
    expect(horrorRecs.recommendedForYou.some((r) => r.movie.id === 4)).toBe(false);
  });
});
