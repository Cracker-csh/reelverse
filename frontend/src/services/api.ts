import type {
  AnalyticsGenres,
  AnalyticsOverview,
  AnalyticsRatings,
  AnalyticsTrends,
  GenreItem,
  Movie,
  MovieDetail,
  RecommendationPayload,
  RecommendedMovieItem,
  ReviewItem,
  User,
} from '../types';

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const TOKEN_KEY = 'reelverse_auth_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export function resolvePosterUrl(posterPath: string, posterUrl?: string | null): string {
  const target = posterUrl || posterPath;
  if (!target) return '';
  if (target.startsWith('http://') || target.startsWith('https://')) {
    return target;
  }
  return `${API_BASE}${target}`;
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && token) {
      setStoredToken(null);
    }
    throw new ApiError(
      data.error || 'Request failed. Please try again.',
      response.status,
      data.code
    );
  }

  return data as T;
}

export const api = {
  auth: {
    register: (payload: { name: string; email: string; password: string }) =>
      request<{ token: string; user: User }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    login: (payload: { email: string; password: string }) =>
      request<{ token: string; user: User }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    me: () => request<{ user: User }>('/api/auth/me'),
  },

  movies: {
    list: (params: {
      q?: string;
      genre?: string;
      year?: number | string;
      minRating?: number | string;
      sort?: string;
      order?: string;
      page?: number;
      limit?: number;
    }) => {
      const search = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== '' && v !== 'all') {
          search.set(k, String(v));
        }
      });
      return request<{
        movies: Movie[];
        pagination: {
          page: number;
          limit: number;
          total: number;
          totalPages: number;
          hasMore: boolean;
        };
      }>(`/api/movies?${search.toString()}`);
    },
    genres: () =>
      request<{ genres: GenreItem[]; years: number[] }>('/api/movies/genres'),
    getById: (id: number | string) =>
      request<{ movie: MovieDetail; similarMovies: RecommendedMovieItem[] }>(
        `/api/movies/${id}`
      ),
  },

  ratings: {
    submit: (movieId: number, score: number) =>
      request<{
        rating: { id: number; score: number };
        updated: boolean;
        summary: {
          avgRating: number;
          ratingCount: number;
          distribution: Array<{ star: number; count: number; percentage: number }>;
        };
      }>('/api/ratings', {
        method: 'POST',
        body: JSON.stringify({ movieId, score }),
      }),
    update: (ratingId: number, score: number) =>
      request<{
        rating: { id: number; score: number };
        summary: {
          avgRating: number;
          ratingCount: number;
          distribution: Array<{ star: number; count: number; percentage: number }>;
        };
      }>(`/api/ratings/${ratingId}`, {
        method: 'PUT',
        body: JSON.stringify({ score }),
      }),
  },

  reviews: {
    create: (movieId: number, content: string) =>
      request<{ review: ReviewItem }>('/api/reviews', {
        method: 'POST',
        body: JSON.stringify({ movieId, content }),
      }),
  },

  watchlist: {
    list: () => request<{ movies: Movie[] }>('/api/watchlist'),
    add: (movieId: number) =>
      request<{ inWatchlist: boolean }>('/api/watchlist', {
        method: 'POST',
        body: JSON.stringify({ movieId }),
      }),
    remove: (movieId: number) =>
      request<{ inWatchlist: boolean }>(`/api/watchlist/${movieId}`, {
        method: 'DELETE',
      }),
  },

  recommendations: {
    get: () => request<RecommendationPayload>('/api/recommendations'),
  },

  analytics: {
    overview: () => request<AnalyticsOverview>('/api/analytics/overview'),
    ratings: () => request<AnalyticsRatings>('/api/analytics/ratings'),
    genres: () => request<AnalyticsGenres>('/api/analytics/genres'),
    trends: () => request<AnalyticsTrends>('/api/analytics/trends'),
  },
};
