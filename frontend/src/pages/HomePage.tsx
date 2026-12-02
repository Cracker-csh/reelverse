import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  Compass,
  Film,
  Flame,
  Layers,
  Sparkles,
  Star,
  TrendingUp,
} from 'lucide-react';
import { api } from '../services/api';
import type { GenreItem, Movie, RecommendationPayload } from '../types';
import { Hero3DScene } from '../components/Hero3DScene';
import { MovieCard3D } from '../components/MovieCard3D';
import { MoviePoster } from '../components/MoviePoster';
import { MovieCardSkeleton } from '../components/Skeletons';
import { useAuth } from '../context/AuthContext';

const GENRE_ACCENTS: Record<string, string> = {
  Action: 'from-[#E50926]/20 to-transparent border-white/[0.09]',
  Thriller: 'from-[#B91C1C]/20 to-transparent border-white/[0.09]',
  'Sci-Fi': 'from-[#FF3448]/20 to-transparent border-white/[0.09]',
  Comedy: 'from-white/[0.08] to-transparent border-white/[0.09]',
  Drama: 'from-[#E50926]/15 to-transparent border-white/[0.09]',
  Horror: 'from-[#991B1B]/25 to-transparent border-white/[0.09]',
  Romance: 'from-[#FB7185]/15 to-transparent border-white/[0.09]',
  Animation: 'from-[#FF3448]/15 to-transparent border-white/[0.09]',
};

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Discover Movies',
    description:
      'Explore our curated cinema archive with instant search, multi-genre filtering, release year controls, and community rating thresholds.',
    icon: Compass,
  },
  {
    step: '02',
    title: 'Rate Your Favourites',
    description:
      'Score films on a 1–5 star scale and publish reviews. Every rating updates community distributions and sharpens your taste profile.',
    icon: Star,
  },
  {
    step: '03',
    title: 'Get Personalized Recommendations',
    description:
      'Our hybrid engine combines weighted genre affinity with item-based collaborative filtering and Bayesian community confidence.',
    icon: Sparkles,
  },
];

