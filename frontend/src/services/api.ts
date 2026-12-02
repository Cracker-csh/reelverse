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

const API_BASE = (
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  ''
).replace(/\/$/, '');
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

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });
  } catch {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      throw new ApiError(
        'You appear to be offline. Check your internet connection and retry.',
        0,
        'NETWORK_OFFLINE'
      );
    }
    throw new ApiError(
      'Unable to reach the REELVERSE backend API (network failure or CORS rejection). Please verify the backend service is online.',
      0,
      'BACKEND_UNREACHABLE'
    );
  }

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new ApiError(
      `Invalid response from backend API (HTTP ${response.status}). Expected JSON.`,
      response.status,
      'INVALID_RESPONSE'
    );
  }

  let data: Record<string, unknown> = {};
  try {
    data = (await response.json()) as Record<string, unknown>;
  } catch {
    throw new ApiError(
      'Received malformed JSON from backend API.',
      response.status,
      'INVALID_RESPONSE'
    );
  }

  if (!response.ok) {
    if (response.status === 401 && token) {
      setStoredToken(null);
    }
    const fallbackMessage =
      response.status >= 500
        ? 'The REELVERSE backend service is temporarily unavailable.'
        : 'Request failed. Please try again.';
    throw new ApiError(
      typeof data.error === 'string' ? data.error : fallbackMessage,
      response.status,
      typeof data.code === 'string' ? data.code : undefined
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
