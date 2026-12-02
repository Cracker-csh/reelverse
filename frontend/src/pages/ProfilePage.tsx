import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bookmark,
  Calendar,
  LogOut,
  Mail,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { MoviePoster } from '../components/MoviePoster';

export function ProfilePage() {
  const { user, refreshUser, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  if (!user) return null;

  const handleLogout = () => {
    logout();
    showToast('Signed out successfully.', 'info');
    navigate('/');
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header Profile Card */}
      <div className="rounded-2xl border border-white/[0.09] bg-[#17171B] p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#E50926]/40 bg-[#E50926]/15 font-display text-2xl font-bold text-[#FF3448]">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-bold text-[#F5F5F5]">
                  {user.name}
                </h1>
                {user.isDemo && (
                  <span className="rounded-md border border-[#E50926]/40 bg-[#E50926]/10 px-2 py-0.5 font-mono text-[11px] text-[#FF3448]">
                    Demo Account
                  </span>
                )}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-4 text-xs text-[#98989F]">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-[#E50926]" />
                  {user.email}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-[#E50926]" />
                  Joined {new Date(user.createdAt).toLocaleDateString()}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                  JWT Authenticated
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#101013] px-4 py-2.5 text-sm font-medium text-[#F5F5F5] transition hover:border-[#E50926] hover:text-[#FF3448]"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>

        {/* User Stats */}
        <div className="mt-8 grid grid-cols-2 gap-4 border-t border-white/[0.09] pt-6 sm:grid-cols-4">
          <div className="rounded-xl border border-white/[0.07] bg-[#101013] p-4">
            <div className="flex items-center justify-between text-xs text-[#98989F]">
              <span>Movies Rated</span>
              <Star className="h-3.5 w-3.5 text-[#E50926]" />
            </div>
            <p className="mt-1.5 font-display text-2xl font-bold text-[#F5F5F5]">
              {user.stats?.ratingsCount ?? 0}
            </p>
          </div>

          <div className="rounded-xl border border-white/[0.07] bg-[#101013] p-4">
            <div className="flex items-center justify-between text-xs text-[#98989F]">
              <span>Mean Score Given</span>
              <Sparkles className="h-3.5 w-3.5 text-[#E50926]" />
            </div>
            <p className="mt-1.5 font-display text-2xl font-bold text-[#F5F5F5]">
              {user.stats?.avgRatingGiven
                ? `${user.stats.avgRatingGiven.toFixed(1)}★`
                : '—'}
            </p>
          </div>

          <div className="rounded-xl border border-white/[0.07] bg-[#101013] p-4">
            <div className="flex items-center justify-between text-xs text-[#98989F]">
              <span>Reviews Written</span>
              <MessageSquare className="h-3.5 w-3.5 text-[#E50926]" />
            </div>
            <p className="mt-1.5 font-display text-2xl font-bold text-[#F5F5F5]">
              {user.stats?.reviewsCount ?? 0}
            </p>
          </div>

          <Link
            to="/watchlist"
            className="rounded-xl border border-white/[0.07] bg-[#101013] p-4 transition hover:border-[#E50926]/50"
          >
            <div className="flex items-center justify-between text-xs text-[#98989F]">
              <span>Watchlist</span>
              <Bookmark className="h-3.5 w-3.5 text-[#E50926]" />
            </div>
            <p className="mt-1.5 font-display text-2xl font-bold text-[#F5F5F5]">
              {user.stats?.watchlistCount ?? 0}
            </p>
          </Link>
        </div>
      </div>

      {/* Recent Ratings Activity */}
      <div className="mt-8">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-[#F5F5F5]">
            Your Recent Ratings
          </h2>
          <Link
            to="/recommendations"
            className="text-xs font-medium text-[#FF3448] hover:underline"
          >
            View Personalized Recommendations →
          </Link>
        </div>

        {!user.recentRatings || user.recentRatings.length === 0 ? (
          <div className="rounded-2xl border border-white/[0.09] bg-[#101013] p-10 text-center">
            <p className="text-sm text-[#98989F]">
              You haven’t rated any movies yet. Rate at least 3 films to unlock
              personalized hybrid recommendations.
            </p>
            <Link
              to="/discover"
              className="mt-4 inline-block rounded-xl bg-[#E50926] px-5 py-2.5 text-sm font-semibold text-white"
            >
              Explore Movies
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {user.recentRatings.map((item) => (
              <Link
                key={item.id}
                to={`/movies/${item.movieId}`}
                className="flex items-center gap-3.5 rounded-xl border border-white/[0.09] bg-[#17171B] p-3 transition hover:border-[#E50926]/50"
              >
                <div className="w-12 shrink-0 overflow-hidden rounded-md border border-white/[0.09]">
                  <MoviePoster
                    title={item.movie.title}
                    releaseYear={item.movie.releaseYear}
                    posterPath={item.movie.posterPath}
                    posterUrl={item.movie.posterUrl}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-sm font-bold text-[#F5F5F5]">
                    {item.movie.title}
                  </p>
                  <p className="text-xs text-[#98989F]">
                    {item.movie.releaseYear} ·{' '}
                    {item.movie.genres.slice(0, 2).join(', ')}
                  </p>
                </div>
                <div className="flex items-center gap-1 rounded-lg border border-white/[0.09] bg-[#101013] px-2.5 py-1 font-mono text-xs font-semibold text-[#FF3448]">
                  <Star className="h-3 w-3 fill-[#E50926] text-[#FF3448]" />
                  <span>{item.score}/5</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