export function HomePage() {
  const { isAuthenticated } = useAuth();
  const [trending, setTrending] = useState<Movie[]>([]);
  const [genres, setGenres] = useState<GenreItem[]>([]);
  const [recData, setRecData] = useState<RecommendationPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const mouseRef = useRef({ x: 0, y: 0 });

  const loadHomeData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [moviesRes, genresRes, recRes] = await Promise.all([
        api.movies.list({ sort: 'popularity', limit: 8 }),
        api.movies.genres(),
        api.recommendations.get(),
      ]);
      setTrending(moviesRes.movies);
      setGenres(genresRes.genres);
      setRecData(recRes);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load catalog from backend API.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHomeData();
  }, [loadHomeData, isAuthenticated]);

  const handleHeroMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    mouseRef.current = { x: nx, y: ny };
    setParallax({ x: nx, y: ny });
  };

  const heroPosters = trending.slice(0, 3);

  return (
    <div>
      {/* HERO SECTION WITH 3D APERTURE + FLOATING PARALLAX POSTERS */}
      <section
        onMouseMove={handleHeroMouseMove}
        className="relative overflow-hidden border-b border-white/[0.09] bg-[#080808]"
      >
        <div className="cinema-vignette pointer-events-none absolute inset-0" />
        <Hero3DScene mouseRef={mouseRef} />

        {/* Subtle Top & Bottom Filmstrip Perforation Track */}
        <div className="film-perforations pointer-events-none absolute top-3 right-0 left-0 h-2 opacity-25" />

        <div className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-12 lg:px-8">
          {/* Left Copy & CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-6"
          >
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/[0.09] bg-[#101013] px-3.5 py-1.5 text-xs text-[#98989F]">
              <span className="h-2 w-2 rounded-full bg-[#E50926]" />
              <span>Hybrid Cinema Discovery &amp; Ratings Telemetry</span>
            </div>

            <h1 className="font-display text-4xl leading-[1.06] font-bold tracking-tight text-[#F5F5F5] sm:text-5xl lg:text-6xl">
              Your Next Favourite Movie{' '}
              <span className="text-[#E50926]">Starts Here.</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#98989F] sm:text-lg">
              REELVERSE pairs an atmospheric cinema catalog with transparent
              hybrid recommendations and live ratings analytics—helping you
              uncover standout films backed by real audience data.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                to="/discover"
                className="inline-flex items-center gap-2 rounded-xl bg-[#E50926] px-6 py-3.5 text-sm font-semibold text-white shadow-[0_10px_30px_rgba(229,9,38,0.35)] transition hover:bg-[#FF3448]"
              >
                <Compass className="h-4 w-4" />
                <span>Explore Movies</span>
              </Link>
              <Link
                to="/recommendations"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#17171B] px-6 py-3.5 text-sm font-semibold text-[#F5F5F5] transition hover:border-[#E50926]/60 hover:bg-[#1E1E24]"
              >
                <Sparkles className="h-4 w-4 text-[#FF3448]" />
                <span>Discover Recommendations</span>
              </Link>
            </div>

            <div className="mt-10 grid max-w-md grid-cols-3 gap-4 border-t border-white/[0.09] pt-6">
              <div>
                <p className="font-mono text-xl font-bold text-[#F5F5F5]">36+</p>
                <p className="text-xs text-[#98989F]">Curated Films</p>
              </div>
              <div>
                <p className="font-mono text-xl font-bold text-[#F5F5F5]">
                  Hybrid
                </p>
                <p className="text-xs text-[#98989F]">Content + CF Engine</p>
              </div>
              <div>
                <p className="font-mono text-xl font-bold text-[#F5F5F5]">
                  Live
                </p>
                <p className="text-xs text-[#98989F]">SQLite Analytics</p>
              </div>
            </div>
          </motion.div>

          {/* Right Floating 3D Movie Poster Composition */}
          <div className="relative flex min-h-[340px] items-center justify-center sm:min-h-[420px] lg:col-span-6">
            {heroPosters.length > 0 ? (
              <div className="relative flex h-[360px] w-full max-w-[460px] items-center justify-center sm:h-[430px]">
                {/* Left tilted poster */}
                {heroPosters[1] && (
                  <Link
                    to={`/movies/${heroPosters[1].id}`}
                    style={{
                      transform: `perspective(1000px) translate3d(${
                        -85 + parallax.x * -14
                      }px, ${18 + parallax.y * -10}px, -40px) rotateY(14deg) rotateZ(-5deg)`,
                    }}
                    className="absolute w-40 overflow-hidden rounded-xl border border-white/15 bg-[#17171B] shadow-[0_24px_50px_rgba(0,0,0,0.8)] transition-transform duration-200 ease-out hover:z-30 hover:border-[#E50926] sm:w-48"
                  >
                    <MoviePoster
                      title={heroPosters[1].title}
                      releaseYear={heroPosters[1].releaseYear}
                      posterPath={heroPosters[1].posterPath}
                      posterUrl={heroPosters[1].posterUrl}
                    />
                  </Link>
                )}

                {/* Right tilted poster */}
                {heroPosters[2] && (
                  <Link
                    to={`/movies/${heroPosters[2].id}`}
                    style={{
                      transform: `perspective(1000px) translate3d(${
                        88 + parallax.x * -16
                      }px, ${22 + parallax.y * -12}px, -45px) rotateY(-14deg) rotateZ(5deg)`,
                    }}
                    className="absolute w-40 overflow-hidden rounded-xl border border-white/15 bg-[#17171B] shadow-[0_24px_50px_rgba(0,0,0,0.8)] transition-transform duration-200 ease-out hover:z-30 hover:border-[#E50926] sm:w-48"
                  >
                    <MoviePoster
                      title={heroPosters[2].title}
                      releaseYear={heroPosters[2].releaseYear}
                      posterPath={heroPosters[2].posterPath}
                      posterUrl={heroPosters[2].posterUrl}
                    />
                  </Link>
                )}

                {/* Center hero focal poster */}
                {heroPosters[0] && (
                  <Link
                    to={`/movies/${heroPosters[0].id}`}
                    style={{
                      transform: `perspective(1000px) translate3d(${
                        parallax.x * 12
                      }px, ${parallax.y * 8}px, 35px) rotateX(${
                        -parallax.y * 5
                      }deg) rotateY(${parallax.x * 6}deg)`,
                    }}
                    className="group relative z-20 w-48 overflow-hidden rounded-xl border border-[#E50926]/50 bg-[#17171B] shadow-[0_30px_70px_rgba(0,0,0,0.9),0_0_40px_rgba(229,9,38,0.22)] transition-transform duration-150 ease-out sm:w-56"
                  >
                    <MoviePoster
                      title={heroPosters[0].title}
                      releaseYear={heroPosters[0].releaseYear}
                      posterPath={heroPosters[0].posterPath}
                      posterUrl={heroPosters[0].posterUrl}
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#080808] via-[#080808]/80 to-transparent p-3.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono text-[10px] tracking-wider text-[#FF3448] uppercase">
                          #1 Trending
                        </span>
                        <span className="flex items-center gap-1 font-mono font-semibold text-white">
                          <Star className="h-3 w-3 fill-[#E50926] text-[#FF3448]" />
                          {heroPosters[0].avgRating.toFixed(1)}
                        </span>
                      </div>
                      <p className="mt-1 truncate font-display text-sm font-bold text-white">
                        {heroPosters[0].title}
                      </p>
                    </div>
                  </Link>
                )}
              </div>
            ) : (
              <div className="flex h-80 w-60 items-center justify-center rounded-xl border border-white/[0.09] bg-[#17171B]">
                <Film className="h-10 w-10 text-[#E50926]/60" />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* TRENDING MOVIES */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 font-mono text-xs tracking-widest text-[#FF3448] uppercase">
              <Flame className="h-3.5 w-3.5" />
              <span>Now Trending</span>
            </div>
            <h2 className="mt-1.5 font-display text-2xl font-bold text-[#F5F5F5] sm:text-3xl">
              Trending Across REELVERSE
            </h2>
          </div>
          <Link
            to="/discover"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#98989F] transition hover:text-white"
          >
            <span>View Full Catalog</span>
            <ArrowRight className="h-4 w-4 text-[#E50926]" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <MovieCardSkeleton key={i} />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-[#E50926]/40 bg-[#17171B] p-8 text-center">
            <AlertTriangle className="mx-auto h-7 w-7 text-[#FF3448]" />
            <p className="mt-2 text-sm text-[#F5F5F5]">{error}</p>
            <button
              type="button"
              onClick={loadHomeData}
              className="mt-4 rounded-xl bg-[#E50926] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#FF3448]"
            >
              Retry Connection
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {trending.map((movie) => (
              <MovieCard3D key={movie.id} movie={movie} />
            ))}
          </div>
        )}
      </section>

      {/* POPULAR GENRES */}
      <section className="border-y border-white/[0.09] bg-[#101013] py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 font-mono text-xs tracking-widest text-[#FF3448] uppercase">
                <Layers className="h-3.5 w-3.5" />
                <span>Browse by Genre</span>
              </div>
              <h2 className="mt-1.5 font-display text-2xl font-bold text-[#F5F5F5] sm:text-3xl">
                Popular Genres
              </h2>
            </div>
            <Link
              to="/analytics"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#98989F] transition hover:text-white"
            >
              <span>Inspect Genre Analytics</span>
              <ArrowRight className="h-4 w-4 text-[#E50926]" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
            {genres.map((g) => (
              <Link
                key={g.id}
                to={`/discover?genre=${encodeURIComponent(g.name)}`}
                className={`group relative overflow-hidden rounded-xl border bg-gradient-to-br bg-[#17171B] p-5 transition duration-300 hover:-translate-y-0.5 hover:border-[#E50926]/60 ${
                  GENRE_ACCENTS[g.name] || 'from-white/10 to-transparent border-white/[0.09]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-display text-lg font-bold text-[#F5F5F5] transition group-hover:text-[#FF3448]">
                    {g.name}
                  </span>
                  <ArrowRight className="h-4 w-4 text-[#98989F] transition-transform group-hover:translate-x-1 group-hover:text-[#FF3448]" />
                </div>
                <p className="mt-2 font-mono text-xs text-[#98989F]">
                  {g.movieCount} {g.movieCount === 1 ? 'film' : 'films'}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* RECOMMENDED PREVIEW */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 font-mono text-xs tracking-widest text-[#FF3448] uppercase">
              <TrendingUp className="h-3.5 w-3.5" />
              <span>
                {isAuthenticated && !recData?.coldStart
                  ? 'Personalized Engine'
                  : 'Curated Picks'}
              </span>
            </div>
            <h2 className="mt-1.5 font-display text-2xl font-bold text-[#F5F5F5] sm:text-3xl">
              {isAuthenticated && !recData?.coldStart
                ? 'Recommended For You'
                : 'Top Community Recommendations'}
            </h2>
            <p className="mt-1 text-sm text-[#98989F]">
              {isAuthenticated && recData?.coldStart
                ? `Rate ${recData.ratingsNeeded} more ${
                    recData.ratingsNeeded === 1 ? 'movie' : 'movies'
                  } to activate full hybrid personalization.`
                : isAuthenticated
                  ? 'Ranked using your genre affinity profile, collaborative similarity, and community scores.'
                  : 'Sign in and rate 3 films to unlock personalized hybrid recommendations.'}
            </p>
          </div>

          <Link
            to="/recommendations"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.09] bg-[#17171B] px-4 py-2 text-sm font-medium text-[#F5F5F5] transition hover:border-[#E50926]/60"
          >
            <span>Open Recommendation Studio</span>
            <ArrowRight className="h-4 w-4 text-[#E50926]" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <MovieCardSkeleton key={i} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {(recData?.recommendedForYou ?? []).slice(0, 4).map((item) => (
              <MovieCard3D
                key={item.movie.id}
                movie={item.movie}
                badgeText={`${item.matchPercentage}% Match`}
                explanation={item.explanation}
              />
            ))}
          </div>
        )}
      </section>

      {/* HOW IT WORKS */}
      <section className="border-t border-white/[0.09] bg-[#101013] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="font-mono text-xs tracking-widest text-[#FF3448] uppercase">
              System Architecture
            </span>
            <h2 className="mt-1.5 font-display text-2xl font-bold text-[#F5F5F5] sm:text-3xl">
              How REELVERSE Works
            </h2>
            <p className="mt-2 text-sm text-[#98989F]">
              Every interaction feeds directly into persistent SQLite models and
              real-time analytical pipelines.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {HOW_IT_WORKS.map((stage) => {
              const Icon = stage.icon;
              return (
                <div
                  key={stage.step}
                  className="rounded-xl border border-white/[0.09] bg-[#17171B] p-6 transition hover:border-[#E50926]/40"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#E50926]/30 bg-[#E50926]/10 text-[#FF3448]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-mono text-xs font-semibold text-[#98989F]">
                      STAGE {stage.step}
                    </span>
                  </div>
                  <h3 className="mt-5 font-display text-lg font-bold text-[#F5F5F5]">
                    {stage.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#98989F]">
                    {stage.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
