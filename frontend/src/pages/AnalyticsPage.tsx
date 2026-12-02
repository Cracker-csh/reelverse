import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  AlertTriangle,
  Award,
  BarChart3,
  Film,
  Info,
  MessageSquare,
  Star,
  Users,
} from 'lucide-react';
import { api } from '../services/api';
import type {
  AnalyticsGenres,
  AnalyticsOverview,
  AnalyticsRatings,
  AnalyticsTrends,
} from '../types';
import { AnalyticsSkeleton } from '../components/Skeletons';
import { MoviePoster } from '../components/MoviePoster';

const TOOLTIP_STYLE = {
  backgroundColor: '#17171B',
  border: '1px solid rgba(255,255,255,0.12)',
  borderRadius: '10px',
  color: '#F5F5F5',
  fontSize: '12px',
};

export function AnalyticsPage() {
  const [overview, setOverview] = useState<AnalyticsOverview | null>(null);
  const [ratingsData, setRatingsData] = useState<AnalyticsRatings | null>(null);
  const [genresData, setGenresData] = useState<AnalyticsGenres | null>(null);
  const [trendsData, setTrendsData] = useState<AnalyticsTrends | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const [ov, rt, gn, tr] = await Promise.all([
        api.analytics.overview(),
        api.analytics.ratings(),
        api.analytics.genres(),
        api.analytics.trends(),
      ]);
      setOverview(ov);
      setRatingsData(rt);
      setGenresData(gn);
      setTrendsData(tr);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to load analytics metrics.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="border-b border-white/[0.09] pb-8">
        <div className="flex items-center gap-2 font-mono text-xs tracking-widest text-[#FF3448] uppercase">
          <BarChart3 className="h-3.5 w-3.5" />
          <span>SQLite Telemetry &amp; Aggregation</span>
        </div>
        <h1 className="mt-1.5 font-display text-3xl font-bold text-[#F5F5F5] sm:text-4xl">
          Ratings Analytics Dashboard
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-[#98989F]">
          Real-time statistical breakdown of catalog performance, star
          distributions, genre averages, release-era trends, and rating
          activity computed directly from database records.
        </p>
      </div>

      {loading ? (
        <div className="mt-8">
          <AnalyticsSkeleton />
        </div>
      ) : error ? (
        <div className="mt-8 rounded-2xl border border-[#E50926]/40 bg-[#17171B] p-10 text-center">
          <AlertTriangle className="mx-auto h-8 w-8 text-[#FF3448]" />
          <p className="mt-3 text-sm text-[#F5F5F5]">{error}</p>
          <button
            type="button"
            onClick={fetchAll}
            className="mt-4 rounded-xl bg-[#E50926] px-5 py-2 text-sm font-semibold text-white"
          >
            Retry
          </button>
        </div>
      ) : overview && ratingsData && genresData && trendsData ? (
        <div className="mt-8 space-y-8">
          {/* Demo vs Live Data Transparency Banner */}
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-white/[0.09] bg-[#101013] px-4 py-3 text-xs text-[#98989F] sm:flex-row sm:items-center">
            <div className="flex items-center gap-2.5">
              <Info className="h-4 w-4 shrink-0 text-[#E50926]" />
              <span>
                Dataset composition:{' '}
                <strong className="text-[#F5F5F5]">
                  {overview.demoRatingsCount} seeded sample ratings
                </strong>{' '}
                +{' '}
                <strong className="text-[#FF3448]">
                  {overview.userRatingsCount} live user ratings
                </strong>{' '}
                ({overview.totalRatings} total). All metrics below reflect live
                SQLite queries.
              </span>
            </div>
            <span className="shrink-0 font-mono text-[11px] text-[#98989F]">
              Min Threshold (Top Rated): {overview.minRatingsThreshold} ratings
            </span>
          </div>

          {!overview.hasSufficientData ? (
            <div className="rounded-2xl border border-white/[0.09] bg-[#17171B] p-12 text-center">
              <Activity className="mx-auto h-10 w-10 text-[#98989F]" />
              <h2 className="mt-3 font-display text-xl font-bold text-[#F5F5F5]">
                Insufficient Rating Data
              </h2>
              <p className="mt-1 text-sm text-[#98989F]">
                Submit ratings on movies to populate live analytics charts.
              </p>
            </div>
          ) : (
            <>
              {/* 6 KPI Metric Cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
                <div className="rounded-xl border border-white/[0.09] bg-[#17171B] p-4">
                  <div className="flex items-center justify-between text-xs text-[#98989F]">
                    <span>Total Movies</span>
                    <Film className="h-4 w-4 text-[#E50926]" />
                  </div>
                  <p className="mt-2 font-display text-2xl font-bold text-[#F5F5F5]">
                    {overview.totalMovies}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[#98989F]">
                    In catalog
                  </p>
                </div>

                <div className="rounded-xl border border-white/[0.09] bg-[#17171B] p-4">
                  <div className="flex items-center justify-between text-xs text-[#98989F]">
                    <span>Registered Users</span>
                    <Users className="h-4 w-4 text-[#E50926]" />
                  </div>
                  <p className="mt-2 font-display text-2xl font-bold text-[#F5F5F5]">
                    {overview.totalUsers}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[#98989F]">
                    {ratingsData.userBehavior.activeRaters} active raters
                  </p>
                </div>

                <div className="rounded-xl border border-white/[0.09] bg-[#17171B] p-4">
                  <div className="flex items-center justify-between text-xs text-[#98989F]">
                    <span>Total Ratings</span>
                    <Activity className="h-4 w-4 text-[#E50926]" />
                  </div>
                  <p className="mt-2 font-display text-2xl font-bold text-[#F5F5F5]">
                    {overview.totalRatings}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[#98989F]">
                    {overview.totalReviews} written reviews
                  </p>
                </div>

                <div className="rounded-xl border border-white/[0.09] bg-[#17171B] p-4">
                  <div className="flex items-center justify-between text-xs text-[#98989F]">
                    <span>Overall Avg</span>
                    <Star className="h-4 w-4 fill-[#E50926] text-[#FF3448]" />
                  </div>
                  <p className="mt-2 font-display text-2xl font-bold text-[#F5F5F5]">
                    {overview.overallAverageRating.toFixed(2)}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[#98989F]">
                    Out of 5.00 stars
                  </p>
                </div>

                <div className="rounded-xl border border-white/[0.09] bg-[#17171B] p-4">
                  <div className="flex items-center justify-between text-xs text-[#98989F]">
                    <span>Top Genre</span>
                    <BarChart3 className="h-4 w-4 text-[#E50926]" />
                  </div>
                  <p className="mt-2 truncate font-display text-xl font-bold text-[#F5F5F5]">
                    {overview.mostPopularGenre?.name ?? '—'}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[#98989F]">
                    {overview.mostPopularGenre?.ratingCount ?? 0} ratings
                  </p>
                </div>

                <div className="rounded-xl border border-white/[0.09] bg-[#17171B] p-4">
                  <div className="flex items-center justify-between text-xs text-[#98989F]">
                    <span>Highest Rated</span>
                    <Award className="h-4 w-4 text-[#E50926]" />
                  </div>
                  {overview.highestRatedMovie ? (
                    <Link
                      to={`/movies/${overview.highestRatedMovie.id}`}
                      className="mt-2 flex items-center gap-2.5 group"
                    >
                      <div className="w-9 shrink-0 overflow-hidden rounded border border-white/[0.09]">
                        <MoviePoster
                          title={overview.highestRatedMovie.title}
                          releaseYear={overview.highestRatedMovie.releaseYear}
                          posterPath={overview.highestRatedMovie.posterPath}
                          posterUrl={overview.highestRatedMovie.posterUrl}
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-bold text-[#F5F5F5] group-hover:text-[#FF3448]">
                          {overview.highestRatedMovie.title}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-[#FF3448]">
                          {overview.highestRatedMovie.avgRating.toFixed(2)}★ (
                          {overview.highestRatedMovie.ratingCount})
                        </p>
                      </div>
                    </Link>
                  ) : (
                    <p className="mt-2 text-sm text-[#98989F]">
                      Needs {overview.minRatingsThreshold}+ ratings
                    </p>
                  )}
                </div>
              </div>

              {/* CHART 1 & CHART 2 */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Chart 1: Rating Distribution (1-5 Stars) */}
                <div className="rounded-2xl border border-white/[0.09] bg-[#17171B] p-5 sm:p-6">
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h2 className="font-display text-lg font-bold text-[#F5F5F5]">
                        Rating Distribution (1–5 Stars)
                      </h2>
                      <p className="text-xs text-[#98989F]">
                        Breakdown of sample vs live user ratings per star tier
                      </p>
                    </div>
                  </div>
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={ratingsData.distribution}>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="rgba(255,255,255,0.06)"
                        />
                        <XAxis
                          dataKey="star"
                          stroke="#98989F"
                          fontSize={12}
                          tickLine={false}
                        />
                        <YAxis
                          stroke="#98989F"
                          fontSize={12}
                          tickLine={false}
                          allowDecimals={false}
                        />
                        <Tooltip contentStyle={TOOLTIP_STYLE} />
                        <Bar
                          dataKey="demoCount"
                          name="Sample Ratings"
                          stackId="a"
                          fill="#E50926"
                          radius={[0, 0, 0, 0]}
                        />
                        <Bar
                          dataKey="liveCount"
                          name="Live User Ratings"
                          stackId="a"
                          fill="#FF8A95"
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Chart 2: Genre Analysis (Horizontal Bar) */}
                <div className="rounded-2xl border border-white/[0.09] bg-[#17171B] p-5 sm:p-6">
                  <div className="mb-4">
                    <h2 className="font-display text-lg font-bold text-[#F5F5F5]">
                      Genre Performance Analysis
                    </h2>
                    <p className="text-xs text-[#98989F]">
                      Average community rating across each cinema genre
                    </p>
                  </div>
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={genresData.genres}
                        layout="vertical"
                        margin={{ left: 10, right: 20 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="rgba(255,255,255,0.06)"
                        />
                        <XAxis
                          type="number"
                          domain={[0, 5]}
                          stroke="#98989F"
                          fontSize={12}
                        />
                        <YAxis
                          type="category"
                          dataKey="genre"
                          stroke="#F5F5F5"
                          fontSize={12}
                          width={80}
                          tickLine={false}
                        />
                        <Tooltip contentStyle={TOOLTIP_STYLE} />
                        <Bar
                          dataKey="avgRating"
                          name="Avg Rating"
                          fill="#E50926"
                          radius={[0, 6, 6, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* CHART 3 & CHART 4 */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Chart 3: Top Rated Movies (>= 3 ratings threshold) */}
                <div className="rounded-2xl border border-white/[0.09] bg-[#17171B] p-5 sm:p-6">
                  <div className="mb-4">
                    <h2 className="font-display text-lg font-bold text-[#F5F5F5]">
                      Top Rated Movies (&ge; {ratingsData.minRatingsThreshold}{' '}
                      Ratings)
                    </h2>
                    <p className="text-xs text-[#98989F]">
                      Minimum rating threshold applied for statistical
                      reliability
                    </p>
                  </div>
                  {ratingsData.topRatedMovies.length === 0 ? (
                    <div className="flex h-72 items-center justify-center text-sm text-[#98989F]">
                      No movies meet the minimum {ratingsData.minRatingsThreshold}
                      -rating threshold yet.
                    </div>
                  ) : (
                    <div className="h-72 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={ratingsData.topRatedMovies.slice(0, 7)}
                          layout="vertical"
                          margin={{ left: 10, right: 20 }}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="rgba(255,255,255,0.06)"
                          />
                          <XAxis
                            type="number"
                            domain={[0, 5]}
                            stroke="#98989F"
                            fontSize={12}
                          />
                          <YAxis
                            type="category"
                            dataKey="title"
                            stroke="#F5F5F5"
                            fontSize={11}
                            width={130}
                            tickLine={false}
                            tickFormatter={(v: string) =>
                              v.length > 18 ? `${v.slice(0, 17)}…` : v
                            }
                          />
                          <Tooltip contentStyle={TOOLTIP_STYLE} />
                          <Bar
                            dataKey="avgRating"
                            name="Avg Rating"
                            fill="#FF3448"
                            radius={[0, 6, 6, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

                {/* Chart 4: Movie Release Year Analysis */}
                <div className="rounded-2xl border border-white/[0.09] bg-[#17171B] p-5 sm:p-6">
                  <div className="mb-4">
                    <h2 className="font-display text-lg font-bold text-[#F5F5F5]">
                      Release Year vs Average Rating
                    </h2>
                    <p className="text-xs text-[#98989F]">
                      Rating quality and volume across film release years
                    </p>
                  </div>
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={trendsData.releaseYearAnalysis}>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="rgba(255,255,255,0.06)"
                        />
                        <XAxis dataKey="year" stroke="#98989F" fontSize={11} />
                        <YAxis
                          yAxisId="left"
                          domain={[0, 5]}
                          stroke="#98989F"
                          fontSize={12}
                        />
                        <YAxis
                          yAxisId="right"
                          orientation="right"
                          stroke="#98989F"
                          fontSize={12}
                          allowDecimals={false}
                        />
                        <Tooltip contentStyle={TOOLTIP_STYLE} />
                        <Bar
                          yAxisId="right"
                          dataKey="ratingCount"
                          name="Rating Volume"
                          fill="rgba(255,255,255,0.14)"
                          radius={[4, 4, 0, 0]}
                        />
                        <Line
                          yAxisId="left"
                          type="monotone"
                          dataKey="avgRating"
                          name="Avg Rating"
                          stroke="#E50926"
                          strokeWidth={2.5}
                          dot={{ r: 3, fill: '#FF3448' }}
                        />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* CHART 5: Ratings Activity Over Time */}
              <div className="rounded-2xl border border-white/[0.09] bg-[#17171B] p-5 sm:p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#F5F5F5]">
                      Ratings Activity Over Time
                    </h2>
                    <p className="text-xs text-[#98989F]">
                      Daily submission timeline combining historical demo activity
                      and live user ratings
                    </p>
                  </div>
                </div>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={trendsData.ratingsActivity}>
                      <defs>
                        <linearGradient
                          id="activityRed"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="5%"
                            stopColor="#E50926"
                            stopOpacity={0.45}
                          />
                          <stop
                            offset="95%"
                            stopColor="#E50926"
                            stopOpacity={0}
                          />
                        </linearGradient>
                      </defs>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="rgba(255,255,255,0.06)"
                      />
                      <XAxis dataKey="label" stroke="#98989F" fontSize={12} />
                      <YAxis
                        stroke="#98989F"
                        fontSize={12}
                        allowDecimals={false}
                      />
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                      <Area
                        type="monotone"
                        dataKey="count"
                        name="Ratings Submitted"
                        stroke="#E50926"
                        strokeWidth={2}
                        fill="url(#activityRed)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* ADDITIONAL ANALYTICS: Most Reviewed, Genre Comparison & User Behavior */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                {/* Most Reviewed Movies */}
                <div className="rounded-2xl border border-white/[0.09] bg-[#17171B] p-5 sm:p-6">
                  <div className="mb-4 flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-[#E50926]" />
                    <h3 className="font-display text-base font-bold text-[#F5F5F5]">
                      Most Reviewed Movies
                    </h3>
                  </div>
                  <div className="space-y-3">
                    {ratingsData.mostReviewedMovies.map((m) => (
                      <Link
                        key={m.id}
                        to={`/movies/${m.id}`}
                        className="group flex items-center justify-between rounded-xl border border-white/[0.07] bg-[#101013] px-3 py-2 transition hover:border-[#E50926]/50"
                      >
                        <div className="flex min-w-0 items-center gap-3 pr-3">
                          <div className="w-9 shrink-0 overflow-hidden rounded border border-white/[0.09]">
                            <MoviePoster
                              title={m.title}
                              releaseYear={m.releaseYear}
                              posterPath={m.posterPath}
                              posterUrl={m.posterUrl}
                              className="transition duration-300 group-hover:scale-105"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#F5F5F5] group-hover:text-[#FF3448]">
                              {m.title}
                            </p>
                            <p className="font-mono text-[11px] text-[#98989F]">
                              {m.releaseYear} · {m.avgRating.toFixed(1)}★
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-md bg-[#E50926]/15 px-2 py-0.5 font-mono text-xs text-[#FF3448]">
                          {m.reviewCount}{' '}
                          {m.reviewCount === 1 ? 'review' : 'reviews'}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>

                {/* User Rating Behavior */}
                <div className="rounded-2xl border border-white/[0.09] bg-[#17171B] p-5 sm:p-6">
                  <div className="mb-4 flex items-center gap-2">
                    <Users className="h-4 w-4 text-[#E50926]" />
                    <h3 className="font-display text-base font-bold text-[#F5F5F5]">
                      User Rating Behaviour
                    </h3>
                  </div>
                  <div className="rounded-xl border border-white/[0.07] bg-[#101013] p-4">
                    <p className="text-xs text-[#98989F]">
                      Average Ratings per Active User
                    </p>
                    <p className="mt-1 font-display text-3xl font-bold text-[#F5F5F5]">
                      {ratingsData.userBehavior.avgRatingsPerUser}
                    </p>
                  </div>
                  <div className="mt-4 space-y-2.5">
                    {ratingsData.userBehavior.segments.map((seg) => (
                      <div
                        key={seg.label}
                        className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-[#101013] px-3.5 py-2 text-xs"
                      >
                        <span className="text-[#D4D4D8]">{seg.label}</span>
                        <span className="font-mono font-semibold text-[#FF3448]">
                          {seg.count} users
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Genre Rating Comparison Table */}
                <div className="rounded-2xl border border-white/[0.09] bg-[#17171B] p-5 sm:p-6">
                  <div className="mb-4 flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-[#E50926]" />
                    <h3 className="font-display text-base font-bold text-[#F5F5F5]">
                      Genre Popularity &amp; Approval
                    </h3>
                  </div>
                  <div className="space-y-2">
                    {genresData.genres.map((g) => (
                      <div
                        key={g.genre}
                        className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-[#101013] px-3 py-2 text-xs"
                      >
                        <div>
                          <span className="font-medium text-[#F5F5F5]">
                            {g.genre}
                          </span>
                          <span className="ml-2 font-mono text-[10px] text-[#98989F]">
                            ({g.ratingCount} ratings)
                          </span>
                        </div>
                        <div className="flex items-center gap-3 font-mono">
                          <span className="text-[#98989F]">
                            {g.highRatingShare}% 4★+
                          </span>
                          <span className="font-semibold text-[#FF3448]">
                            {g.avgRating.toFixed(2)}★
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
