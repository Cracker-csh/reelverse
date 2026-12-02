import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../config/env';
import { prisma } from '../utils/prisma';

export const POSTERS_DIR = path.resolve(__dirname, '..', '..', 'public', 'posters');

export function slugifyTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function isUsableTmdbKey(key: string): boolean {
  const trimmed = key.trim();
  return Boolean(trimmed) && trimmed !== 'your_tmdb_api_key';
}

/**
 * Finds a locally stored theatrical poster image file in backend/public/posters
 * matching the movie ID or title slug.
 */
export async function findLocalPosterFilename(
  movieId: number,
  title: string
): Promise<string | null> {
  try {
    const files = await fs.readdir(POSTERS_DIR);
    const slug = slugifyTitle(title);
    const byIdAndSlug = files.find((f) => f.startsWith(`${movieId}-${slug}.`));
    if (byIdAndSlug) return byIdAndSlug;

    const bySlug = files.find((f) => {
      const noExt = f.replace(/\.[^.]+$/, '');
      return noExt === slug || noExt.endsWith(`-${slug}`);
    });
    return bySlug ?? null;
  } catch {
    return null;
  }
}

/**
 * Queries TMDB /3/search/movie by title and release year, extracts poster_path,
 * builds a w500 CDN URL, and persists it in SQLite so future loads avoid extra API calls.
 */
export async function resolveAndPersistTmdbPoster(
  movieId: number,
  title: string,
  releaseYear: number
): Promise<string | null> {
  if (!isUsableTmdbKey(env.tmdbApiKey)) return null;

  try {
    const url = new URL('https://api.themoviedb.org/3/search/movie');
    url.searchParams.set('api_key', env.tmdbApiKey.trim());
    url.searchParams.set('query', title);
    url.searchParams.set('year', String(releaseYear));
    url.searchParams.set('include_adult', 'false');

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);
    const response = await fetch(url.toString(), { signal: controller.signal });
    clearTimeout(timeout);

    if (!response.ok) return null;

    const data = (await response.json()) as {
      results?: Array<{
        title?: string;
        release_date?: string;
        poster_path?: string | null;
      }>;
    };

    const results = data.results ?? [];
    const exactMatch =
      results.find(
        (r) =>
          r.poster_path &&
          r.release_date?.startsWith(String(releaseYear)) &&
          r.title?.toLowerCase() === title.toLowerCase()
      ) ??
      results.find((r) => r.poster_path && r.release_date?.startsWith(String(releaseYear))) ??
      results.find((r) => r.poster_path);

    const posterPath = exactMatch?.poster_path;
    if (!posterPath) return null;

    const fullUrl = `https://image.tmdb.org/t/p/w500${posterPath}`;

    // Persist in database so subsequent page loads never re-fetch TMDB
    await prisma.movie.update({
      where: { id: movieId },
      data: { posterUrl: fullUrl },
    });

    return fullUrl;
  } catch {
    return null;
  }
}

/**
 * Syncs missing TMDB posterUrl values once at startup when TMDB_API_KEY is configured.
 * Skips any movie that already has a persisted TMDB CDN URL.
 */
export async function syncAllTmdbPostersIfConfigured(): Promise<void> {
  if (!isUsableTmdbKey(env.tmdbApiKey)) return;

  const movies = await prisma.movie.findMany({
    select: { id: true, title: true, releaseYear: true, posterUrl: true },
  });

  const pending = movies.filter(
    (m) => !m.posterUrl || !m.posterUrl.startsWith('https://image.tmdb.org/')
  );

  if (pending.length === 0) return;

  console.log(`[TMDB] Syncing w500 posters for ${pending.length} movies...`);
  for (const movie of pending) {
    await resolveAndPersistTmdbPoster(movie.id, movie.title, movie.releaseYear);
    await new Promise((r) => setTimeout(r, 120));
  }
  console.log('[TMDB] Poster sync finished.');
}
