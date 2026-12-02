import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Film,
  LayoutGrid,
  List,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { api } from '../services/api';
import type { GenreItem, Movie } from '../types';
import { MovieCard3D } from '../components/MovieCard3D';
import { MovieCardSkeleton } from '../components/Skeletons';

export function DiscoverPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [debouncedQuery, setDebouncedQuery] = useState(
    searchParams.get('q') || ''
  );
  const [genre, setGenre] = useState(searchParams.get('genre') || 'all');
  const [year, setYear] = useState(searchParams.get('year') || '');
  const [minRating, setMinRating] = useState(
    searchParams.get('minRating') || ''
  );
  const [sort, setSort] = useState(searchParams.get('sort') || 'popularity');
  const [order, setOrder] = useState(searchParams.get('order') || 'desc');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const [genres, setGenres] = useState<GenreItem[]>([]);
  const [years, setYears] = useState<number[]>([]);
  const [movies, setMovies] = useState<Movie[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sync URL ?genre= changes when navigating from HomePage genre cards
  useEffect(() => {
    const urlGenre = searchParams.get('genre') || 'all';
    if (urlGenre !== genre) {
      setGenre(urlGenre);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  // Load filter options once
  useEffect(() => {
    api.movies
      .genres()
      .then((res) => {
        setGenres(res.genres);
        setYears(res.years);
      })
      .catch(() => {});
  }, []);

  const fetchMovies = useCallback(
    async (pageNum: number, append: boolean) => {
      if (append) setLoadingMore(true);
      else setLoading(true);
      setError(null);

      try {
        const res = await api.movies.list({
          q: debouncedQuery || undefined,
          genre: genre !== 'all' ? genre : undefined,
          year: year || undefined,
          minRating: minRating || undefined,
          sort,
          order,
          page: pageNum,
          limit: 12,
        });

        setMovies((prev) => (append ? [...prev, ...res.movies] : res.movies));
        setTotal(res.pagination.total);
        setPage(res.pagination.page);
        setHasMore(res.pagination.hasMore);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load movies from backend.'
        );
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [debouncedQuery, genre, year, minRating, sort, order]
  );

  useEffect(() => {
    fetchMovies(1, false);
  }, [fetchMovies]);

  const updateFilterParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all') next.delete(key);
    else next.set(key, value);
    setSearchParams(next, { replace: true });
  };

  const resetFilters = () => {
    setQuery('');
    setDebouncedQuery('');
    setGenre('all');
    setYear('');
    setMinRating('');
    setSort('popularity');
    setOrder('desc');
    setSearchParams({}, { replace: true });
  };

  const hasActiveFilters =
    Boolean(query) ||
    genre !== 'all' ||
    Boolean(year) ||
    Boolean(minRating) ||
    sort !== 'popularity';

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-white/[0.09] pb-8 sm:flex-row sm:items-end">
        <div>
          <span className="font-mono text-xs tracking-widest text-[#FF3448] uppercase">
            Catalog Explorer
          </span>
          <h1 className="mt-1.5 font-display text-3xl font-bold text-[#F5F5F5] sm:text-4xl">
            Discover Movies
          </h1>
          <p className="mt-1.5 text-sm text-[#98989F]">
            Search across {total > 0 ? total : 'curated'} titles using
            backend-powered filtering and sorting.
          </p>
        </div>

        {/* Grid / List View Switcher */}
        <div className="inline-flex items-center gap-1 self-start rounded-xl border border-white/[0.09] bg-[#17171B] p-1">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              viewMode === 'grid'
                ? 'bg-[#E50926] text-white'
                : 'text-[#98989F] hover:text-white'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>Grid</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              viewMode === 'list'
                ? 'bg-[#E50926] text-white'
                : 'text-[#98989F] hover:text-white'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            <span>List</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="mt-6 rounded-2xl border border-white/[0.09] bg-[#101013] p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          {/* Search Input */}
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#98989F]" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                updateFilterParam('q', e.target.value);
              }}
              placeholder="Search title or director..."
              className="w-full rounded-xl border border-white/[0.09] bg-[#17171B] py-2.5 pr-4 pl-10 text-sm text-[#F5F5F5] placeholder-[#98989F] focus:border-[#E50926] focus:outline-none"
            />
          </div>

          {/* Genre Filter */}
          <div className="md:col-span-2">
            <select
              value={genre}
              onChange={(e) => {
                setGenre(e.target.value);
                updateFilterParam('genre', e.target.value);
              }}
              aria-label="Filter by genre"
              className="w-full rounded-xl border border-white/[0.09] bg-[#17171B] px-3 py-2.5 text-sm text-[#F5F5F5] focus:border-[#E50926] focus:outline-none"
            >
              <option value="all">All Genres</option>
              {genres.map((g) => (
                <option key={g.id} value={g.name}>
                  {g.name} ({g.movieCount})
                </option>
              ))}
            </select>
          </div>

          {/* Year Filter */}
          <div className="md:col-span-2">
            <select
              value={year}
              onChange={(e) => {
                setYear(e.target.value);
                updateFilterParam('year', e.target.value);
              }}
              aria-label="Filter by release year"
              className="w-full rounded-xl border border-white/[0.09] bg-[#17171B] px-3 py-2.5 text-sm text-[#F5F5F5] focus:border-[#E50926] focus:outline-none"
            >
              <option value="">All Years</option>
              {years.map((y) => (
                <option key={y} value={String(y)}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          {/* Minimum Rating Filter */}
          <div className="md:col-span-2">
            <select
              value={minRating}
              onChange={(e) => {
                setMinRating(e.target.value);
                updateFilterParam('minRating', e.target.value);
              }}
              aria-label="Minimum community rating"
              className="w-full rounded-xl border border-white/[0.09] bg-[#17171B] px-3 py-2.5 text-sm text-[#F5F5F5] focus:border-[#E50926] focus:outline-none"
            >
              <option value="">Any Rating</option>
              <option value="4.5">4.5+ Stars</option>
              <option value="4">4.0+ Stars</option>
              <option value="3.5">3.5+ Stars</option>
              <option value="3">3.0+ Stars</option>
            </select>
          </div>

          {/* Sort */}
          <div className="flex gap-2 md:col-span-2">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort movies"
              className="w-full rounded-xl border border-white/[0.09] bg-[#17171B] px-3 py-2.5 text-sm text-[#F5F5F5] focus:border-[#E50926] focus:outline-none"
            >
              <option value="popularity">Popularity</option>
              <option value="rating">Community Rating</option>
              <option value="year">Release Year</option>
              <option value="title">Title</option>
            </select>
            <button
              type="button"
              onClick={() => setOrder((o) => (o === 'desc' ? 'asc' : 'desc'))}
              title={`Sort order: ${order.toUpperCase()}`}
              className="shrink-0 rounded-xl border border-white/[0.09] bg-[#17171B] px-3 font-mono text-xs text-[#98989F] transition hover:border-white/25 hover:text-white"
            >
              {order === 'desc' ? '↓' : '↑'}
            </button>
          </div>
        </div>

        {/* Active filter status bar */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#98989F]">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#E50926]" />
            {error ? (
              <span className="text-[#FF8A95]">
                Catalog unavailable — unable to reach backend API
              </span>
            ) : (
              <span>
                Showing <strong className="text-[#F5F5F5]">{movies.length}</strong>{' '}
                of <strong className="text-[#F5F5F5]">{total}</strong> matching
                films
              </span>
            )}
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#FF3448] hover:underline"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset all filters</span>
            </button>
          )}
        </div>
      </div>

      {/* Results Area */}
      <div className="mt-8">
        {loading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <MovieCardSkeleton key={i} />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-[#E50926]/40 bg-[#17171B] p-10 text-center">
            <AlertTriangle className="mx-auto h-8 w-8 text-[#FF3448]" />
            <h3 className="mt-3 font-display text-lg font-bold text-[#F5F5F5]">
              Failed to Load Movies
            </h3>
            <p className="mt-1 text-sm text-[#98989F]">{error}</p>
            <button
              type="button"
              onClick={() => fetchMovies(1, false)}
              className="mt-5 rounded-xl bg-[#E50926] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#FF3448]"
            >
              Retry Request
            </button>
          </div>
        ) : movies.length === 0 ? (
          <div className="rounded-2xl border border-white/[0.09] bg-[#101013] p-12 text-center">
            <Film className="mx-auto h-10 w-10 text-[#98989F]" />
            <h3 className="mt-3 font-display text-lg font-bold text-[#F5F5F5]">
              No Movies Match Your Filters
            </h3>
            <p className="mt-1 text-sm text-[#98989F]">
              Try broadening your search title, genre, or minimum rating
              threshold.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 rounded-xl border border-white/15 bg-[#17171B] px-5 py-2.5 text-sm font-semibold text-[#F5F5F5] transition hover:border-[#E50926]"
            >
              Clear Filters
            </button>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {movies.map((movie) => (
              <MovieCard3D key={movie.id} movie={movie} variant="grid" />
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            {movies.map((movie) => (
              <MovieCard3D key={movie.id} movie={movie} variant="list" />
            ))}
          </div>
        )}

        {/* Load More Pagination */}
        {!loading && hasMore && (
          <div className="mt-10 flex justify-center">
            <button
              type="button"
              onClick={() => fetchMovies(page + 1, true)}
              disabled={loadingMore}
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#17171B] px-6 py-3 text-sm font-semibold text-[#F5F5F5] transition hover:border-[#E50926] disabled:opacity-50"
            >
              {loadingMore ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#E50926] border-t-transparent" />
                  <span>Loading more films...</span>
                </>
              ) : (
                <span>Load More Movies ({total - movies.length} remaining)</span>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
