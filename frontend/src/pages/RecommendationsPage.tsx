import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Cpu,
  Flame,
  Info,
  Sparkles,
  Star,
  ThumbsUp,
  Users,
} from 'lucide-react';
import { api } from '../services/api';
import type { RecommendationPayload, RecommendedMovieItem } from '../types';
import { MovieCard3D } from '../components/MovieCard3D';
import { MovieCardSkeleton } from '../components/Skeletons';
import { useAuth } from '../context/AuthContext';

function RecommendationCard({ item }: { item: RecommendedMovieItem }) {
  return (
    <div className="flex flex-col">
      <MovieCard3D
        movie={item.movie}
        badgeText={`${item.matchPercentage}% Match`}
        explanation={item.explanation}
      />
      {/* Transparent Hybrid Signal Breakdown */}
      <div className="mt-2 flex items-center justify-between rounded-lg border border-white/[0.06] bg-[#101013] px-2.5 py-1.5 font-mono text-[10px] text-[#98989F]">
        <span>Content {Math.round(item.contentScore * 100)}%</span>
        <span>
          CF{' '}
          {item.collaborativeScore !== null
            ? `${Math.round(item.collaborativeScore * 100)}%`
            : 'N/A'}
        </span>
        <span>Comm {Math.round(item.communityScore * 100)}%</span>
      </div>
    </div>
  );
}

