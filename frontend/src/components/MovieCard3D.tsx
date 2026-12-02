import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bookmark, BookmarkCheck, Clock, Star } from 'lucide-react';
import { MoviePoster } from './MoviePoster';
import type { Movie } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';

interface MovieCard3DProps {
  movie: Movie;
  variant?: 'grid' | 'list';
  badgeText?: string;
  explanation?: string;
  onWatchlistChange?: (movieId: number, inWatchlist: boolean) => void;
}

export function MovieCard3D({
  movie,
  variant = 'grid',
  badgeText,
  explanation,
  onWatchlistChange,
}: MovieCard3DProps) {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [inWatchlist, setInWatchlist] = useState(Boolean(movie.inWatchlist));
  const [toggling, setToggling] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, hover: false });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const ry = (x - 0.5) * 10;
    const rx = (0.5 - y) * 10;
    setTilt({ rx, ry, hover: true });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, hover: false });
  };

  const handleWatchlistToggle = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated) {
      showToast('Sign in to save movies to your watchlist.', 'info');
      navigate('/login');
      return;
    }

    if (toggling) return;
    setToggling(true);
    try {
      if (inWatchlist) {
        await api.watchlist.remove(movie.id);
        setInWatchlist(false);
        onWatchlistChange?.(movie.id, false);
        showToast(`Removed "${movie.title}" from watchlist.`, 'info');
      } else {
        await api.watchlist.add(movie.id);
        setInWatchlist(true);
        onWatchlistChange?.(movie.id, true);
        showToast(`Saved "${movie.title}" to watchlist.`, 'success');
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Unable to update watchlist.',
        'error'
      );
    } finally {
      setToggling(false);
    }
  };

  if (variant === 'list') {
    return (
      <Link
        to={`/movies/${movie.id}`}
        className="group flex flex-col gap-4 rounded-xl border border-white/[0.09] bg-[#17171B] p-4 transition duration-300 hover:border-[#E50926]/50 hover:shadow-[0_12px_30px_rgba(0,0,0,0.6)] sm:flex-row"
      >
        <div className="w-28 shrink-0 overflow-hidden rounded-lg border border-white/[0.09] sm:w-32">
          <MoviePoster
            title={movie.title}
            releaseYear={movie.releaseYear}
            posterPath={movie.posterPath}
            posterUrl={movie.posterUrl}
            className="transition duration-500 group-hover:scale-105"
          />
        </div>

        <div className="flex flex-1 flex-col justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="font-display text-lg font-bold text-[#F5F5F5] transition group-hover:text-[#FF3448]">
                  {movie.title}
                </h3>
                <p className="mt-0.5 text-xs text-[#98989F]">
                  {movie.releaseYear} · Directed by {movie.director} ·{' '}
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" /> {movie.duration}m
                  </span>
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 rounded-md border border-white/[0.09] bg-[#101013] px-2.5 py-1 text-xs">
                  <Star className="h-3.5 w-3.5 fill-[#E50926] text-[#FF3448]" />
                  <span className="font-mono font-semibold text-[#F5F5F5]">
                    {movie.avgRating > 0 ? movie.avgRating.toFixed(1) : 'NR'}
                  </span>
                  <span className="text-[#98989F]">({movie.ratingCount})</span>
                </div>
                <button
                  type="button"
                  onClick={handleWatchlistToggle}
                  disabled={toggling}
                  className={`rounded-lg border p-2 transition ${
                    inWatchlist
                      ? 'border-[#E50926]/60 bg-[#E50926]/15 text-[#FF3448]'
                      : 'border-white/[0.09] bg-[#101013] text-[#98989F] hover:border-white/25 hover:text-white'
                  }`}
                  aria-label={
                    inWatchlist ? 'Remove from watchlist' : 'Add to watchlist'
                  }
                >
                  {inWatchlist ? (
                    <BookmarkCheck className="h-4 w-4" />
                  ) : (
                    <Bookmark className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-[#98989F]">
              {movie.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {movie.genres.map((g) => (
                <span
                  key={g}
                  className="rounded-md border border-white/[0.09] bg-[#101013] px-2 py-0.5 text-[11px] font-medium text-[#98989F]"
                >
                  {g}
                </span>
              ))}
            </div>
            <span className="font-mono text-xs text-[#FF3448] opacity-80 transition group-hover:opacity-100">
              Inspect Details →
            </span>
          </div>
        </div>
      </Link>
    );
  }

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: tilt.hover
          ? `perspective(950px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateY(-4px)`
          : 'perspective(950px) rotateX(0deg) rotateY(0deg) translateY(0px)',
        transition: tilt.hover
          ? 'transform 0.12s ease-out, box-shadow 0.25s ease'
          : 'transform 0.35s ease-out, box-shadow 0.35s ease',
      }}
      className="group relative flex flex-col overflow-hidden rounded-xl border border-white/[0.09] bg-[#17171B] shadow-[0_12px_28px_rgba(0,0,0,0.45)] hover:border-[#E50926]/55 hover:shadow-[0_18px_40px_rgba(229,9,38,0.16)]"
    >
      <Link to={`/movies/${movie.id}`} className="relative block overflow-hidden">
        <MoviePoster
          title={movie.title}
          releaseYear={movie.releaseYear}
          posterPath={movie.posterPath}
          posterUrl={movie.posterUrl}
          className="transition duration-500 group-hover:scale-[1.03]"
        />

        {/* Subtle red rim vignette on hover */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080808] via-transparent to-transparent opacity-80" />

        {/* Top Badges */}
        <div className="absolute top-2.5 right-2.5 left-2.5 flex items-start justify-between gap-2">
          {badgeText ? (
            <span className="rounded-md bg-[#E50926] px-2 py-0.5 font-mono text-[11px] font-semibold text-white shadow">
              {badgeText}
            </span>
          ) : (
            <span className="rounded-md border border-white/15 bg-[#080808]/80 px-2 py-0.5 font-mono text-[11px] text-[#F5F5F5] backdrop-blur-sm">
              {movie.releaseYear}
            </span>
          )}

          <button
            type="button"
            onClick={handleWatchlistToggle}
            disabled={toggling}
            className={`rounded-lg border p-1.5 backdrop-blur-md transition ${
              inWatchlist
                ? 'border-[#E50926] bg-[#E50926]/90 text-white'
                : 'border-white/15 bg-[#080808]/75 text-[#F5F5F5] hover:border-[#FF3448] hover:text-[#FF3448]'
            }`}
            aria-label={
              inWatchlist ? 'Remove from watchlist' : 'Add to watchlist'
            }
          >
            {inWatchlist ? (
              <BookmarkCheck className="h-3.5 w-3.5" />
            ) : (
              <Bookmark className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        {/* Bottom rating overlay */}
        <div className="absolute right-3 bottom-2.5 left-3 flex items-center justify-between">
          <div className="flex items-center gap-1 rounded-md border border-white/10 bg-[#080808]/85 px-2 py-0.5 text-xs backdrop-blur-sm">
            <Star className="h-3 w-3 fill-[#E50926] text-[#FF3448]" />
            <span className="font-mono font-semibold text-[#F5F5F5]">
              {movie.avgRating > 0 ? movie.avgRating.toFixed(1) : 'NR'}
            </span>
            {movie.ratingCount > 0 && (
              <span className="text-[11px] text-[#98989F]">
                ({movie.ratingCount})
              </span>
            )}
          </div>
          {movie.userRating && (
            <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-[#F5F5F5] backdrop-blur-sm">
              You: {movie.userRating}★
            </span>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col justify-between p-3.5">
        <div>
          <Link
            to={`/movies/${movie.id}`}
            className="line-clamp-1 font-display text-sm font-bold text-[#F5F5F5] transition group-hover:text-[#FF3448]"
          >
            {movie.title}
          </Link>
          <p className="mt-1 line-clamp-1 text-xs text-[#98989F]">
            {movie.genres.slice(0, 2).join(' · ')}
          </p>
        </div>

        {explanation && (
          <p className="mt-2.5 line-clamp-2 border-t border-white/[0.07] pt-2 text-[11px] leading-relaxed text-[#98989F]">
            {explanation}
          </p>
        )}
      </div>
    </div>
  );
}
