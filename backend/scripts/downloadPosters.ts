import fs from 'node:fs/promises';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const POSTERS_DIR = path.resolve(__dirname, '..', 'public', 'posters');
const USER_AGENT = 'ReelverseAcademicProject/1.0 (https://localhost)';

function slugify(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function detectImageExt(buf: Buffer): 'jpg' | 'png' | 'webp' | null {
  if (buf.length < 12) return null;
  // JPEG
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  // PNG
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return 'png';
  }
  // WEBP (RIFF....WEBP)
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

async function fetchWikiSummaryImage(pageTitle: string): Promise<string | null> {
  const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
    pageTitle.replace(/ /g, '_')
  )}`;
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (!res.ok) return null;
  const data = (await res.json()) as {
    type?: string;
    description?: string;
    thumbnail?: { source?: string; width?: number; height?: number };
    originalimage?: { source?: string; width?: number; height?: number };
  };

  if (data.type === 'disambiguation') return null;

  const candidate = data.thumbnail?.source || data.originalimage?.source;
  if (!candidate) return null;
  if (candidate.toLowerCase().endsWith('.svg')) return null;

  // Prefer ~500px wide thumbnail for fast crisp w500-equivalent loading
  const sized = candidate.replace(/\/\d+px-/, '/500px-');
  return sized;
}

async function findPosterImageUrl(title: string, releaseYear: number): Promise<string | null> {
  // Try exact Wikipedia film page conventions first
  const directCandidates = [
    `${title} (${releaseYear} film)`,
    `${title} (film)`,
    title,
  ];

  for (const candidate of directCandidates) {
    const img = await fetchWikiSummaryImage(candidate);
    if (img) return img;
  }

  // Fallback to Wikipedia search
  const searchUrl = new URL('https://en.wikipedia.org/w/api.php');
  searchUrl.searchParams.set('action', 'query');
  searchUrl.searchParams.set('list', 'search');
  searchUrl.searchParams.set('srsearch', `${title} ${releaseYear} film`);
  searchUrl.searchParams.set('format', 'json');
  searchUrl.searchParams.set('srlimit', '4');

  const searchRes = await fetch(searchUrl.toString(), {
    headers: { 'User-Agent': USER_AGENT },
  });
  if (!searchRes.ok) return null;

  const searchData = (await searchRes.json()) as {
    query?: { search?: Array<{ title: string }> };
  };

  for (const item of searchData.query?.search ?? []) {
    const img = await fetchWikiSummaryImage(item.title);
    if (img) return img;
  }

  return null;
}

async function downloadBuffer(url: string): Promise<Buffer | null> {
  const res = await fetch(url, {
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'image/webp,image/png,image/jpeg,*/*',
    },
  });
  if (!res.ok) return null;
  const arr = await res.arrayBuffer();
  return Buffer.from(arr);
}

async function main() {
  await fs.mkdir(POSTERS_DIR, { recursive: true });
  const movies = await prisma.movie.findMany({ orderBy: { id: 'asc' } });

  console.log(`Downloading authentic theatrical posters for ${movies.length} movies...`);
  let successCount = 0;

  for (const movie of movies) {
    const slug = slugify(movie.title);
    const existingFiles = await fs.readdir(POSTERS_DIR);
    const already = existingFiles.find((f) => f.startsWith(`${movie.id}-${slug}.`));

    if (already) {
      const posterPath = `/posters/${already}`;
      await prisma.movie.update({
        where: { id: movie.id },
        data: { posterPath },
      });
      console.log(`[SKIP] #${movie.id} ${movie.title} -> ${posterPath}`);
      successCount++;
      continue;
    }

    const imageUrl = await findPosterImageUrl(movie.title, movie.releaseYear);
    if (!imageUrl) {
      console.warn(`[MISS] #${movie.id} ${movie.title} (${movie.releaseYear})`);
      continue;
    }

    let buf = await downloadBuffer(imageUrl);
    // If 500px thumb failed, try original URL without resize replacement
    if (!buf || !detectImageExt(buf)) {
      const original = imageUrl.replace(/\/500px-/, '/');
      if (original !== imageUrl) {
        buf = await downloadBuffer(original);
      }
    }

    if (!buf) {
      console.warn(`[FAIL] #${movie.id} ${movie.title} download failed`);
      continue;
    }

    const ext = detectImageExt(buf);
    if (!ext) {
      console.warn(`[INVALID] #${movie.id} ${movie.title} not a valid image`);
      continue;
    }

    const filename = `${movie.id}-${slug}.${ext}`;
    const fullPath = path.join(POSTERS_DIR, filename);
    await fs.writeFile(fullPath, buf);

    const posterPath = `/posters/${filename}`;
    await prisma.movie.update({
      where: { id: movie.id },
      data: { posterPath },
    });

    console.log(`[OK] #${movie.id} ${movie.title} (${movie.releaseYear}) -> ${posterPath} (${Math.round(buf.length / 1024)} KB)`);
    successCount++;

    // Polite delay to avoid rate limiting
    await new Promise((r) => setTimeout(r, 120));
  }

  console.log(`Completed: ${successCount}/${movies.length} authentic posters saved.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
