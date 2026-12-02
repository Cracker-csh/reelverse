import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { prisma } from '../src/utils/prisma';

const app = createApp();

describe('REELVERSE Backend API Integration Tests', () => {
  const testEmail = `test_${Date.now()}@reelverse.app`;
  let authToken = '';
  let createdUserId = 0;
  let sampleMovieId = 0;

  afterAll(async () => {
    if (createdUserId > 0) {
      await prisma.user.deleteMany({ where: { id: createdUserId } });
    }
    await prisma.$disconnect();
  });

  it('GET /api/health returns service and database status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.api).toBe('available');
    expect(res.body.database).toBe('connected');
    expect(res.body.environment).toBeTruthy();
  });

  it('GET /api/movies supports search, genre filtering, and pagination', async () => {
    const listRes = await request(app).get('/api/movies?genre=Sci-Fi&limit=5');
    expect(listRes.status).toBe(200);
    expect(Array.isArray(listRes.body.movies)).toBe(true);
    expect(listRes.body.movies.length).toBeGreaterThan(0);
    expect(
      listRes.body.movies.every((m: { genres: string[] }) =>
        m.genres.includes('Sci-Fi')
      )
    ).toBe(true);

    sampleMovieId = listRes.body.movies[0].id;

    const searchRes = await request(app).get('/api/movies/search?q=Inception');
    expect(searchRes.status).toBe(200);
    expect(
      searchRes.body.movies.some((m: { title: string }) =>
        m.title.includes('Inception')
      )
    ).toBe(true);

    // Verify authentic non-SVG poster image is served for movies
    const inception = searchRes.body.movies.find((m: { title: string }) =>
      m.title === 'Inception'
    );
    expect(inception?.posterPath).toMatch(/^\/posters\/.+\.(jpg|jpeg|png|webp)$/);
    const posterRes = await request(app).get(inception.posterPath);
    expect(posterRes.status).toBe(200);
    expect(posterRes.headers['content-type']).toMatch(/^image\/(jpeg|png|webp)/);
  });

  it('registers, rejects duplicate email, and logs in with JWT', async () => {
    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Vitest Reviewer',
      email: testEmail,
      password: 'Password123!',
    });

    expect(regRes.status).toBe(201);
    expect(regRes.body.token).toBeTruthy();
    expect(regRes.body.user.email).toBe(testEmail);
    expect(regRes.body.user.passwordHash).toBeUndefined();
    authToken = regRes.body.token;
    createdUserId = regRes.body.user.id;

    const dupRes = await request(app).post('/api/auth/register').send({
      name: 'Duplicate',
      email: testEmail,
      password: 'Password123!',
    });
    expect(dupRes.status).toBe(409);

    const badLogin = await request(app).post('/api/auth/login').send({
      email: testEmail,
      password: 'WrongPassword',
    });
    expect(badLogin.status).toBe(401);

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${authToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe(testEmail);
  });

  it('creates and updates ratings without duplicates and sanitizes reviews', async () => {
    // Unauthenticated rating must be rejected
    const unauth = await request(app)
      .post('/api/ratings')
      .send({ movieId: sampleMovieId, score: 5 });
    expect(unauth.status).toBe(401);

    const createRating = await request(app)
      .post('/api/ratings')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ movieId: sampleMovieId, score: 4 });
    expect(createRating.status).toBe(201);
    const ratingId = createRating.body.rating.id;

    // Update via PUT /api/ratings/:id
    const updateRating = await request(app)
      .put(`/api/ratings/${ratingId}`)
      .set('Authorization', `Bearer ${authToken}`)
      .send({ score: 5 });
    expect(updateRating.status).toBe(200);
    expect(updateRating.body.rating.score).toBe(5);

    // Submit review with HTML tags -> tags must be stripped
    const revRes = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        movieId: sampleMovieId,
        content: '<script>alert(1)</script>Remarkable cinematography and pacing.',
      });
    expect(revRes.status).toBe(201);
    expect(revRes.body.review.content).not.toContain('<script>');
    expect(revRes.body.review.content).toContain('Remarkable cinematography');
  });

  it('adds and removes movies from authenticated watchlist', async () => {
    const addRes = await request(app)
      .post('/api/watchlist')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ movieId: sampleMovieId });
    expect(addRes.status).toBe(201);

    const listRes = await request(app)
      .get('/api/watchlist')
      .set('Authorization', `Bearer ${authToken}`);
    expect(listRes.status).toBe(200);
    expect(
      listRes.body.movies.some((m: { id: number }) => m.id === sampleMovieId)
    ).toBe(true);

    const delRes = await request(app)
      .delete(`/api/watchlist/${sampleMovieId}`)
      .set('Authorization', `Bearer ${authToken}`);
    expect(delRes.status).toBe(200);
    expect(delRes.body.inWatchlist).toBe(false);
  });

  it('computes live analytics endpoints from database records', async () => {
    const [ov, rt, gn, tr] = await Promise.all([
      request(app).get('/api/analytics/overview'),
      request(app).get('/api/analytics/ratings'),
      request(app).get('/api/analytics/genres'),
      request(app).get('/api/analytics/trends'),
    ]);

    expect(ov.status).toBe(200);
    expect(ov.body.totalMovies).toBeGreaterThanOrEqual(30);
    expect(rt.status).toBe(200);
    expect(rt.body.distribution).toHaveLength(5);
    expect(gn.status).toBe(200);
    expect(gn.body.genres.length).toBeGreaterThanOrEqual(8);
    expect(tr.status).toBe(200);
    expect(Array.isArray(tr.body.releaseYearAnalysis)).toBe(true);
    expect(Array.isArray(tr.body.ratingsActivity)).toBe(true);
  });
});