export function RecommendationsPage() {
  const { isAuthenticated, user } = useAuth();
  const [data, setData] = useState<RecommendationPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    api.recommendations
      .get()
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to compute recommendations.'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated, user?.id]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-white/[0.09] pb-8 md:flex-row md:items-end">
        <div>
          <span className="font-mono text-xs tracking-widest text-[#FF3448] uppercase">
            Hybrid Intelligence Engine
          </span>
          <h1 className="mt-1.5 font-display text-3xl font-bold text-[#F5F5F5] sm:text-4xl">
            Personalized Recommendations
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#98989F]">
            Computed dynamically from your rating profile, item-item cosine
            collaborative filtering, and Bayesian community ratings.
          </p>
        </div>

        {data && (
          <div className="flex flex-wrap items-center gap-2">
            {data.favoriteGenres.slice(0, 3).map((g) => (
              <span
                key={g.genre}
                className="rounded-lg border border-[#E50926]/40 bg-[#E50926]/10 px-3 py-1 font-mono text-xs text-[#FF3448]"
              >
                {g.genre} · {g.averageGiven}★ avg
              </span>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <MovieCardSkeleton key={i} />
          ))}
        </div>
      ) : error ? (
        <div className="mt-8 rounded-2xl border border-[#E50926]/40 bg-[#17171B] p-10 text-center">
          <AlertTriangle className="mx-auto h-8 w-8 text-[#FF3448]" />
          <p className="mt-3 text-sm text-[#F5F5F5]">{error}</p>
        </div>
      ) : data ? (
        <div className="mt-8 space-y-14">
          {/* Cold Start Onboarding Banner */}
          {data.coldStart && (
            <div className="rounded-2xl border border-[#E50926]/40 bg-gradient-to-r from-[#E50926]/15 via-[#17171B] to-[#17171B] p-6">
              <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
                <div>
                  <div className="flex items-center gap-2 font-mono text-xs tracking-wider text-[#FF3448] uppercase">
                    <Info className="h-4 w-4" />
                    <span>Cold-Start Mode Active</span>
                  </div>
                  <h2 className="mt-1.5 font-display text-xl font-bold text-[#F5F5F5]">
                    {isAuthenticated
                      ? `Rate ${data.ratingsNeeded} more ${
                          data.ratingsNeeded === 1 ? 'movie' : 'movies'
                        } to unlock full hybrid personalization`
                      : 'Sign in and rate at least 3 movies for tailored picks'}
                  </h2>
                  <p className="mt-1 max-w-2xl text-sm text-[#98989F]">
                    While your taste profile is warming up (
                    {data.userRatingsCount}/
                    {data.ratingsRequiredForFullPersonalization} ratings), we
                    highlight popular and Bayesian top-rated films from the
                    community.
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  {!isAuthenticated ? (
                    <Link
                      to="/login"
                      className="rounded-xl bg-[#E50926] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#FF3448]"
                    >
                      Sign In (or Demo)
                    </Link>
                  ) : (
                    <Link
                      to="/discover"
                      className="rounded-xl bg-[#E50926] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#FF3448]"
                    >
                      Rate Movies Now
                    </Link>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 1. Recommended For You */}
          <section>
            <div className="mb-5 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-[#E50926]" />
              <h2 className="font-display text-2xl font-bold text-[#F5F5F5]">
                {data.coldStart
                  ? 'Popular & High-Confidence Starter Picks'
                  : 'Recommended for You'}
              </h2>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {data.recommendedForYou.map((item) => (
                <RecommendationCard key={item.movie.id} item={item} />
              ))}
            </div>
          </section>

          {/* 2. Because You Liked These Movies */}
          {data.becauseYouLiked.length > 0 && (
            <section className="space-y-8">
              <div className="flex items-center gap-2">
                <ThumbsUp className="h-5 w-5 text-[#E50926]" />
                <h2 className="font-display text-2xl font-bold text-[#F5F5F5]">
                  Because You Liked These Movies
                </h2>
              </div>

              {data.becauseYouLiked.map((group) => (
                <div
                  key={group.anchorMovie.id}
                  className="rounded-2xl border border-white/[0.09] bg-[#101013] p-5 sm:p-6"
                >
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-mono text-xs text-[#98989F]">
                        ANCHOR FILM · YOU RATED {group.anchorMovie.userScore}/5★
                      </p>
                      <Link
                        to={`/movies/${group.anchorMovie.id}`}
                        className="font-display text-lg font-bold text-[#F5F5F5] hover:text-[#FF3448]"
                      >
                        Because you liked “{group.anchorMovie.title}” (
                        {group.anchorMovie.releaseYear})
                      </Link>
                    </div>
                    <div className="flex gap-1.5">
                      {group.anchorMovie.genres.map((g) => (
                        <span
                          key={g}
                          className="rounded border border-white/10 bg-[#17171B] px-2 py-0.5 text-[11px] text-[#98989F]"
                        >
                          {g}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    {group.recommendations.map((item) => (
                      <MovieCard3D
                        key={item.movie.id}
                        movie={item.movie}
                        badgeText={`${item.matchPercentage}% Match`}
                        explanation={item.explanation}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </section>
          )}

          {/* 3. Similar Movies */}
          <section>
            <div className="mb-5 flex items-center gap-2">
              <Users className="h-5 w-5 text-[#E50926]" />
              <h2 className="font-display text-2xl font-bold text-[#F5F5F5]">
                Similar Movies to Your Profile
              </h2>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {data.similarMovies.map((item) => (
                <MovieCard3D
                  key={item.movie.id}
                  movie={item.movie}
                  badgeText={`${item.matchPercentage}%`}
                  explanation={item.explanation}
                />
              ))}
            </div>
          </section>

          {/* 4. Popular in Your Favourite Genres */}
          <section>
            <div className="mb-5 flex items-center gap-2">
              <Flame className="h-5 w-5 text-[#E50926]" />
              <h2 className="font-display text-2xl font-bold text-[#F5F5F5]">
                {data.favoriteGenres.length > 0
                  ? 'Popular in Your Favourite Genres'
                  : 'Trending Across Top Genres'}
              </h2>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {data.popularInFavouriteGenres.map((item) => (
                <MovieCard3D
                  key={item.movie.id}
                  movie={item.movie}
                  explanation={item.explanation}
                />
              ))}
            </div>
          </section>

          {/* 5. Highly Rated Movies */}
          <section>
            <div className="mb-5 flex items-center gap-2">
              <Star className="h-5 w-5 text-[#E50926]" />
              <h2 className="font-display text-2xl font-bold text-[#F5F5F5]">
                Highest Bayesian-Rated Films
              </h2>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {data.highlyRatedMovies.map((item) => (
                <MovieCard3D
                  key={item.movie.id}
                  movie={item.movie}
                  explanation={`Community avg ${item.movie.avgRating.toFixed(
                    1
                  )}★ across ${item.movie.ratingCount} ratings.`}
                />
              ))}
            </div>
          </section>

          {/* How Recommendations Work Explainer */}
          <section className="rounded-2xl border border-white/[0.09] bg-[#101013] p-6 sm:p-8">
            <div className="flex items-center gap-2.5">
              <Cpu className="h-5 w-5 text-[#E50926]" />
              <h2 className="font-display text-xl font-bold text-[#F5F5F5]">
                How the Hybrid Recommendation Engine Works
              </h2>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
              <div className="rounded-xl border border-white/[0.07] bg-[#17171B] p-5">
                <p className="font-mono text-xs text-[#FF3448]">
                  01 · CONTENT-BASED FILTERING
                </p>
                <p className="mt-2 text-sm leading-relaxed text-[#98989F]">
                  Builds a weighted genre affinity vector from your past
                  ratings (4–5★ boost genre weights; 1–2★ penalize). Candidates
                  are scored via cosine similarity against your taste profile.
                </p>
              </div>

              <div className="rounded-xl border border-white/[0.07] bg-[#17171B] p-5">
                <p className="font-mono text-xs text-[#FF3448]">
                  02 · ITEM COLLABORATIVE FILTERING
                </p>
                <p className="mt-2 text-sm leading-relaxed text-[#98989F]">
                  Computes mean-centered adjusted cosine similarity between
                  films co-rated by at least{' '}
                  {data.algorithmInfo.minSharedRatingsForCF} shared users, with
                  confidence shrinkage to prevent sparse noise.
                </p>
              </div>

              <div className="rounded-xl border border-white/[0.07] bg-[#17171B] p-5">
                <p className="font-mono text-xs text-[#FF3448]">
                  03 · WEIGHTED HYBRID BLENDING
                </p>
                <p className="mt-2 text-sm leading-relaxed text-[#98989F]">
                  Normalized scores combine with Bayesian community priors (m ={' '}
                  {data.algorithmInfo.bayesianPriorCount}):
                </p>
                <code className="mt-2 block rounded bg-[#080808] p-2 font-mono text-[11px] text-[#F5F5F5]">
                  {data.algorithmInfo.formulaWithCollab}
                </code>
              </div>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}
