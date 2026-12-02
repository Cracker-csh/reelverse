import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Compass, Star, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import type { Movie } from '../types';
import { MoviePoster } from '../components/MoviePoster';
import { MovieCardSkeleton } from '../components/Skeletons';
import { useToast } from '../context/ToastContext';

export function WatchlistPage() {
  const { showToast } = useToast();
  const [movies, setMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(true);
  const [removingId, setRemovingId] = useState<number | null>(null);

  useEffect(() => {
    setLoading(true);
    api.watchlist
      .list()
      .then((res) => setMovies(res.movies))
      .catch((err) => {
        showToast(
          err instanceof Error ? err.message : 'Unable to load watchlist.',
          'error'
        );
      })
      .finally(() => setLoading(false));
  }, [showToast]);

  const handleRemove = async (movie: Movie) => {
    setRemovingId(movie.id);
    try {
      await api.watchlist.remove(movie.id);
      setMovies((prev) => prev.filter((m) => m.id !== movie.id));
      showToast(`Removed "${movie.title}" from your watchlist.`, 'info');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Unable to remove movie.',
        'error'
      );
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.09] pb-8">
        <div>
          <div className="flex items-center gap-2 font-mono text-xs tracking-widest text-[#FF3448] uppercase">
            <Bookmark className="h-3.5 w-3.5" />
            <span>Saved Queue</span>
          </div>
          <h1 className="mt-1.5 font-display text-3xl font-bold text-[#F5F5F5] sm:text-4xl">
            Your Watchlist
          </h1>
          <p className="mt-1.5 text-sm text-[#98989F]">
            {movies.length} saved {movies.length === 1 ? 'film' : 'films'}{' '}
            stored in your account.
          </p>
        </div>

        <Link
          to="/discover"
          className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#17171B] px-4 py-2.5 text-sm font-medium text-[#F5F5F5] transition hover:border-[#E50926]"
        >
          <Compass className="h-4 w-4 text-[#E50926]" />
          <span>Browse More Films</span>
        </Link>
      </div>

      <div className="mt-8">
        {loading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <MovieCardSkeleton key={i} />
            ))}
          </div>
        ) : movies.length === 0 ? (
          <div className="rounded-2xl border border-white/[0.09] bg-[#101013] p-14 text-center">
            <Bookmark className="mx-auto h-10 w-10 text-[#98989F]" />
            <h2 className="mt-3 font-display text-xl font-bold text-[#F5F5F5]">
              Your Watchlist Is Empty
            </h2>
            <p className="mt-1.5 text-sm text-[#98989F]">
              Bookmark films from Discover or Recommendations to keep track of
              what to watch next.
            </p>
            <Link
              to="/discover"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#E50926] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#FF3448]"
            >
              <span>Explore Movies</span>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {movies.map((movie) => (
              <div
                key={movie.id}
                className="group flex gap-4 rounded-xl border border-white/[0.09] bg-[#17171B] p-3.5 transition hover:border-[#E50926]/50"
              >
                <Link
                  to={`/movies/${movie.id}`}
                  className="w-24 shrink-0 overflow-hidden rounded-lg border border-white/[0.09]"
                >
                  <MoviePoster
                    title={movie.title}
                    releaseYear={movie.releaseYear}
                    posterPath={movie.posterPath}
                    posterUrl={movie.posterUrl}
                    className="transition duration-300 group-hover:scale-105"
                  />
                </Link>

                <div className="flex flex-1 flex-col justify-between">
                  <div>
                    <Link
                      to={`/movies/${movie.id}`}
                      className="line-clamp-1 font-display text-base font-bold text-[#F5F5F5] hover:text-[#FF3448]"
                    >
                      {movie.title}
                    </Link>
                    <p className="mt-0.5 text-xs text-[#98989F]">
                      {movie.releaseYear} · {movie.duration}m
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {movie.genres.slice(0, 2).map((g) => (
                        <span
                          key={g}
                          className="rounded border border-white/[0.08] bg-[#101013] px-1.5 py-0.5 text-[10px] text-[#98989F]"
                        >
                          {g}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-white/[0.07] pt-2.5">
                    <div className="flex items-center gap-1.5 text-xs">
                      <Star className="h-3.5 w-3.5 fill-[#E50926] text-[#FF3448]" />
                      <span className="font-mono font-semibold text-[#F5F5F5]">
                        {movie.avgRating > 0 ? movie.avgRating.toFixed(1) : 'NR'}
                      </span>
                      {movie.userRating && (
                        <span className="font-mono text-[11px] text-[#98989F]">
                          (You: {movie.userRating}★)
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemove(movie)}
                      disabled={removingId === movie.id}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/[0.09] bg-[#101013] px-2.5 py-1 text-xs text-[#98989F] transition hover:border-[#E50926]/50 hover:text-[#FF3448] disabled:opacity-50"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
