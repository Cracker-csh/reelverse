export interface User {
  id: number;
  name: string;
  email: string;
  isDemo: boolean;
  createdAt: string;
  stats?: {
    ratingsCount: number;
    reviewsCount: number;
    watchlistCount: number;
    avgRatingGiven: number;
  };
  recentRatings?: Array<{
    id: number;
    movieId: number;
    score: number;
    updatedAt: string;
    movie: {
      id: number;
      title: string;
      releaseYear: number;
      posterPath: string;
      posterUrl: string | null;
      genres: string[];
    };
  }>;
}

export interface Movie {
  id: number;
  title: string;
  description: string;
  releaseYear: number;
  duration: number;
  director: string;
  posterPath: string;
  posterUrl: string | null;
  tagline?: string | null;
  popularity: number;
  genres: string[];
  avgRating: number;
  ratingCount: number;
  reviewCount?: number;
  userRating?: number | null;
  userRatingId?: number | null;
  inWatchlist?: boolean;
}

export interface ReviewItem {
  id: number;
  content: string;
  isDemo: boolean;
  createdAt: string;
  authorScore: number | null;
  user: {
    id: number;
    name: string;
    isDemo: boolean;
  };
}

export interface MovieDetail extends Movie {
  ratingDistribution: Array<{
    star: number;
    count: number;
    percentage: number;
  }>;
  reviews: ReviewItem[];
}

export interface GenreItem {
  id: number;
  name: string;
  movieCount: number;
}

export interface RecommendedMovieItem {
  movie: Movie;
  hybridScore: number;
  matchPercentage: number;
  contentScore: number;
  collaborativeScore: number | null;
  communityScore: number;
  explanation: string;
  reasons: string[];
}

export interface RecommendationPayload {
  coldStart: boolean;
  userRatingsCount: number;
  ratingsRequiredForFullPersonalization: number;
  ratingsNeeded: number;
  favoriteGenres: Array<{
    genre: string;
    score: number;
    ratingCount: number;
    averageGiven: number;
  }>;
  recommendedForYou: RecommendedMovieItem[];
  becauseYouLiked: Array<{
    anchorMovie: {
      id: number;
      title: string;
      releaseYear: number;
      userScore: number;
      genres: string[];
    };
    recommendations: RecommendedMovieItem[];
  }>;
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

export interface AnalyticsOverview {
  totalMovies: number;
  totalUsers: number;
  totalRatings: number;
  demoRatingsCount: number;
  userRatingsCount: number;
  totalReviews: number;
  overallAverageRating: number;
  mostPopularGenre: {
    name: string;
    ratingCount: number;
    movieCount: number;
  } | null;
  highestRatedMovie: {
    id: number;
    title: string;
    releaseYear: number;
    posterPath: string;
    posterUrl: string | null;
    avgRating: number;
    ratingCount: number;
  } | null;
  minRatingsThreshold: number;
  hasSufficientData: boolean;
}

export interface AnalyticsRatings {
  totalRatings: number;
  minRatingsThreshold: number;
  distribution: Array<{
    star: string;
    score: number;
    count: number;
    demoCount: number;
    liveCount: number;
    percentage: number;
  }>;
  topRatedMovies: Array<{
    id: number;
    title: string;
    releaseYear: number;
    posterPath: string;
    posterUrl: string | null;
    avgRating: number;
    ratingCount: number;
    reviewCount: number;
    genres: string[];
  }>;
  mostReviewedMovies: Array<{
    id: number;
    title: string;
    releaseYear: number;
    posterPath: string;
    posterUrl: string | null;
    reviewCount: number;
    ratingCount: number;
    avgRating: number;
  }>;
  userBehavior: {
    activeRaters: number;
    avgRatingsPerUser: number;
    segments: Array<{
      label: string;
      count: number;
    }>;
  };
}

export interface AnalyticsGenres {
  genres: Array<{
    genre: string;
    movieCount: number;
    ratingCount: number;
    avgRating: number;
    highRatingShare: number;
  }>;
}

export interface AnalyticsTrends {
  releaseYearAnalysis: Array<{
    year: string;
    releaseYear: number;
    movieCount: number;
    ratingCount: number;
    avgRating: number;
  }>;
  ratingsActivity: Array<{
    date: string;
    label: string;
    count: number;
    demoCount: number;
    liveCount: number;
    avgScore: number;
  }>;
}
