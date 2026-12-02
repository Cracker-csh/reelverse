import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Calendar,
  Clock,
  MessageSquare,
  Send,
  Star,
  User as UserIcon,
} from 'lucide-react';
import { api } from '../services/api';
import type { MovieDetail, RecommendedMovieItem } from '../types';
import { MoviePoster } from '../components/MoviePoster';
import { StarRating } from '../components/StarRating';
import { MovieCard3D } from '../components/MovieCard3D';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function MovieDetailsPage() {
  const { id } = useParams();
  const { isAuthenticated, refreshUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [movie, setMovie] = useState<MovieDetail | null>(null);
  const [similarMovies, setSimilarMovies] = useState<RecommendedMovieItem[]>(
    []
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [submittingRating, setSubmittingRating] = useState(false);
  const [togglingWatchlist, setTogglingWatchlist] = useState(false);
  const [reviewText, setReviewText] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadMovie = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.movies.getById(id);
      setMovie(res.movie);
      setSimilarMovies(res.similarMovies);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load movie.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadMovie();
  }, [loadMovie]);

  const handleRate = async (score: number) => {
    if (!movie) return;
    if (!isAuthenticated) {
      showToast('Please sign in to rate movies.', 'info');
      navigate('/login');
      return;
    }

    setSubmittingRating(true);
    try {
      const res = movie.userRatingId
        ? await api.ratings.update(movie.userRatingId, score)
        : await api.ratings.submit(movie.id, score);

      setMovie((prev) =>
        prev
          ? {
              ...prev,
              userRating: res.rating.score,
              userRatingId: res.rating.id,
              avgRating: res.summary.avgRating,
              ratingCount: res.summary.ratingCount,
              ratingDistribution: res.summary.distribution,
            }
          : prev
      );
      refreshUser();
      showToast(
        `Saved ${score}/5 rating for "${movie.title}". Recommendations updated.`,
        'success'
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to save rating.',
        'error'
      );
    } finally {
      setSubmittingRating(false);
    }
  };

  const handleWatchlistToggle = async () => {
    if (!movie) return;
    if (!isAuthenticated) {
      showToast('Sign in to manage your watchlist.', 'info');
      navigate('/login');
      return;
    }
    setTogglingWatchlist(true);
    try {
      if (movie.inWatchlist) {
        await api.watchlist.remove(movie.id);
        setMovie({ ...movie, inWatchlist: false });
        showToast(`Removed "${movie.title}" from watchlist.`, 'info');
      } else {
        await api.watchlist.add(movie.id);
        setMovie({ ...movie, inWatchlist: true });
        showToast(`Added "${movie.title}" to watchlist.`, 'success');
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Unable to update watchlist.',
        'error'
      );
    } finally {
      setTogglingWatchlist(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!movie) return;
    if (!isAuthenticated) {
      showToast('Sign in to write a review.', 'info');
      navigate('/login');
      return;
    }

    if (reviewText.trim().length < 10) {
      showToast('Review must be at least 10 characters long.', 'error');
      return;
    }

    setSubmittingReview(true);
    try {
      const res = await api.reviews.create(movie.id, reviewText.trim());
      setMovie((prev) =>
        prev ? { ...prev, reviews: [res.review, ...prev.reviews] } : prev
      );
      setReviewText('');
      showToast('Your review has been published.', 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to submit review.',
        'error'
      );
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12 animate-pulse">
          <div className="aspect-[2/3] rounded-2xl bg-[#17171B] md:col-span-4" />
          <div className="space-y-4 md:col-span-8">
            <div className="h-10 w-2/3 rounded bg-[#17171B]" />
            <div className="h-5 w-1/3 rounded bg-[#17171B]" />
            <div className="h-32 w-full rounded bg-[#17171B]" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !movie) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h2 className="font-display text-2xl font-bold text-[#F5F5F5]">
          {error || 'Movie not found'}
        </h2>
        <Link
          to="/discover"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#E50926] px-5 py-2.5 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Discover</span>
        </Link>
      </div>
    );
  }

  return (
    <div>
      {/* Atmospheric Backdrop Header */}
      <div className="relative border-b border-white/[0.09] bg-[#101013]">
        <div className="cinema-vignette pointer-events-none absolute inset-0" />
        <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <Link
            to="/discover"
            className="mb-6 inline-flex items-center gap-2 text-xs font-medium text-[#98989F] transition hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Catalog</span>
          </Link>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Poster */}
            <div className="lg:col-span-4">
              <div className="overflow-hidden rounded-2xl border border-white/[0.09] bg-[#17171B] shadow-[0_24px_60px_rgba(0,0,0,0.8)]">
                <MoviePoster
                  title={movie.title}
                  releaseYear={movie.releaseYear}
                  posterPath={movie.posterPath}
                  posterUrl={movie.posterUrl}
                />
              </div>
            </div>

            {/* Core Info & Rating Controls */}
            <div className="flex flex-col justify-between gap-6 lg:col-span-8">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  {movie.genres.map((g) => (
                    <Link
                      key={g}
                      to={`/discover?genre=${encodeURIComponent(g)}`}
                      className="rounded-md border border-white/[0.09] bg-[#17171B] px-2.5 py-1 text-xs font-medium text-[#F5F5F5] transition hover:border-[#E50926]"
                    >
                      {g}
                    </Link>
                  ))}
                </div>

                <h1 className="mt-4 font-display text-3xl font-bold text-[#F5F5F5] sm:text-5xl">
                  {movie.title}
                </h1>

                {movie.tagline && (
                  <p className="mt-2 font-mono text-sm italic text-[#FF3448]">
                    “{movie.tagline}”
                  </p>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-5 text-sm text-[#98989F]">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-4 w-4 text-[#E50926]" />
                    {movie.releaseYear}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-[#E50926]" />
                    {movie.duration} mins
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <UserIcon className="h-4 w-4 text-[#E50926]" />
                    Directed by{' '}
                    <strong className="font-medium text-[#F5F5F5]">
                      {movie.director}
                    </strong>
                  </span>
                </div>

                <p className="mt-6 max-w-3xl text-base leading-relaxed text-[#D4D4D8]">
                  {movie.description}
                </p>
              </div>

              {/* Community Score + Distribution + User Rate & Watchlist */}
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                {/* Community Rating Card */}
                <div className="rounded-2xl border border-white/[0.09] bg-[#17171B] p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-mono text-[11px] tracking-wider text-[#98989F] uppercase">
                        Community Rating
                      </p>
                      <div className="mt-1 flex items-baseline gap-2">
                        <span className="font-display text-3xl font-bold text-[#F5F5F5]">
                          {movie.avgRating > 0
                            ? movie.avgRating.toFixed(2)
                            : 'NR'}
                        </span>
                        <span className="text-sm text-[#98989F]">/ 5.0</span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#98989F]">
                        Based on {movie.ratingCount}{' '}
                        {movie.ratingCount === 1 ? 'rating' : 'ratings'}
                      </p>
                    </div>
                    <Star className="h-9 w-9 fill-[#E50926] text-[#FF3448]" />
                  </div>

                  {/* Rating Distribution Bars */}
                  <div className="mt-4 space-y-1.5">
                    {movie.ratingDistribution.map((row) => (
                      <div
                        key={row.star}
                        className="flex items-center gap-2.5 text-xs"
                      >
                        <span className="w-8 font-mono text-[#98989F]">
                          {row.star}★
                        </span>
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#101013]">
                          <div
                            className="h-full rounded-full bg-[#E50926] transition-all duration-500"
                            style={{ width: `${row.percentage}%` }}
                          />
                        </div>
                        <span className="w-8 text-right font-mono text-[#98989F]">
                          {row.count}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Interactive User Rate & Watchlist Card */}
                <div className="flex flex-col justify-between rounded-2xl border border-white/[0.09] bg-[#17171B] p-5">
                  <div>
                    <p className="font-mono text-[11px] tracking-wider text-[#98989F] uppercase">
                      Rate This Movie
                    </p>
                    <p className="mt-1 text-sm text-[#D4D4D8]">
                      {movie.userRating
                        ? `Your current rating is ${movie.userRating}/5. Click a star to update.`
                        : 'Share your score to refine your recommendations.'}
                    </p>

                    <div className="mt-4">
                      <StarRating
                        value={movie.userRating ?? 0}
                        onChange={handleRate}
                        disabled={submittingRating}
                        size="lg"
                        showLabel
                      />
                    </div>
                    {!isAuthenticated && (
                      <p className="mt-2 text-xs text-[#98989F]">
                        <Link
                          to="/login"
                          className="text-[#FF3448] hover:underline"
                        >
                          Sign in
                        </Link>{' '}
                        to submit or update your rating.
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleWatchlistToggle}
                    disabled={togglingWatchlist}
                    className={`mt-5 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                      movie.inWatchlist
                        ? 'border border-[#E50926] bg-[#E50926]/15 text-[#FF3448]'
                        : 'bg-[#E50926] text-white shadow-[0_8px_24px_rgba(229,9,38,0.3)] hover:bg-[#FF3448]'
                    }`}
                  >
                    {movie.inWatchlist ? (
                      <>
                        <BookmarkCheck className="h-4 w-4" />
                        <span>Saved in Watchlist</span>
                      </>
                    ) : (
                      <>
                        <Bookmark className="h-4 w-4" />
                        <span>Add to Watchlist</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Reviews + Similar Movies */}
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Reviews Column */}
          <div className="lg:col-span-7">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-[#E50926]" />
              <h2 className="font-display text-2xl font-bold text-[#F5F5F5]">
                Audience Reviews ({movie.reviews.length})
              </h2>
            </div>

            {/* Write Review Form */}
            <form
              onSubmit={handleReviewSubmit}
              className="mt-5 rounded-2xl border border-white/[0.09] bg-[#17171B] p-5"
            >
              <label
                htmlFor="review-input"
                className="block text-sm font-medium text-[#F5F5F5]"
              >
                Write a Review
              </label>
              <textarea
                id="review-input"
                rows={3}
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder={
                  isAuthenticated
                    ? `Share your thoughts on ${movie.title} (min 10 characters)...`
                    : 'Sign in to publish a review...'
                }
                className="mt-2.5 w-full rounded-xl border border-white/[0.09] bg-[#101013] p-3 text-sm text-[#F5F5F5] placeholder-[#98989F] focus:border-[#E50926] focus:outline-none"
              />
              <div className="mt-3 flex items-center justify-between">
                <span className="font-mono text-xs text-[#98989F]">
                  {reviewText.trim().length}/1500 chars
                </span>
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#E50926] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#FF3448] disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>
                    {submittingReview ? 'Publishing...' : 'Post Review'}
                  </span>
                </button>
              </div>
            </form>

            {/* Reviews List */}
            <div className="mt-6 space-y-4">
              {movie.reviews.length === 0 ? (
                <div className="rounded-xl border border-white/[0.09] bg-[#101013] p-8 text-center text-sm text-[#98989F]">
                  No written reviews yet. Be the first to review {movie.title}.
                </div>
              ) : (
                movie.reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-xl border border-white/[0.09] bg-[#17171B] p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#E50926]/20 text-xs font-bold text-[#FF3448]">
                          {rev.user.name.charAt(0).toUpperCase()}
                        </span>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-[#F5F5F5]">
                              {rev.user.name}
                            </span>
                            {rev.isDemo && (
                              <span className="rounded border border-white/10 bg-[#101013] px-1.5 py-0.5 font-mono text-[10px] text-[#98989F]">
                                Sample Data
                              </span>
                            )}
                          </div>
                          <span className="font-mono text-[11px] text-[#98989F]">
                            {new Date(rev.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                      {rev.authorScore && (
                        <div className="flex items-center gap-1 rounded-md border border-white/[0.09] bg-[#101013] px-2 py-1 text-xs font-mono text-[#F5F5F5]">
                          <Star className="h-3 w-3 fill-[#E50926] text-[#FF3448]" />
                          <span>{rev.authorScore}/5</span>
                        </div>
                      )}
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-[#D4D4D8]">
                      {rev.content}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Similar Movies Column */}
          <div className="lg:col-span-5">
            <h2 className="font-display text-2xl font-bold text-[#F5F5F5]">
              Similar Films
            </h2>
            <p className="mt-1 text-sm text-[#98989F]">
              Computed from genre overlap and item-based collaborative scoring.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-4">
              {similarMovies.map((item) => (
                <MovieCard3D
                  key={item.movie.id}
                  movie={item.movie}
                  badgeText={`${item.matchPercentage}% Match`}
                  explanation={item.explanation}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
