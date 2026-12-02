# REELVERSE — Movie Recommendation & Ratings Analysis System

REELVERSE is a full-stack cinema discovery, hybrid movie recommendation, and ratings analytics platform built as a BCA Cybersecurity academic mini-project. It pairs a dark red-and-black cinematic interface (with interactive 3D elements) with a TypeScript/Express REST API, SQLite + Prisma ORM persistence, and a mathematically documented hybrid recommendation engine.

---

## System Architecture

```
+-------------------------------------------------------------------+
|                     FRONTEND (React + Vite + TS)                  |
|  Tailwind CSS | Framer Motion | React Three Fiber | Recharts      |
|  Pages: Home | Discover | Movie Details | Recommendations |       |
|         Analytics | Watchlist | Login / Register / Profile        |
+---------------------------------+---------------------------------+
                                  | REST / JSON + JWT Bearer Token
                                  v
+-------------------------------------------------------------------+
|                   BACKEND API (Node.js + Express + TS)            |
|  Helmet | Strict CORS | Rate Limiter | Zod Validation | Sanitizer |
|  Controllers -> Services:                                         |
|    - recommendationService.ts (Content + Item CF + Cold Start)    |
|    - analyticsService.ts      (DB Aggregations & Trends)          |
|    - posterService.ts         (SVG Artwork + Optional TMDB)       |
+---------------------------------+---------------------------------+
                                  | Prisma ORM (Parameterized Queries)
                                  v
+-------------------------------------------------------------------+
|                        SQLite Database (dev.db)                   |
|  User | Movie | Genre | MovieGenre | Rating | Review | Watchlist  |
+-------------------------------------------------------------------+
```

---

## Key Features

1. **Cinematic Home & 3D Experience**:
   - Interactive React Three Fiber 3D cinema aperture scene with crimson rim lighting, mouse-based parallax floating movie posters, and an automatic WebGL/mobile CSS fallback.
   - Trending films, 8 genre entry cards, live recommendation preview, and 3-stage system overview.
2. **Movie Discovery Engine**:
   - Real backend search across title and director, filtering by genre, release year, and minimum community rating, sorting by popularity/rating/year/title, Grid/List view toggle, and Load More pagination.
3. **Movie Details, Ratings & Reviews**:
   - Full film metadata, 1–5 star rating distribution breakdown, single-active-rating-per-user upsert (`POST /api/ratings`, `PUT /api/ratings/:id`), XSS-sanitized written reviews, watchlist toggle, and similar movies.
4. **Hybrid Recommendation Engine (`/recommendations`)**:
   - **Recommended for You**, **Because You Liked These Movies**, **Similar Movies**, **Popular in Your Favourite Genres**, **Highly Rated Movies**, and **How Recommendations Work** breakdown.
   - Transparent per-movie match percentage, signal breakdown (`Content`, `CF`, `Community`), and human-readable explanation.
5. **Ratings Analytics Dashboard (`/analytics`)**:
   - Live SQLite KPI cards + 5 interactive Recharts visualizations: Rating Distribution (1–5★), Genre Performance Analysis, Top Rated Movies (enforcing minimum 3 ratings threshold), Release Year vs Average Rating, and Ratings Activity Over Time, plus Most Reviewed Movies and User Rating Behaviour segments.
   - Clearly distinguishes seeded sample ratings from live user-submitted ratings.
6. **Security & Authentication**:
   - JWT authentication, `bcryptjs` password hashing (12 salt rounds), Zod server-side input validation, `express-rate-limit` on `/api/auth/login` and `/api/auth/register`, `helmet` security headers, restricted CORS, and HTML tag sanitization on user reviews.

---

## Database Schema (Prisma + SQLite)

- **User**: `id`, `name`, `email` (unique), `passwordHash`, `isDemo`, `createdAt`
- **Movie**: `id`, `title`, `description`, `releaseYear`, `duration`, `director`, `posterPath`, `posterUrl`, `tagline`, `popularity`, `createdAt`
- **Genre**: `id`, `name` (unique)
- **MovieGenre**: composite primary key `(movieId, genreId)` joining movies and genres
- **Rating**: `id`, `userId`, `movieId`, `score` (1–5), `isDemo`, `createdAt`, `updatedAt` with `@@unique([userId, movieId])` enforcing one active rating per user per movie
- **Review**: `id`, `userId`, `movieId`, `content`, `isDemo`, `createdAt`
- **Watchlist**: `id`, `userId`, `movieId`, `createdAt` with `@@unique([userId, movieId])`

---

## Recommendation Algorithm Explained

Implemented in `backend/src/services/recommendationService.ts`:

### 1. Content-Based Filtering (Primary Signal)
1. Retrieves all movies rated by the target user.
2. Builds a weighted genre affinity vector where positive ratings boost genre scores (`5★ -> +3`, `4★ -> +2`, `3★ -> +0.8`) and negative ratings penalize (`2★ -> -0.7`, `1★ -> -1.4`, clamped at `0` for cosine normalization).
3. Computes **cosine similarity** between the user's positive genre vector $U$ and each unrated candidate movie's binary genre vector $M$:
   $$S_{\text{content}}(U, M) = \frac{\sum_g U_g M_g}{\|U\|_2 \|M\|_2} \in [0, 1]$$

### 2. Item-Based Collaborative Filtering
1. For each candidate movie $c$ and user-rated movie $i$, identifies co-raters $U_{ci}$ who rated both films.
2. **Minimum Shared Ratings Guard**: If $|U_{ci}| < 2$, similarity is set to `0` to avoid noisy recommendations from coincidental single-user overlap.
3. Computes **mean-centered adjusted cosine similarity** with significance shrinkage $\frac{|U_{ci}|}{|U_{ci}| + 2}$, and predicts the user's score normalized to $[0, 1]$.

### 3. Bayesian Community Score
Prevents single-rating outliers from outranking consistently praised films:
$$B(m) = \frac{v \cdot R + m_0 \cdot C}{v + m_0}, \quad m_0 = 3$$
normalized to $[0, 1]$ via $(B(m) - 1) / 4$.

### 4. Hybrid Scoring Formula
- When collaborative neighbors exist ($|U_{ci}| \ge 2$):
  $$\text{HybridScore} = 0.50 \cdot S_{\text{content}} + 0.30 \cdot S_{\text{collab}} + 0.20 \cdot S_{\text{community}}$$
- When collaborative signal is unavailable:
  $$\text{HybridScore} = 0.72 \cdot S_{\text{content}} + 0.28 \cdot S_{\text{community}}$$

### 5. Cold-Start Handling
Users with fewer than **3 ratings** (`COLD_START_THRESHOLD = 3`) receive a curated blend of Bayesian community quality and popularity (`0.65 * Community + 0.35 * Popularity`) alongside a progress banner prompting them to rate 3 movies.

---

## Project Structure

```
Net-prime/
  backend/
    prisma/
      schema.prisma
      seed.ts
    src/
      config/env.ts
      controllers/
      middleware/
      routes/
      services/
        analyticsService.ts
        posterService.ts
        recommendationService.ts
      utils/
      validators/
      app.ts
      server.ts
    tests/
      api.test.ts
      recommendation.test.ts
    .env.example
    package.json
  frontend/
    src/
      components/
      context/
      layouts/
      pages/
      services/api.ts
      types/index.ts
      App.tsx
      index.css
      main.tsx
    .env.example
    package.json
    vite.config.ts
  .gitignore
  README.md
```

---

## REST API Endpoints

| Group | Method & Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| **Auth** | `POST /api/auth/register` | Public (Rate-limited) | Register a new user |
| **Auth** | `POST /api/auth/login` | Public (Rate-limited) | Sign in & receive JWT |
| **Auth** | `GET /api/auth/me` | JWT Required | Profile, stats & recent ratings |
| **Movies** | `GET /api/movies` | Optional JWT | Filter, search, sort & paginate |
| **Movies** | `GET /api/movies/search` | Optional JWT | Search movies by title/director |
| **Movies** | `GET /api/movies/genres` | Public | List genres & release years |
| **Movies** | `GET /api/movies/:id` | Optional JWT | Movie details, distribution & reviews |
| **Ratings** | `POST /api/ratings` | JWT Required | Create or upsert 1–5 star rating |
| **Ratings** | `PUT /api/ratings/:id` | JWT Required | Update user's existing rating |
| **Ratings** | `GET /api/ratings/movie/:movieId` | Public | Movie rating summary & distribution |
| **Reviews** | `POST /api/reviews` | JWT Required | Post sanitized review |
| **Reviews** | `GET /api/reviews/:movieId` | Public | List reviews for movie |
| **Watchlist** | `GET /api/watchlist` | JWT Required | Fetch user's saved movies |
| **Watchlist** | `POST /api/watchlist` | JWT Required | Add movie to watchlist |
| **Watchlist** | `DELETE /api/watchlist/:movieId` | JWT Required | Remove movie from watchlist |
| **Recommendations** | `GET /api/recommendations` | Optional JWT | Hybrid personalized recommendations |
| **Analytics** | `GET /api/analytics/overview` | Public | KPI overview metrics |
| **Analytics** | `GET /api/analytics/ratings` | Public | Star distribution, top rated, behavior |
| **Analytics** | `GET /api/analytics/genres` | Public | Genre averages & counts |
| **Analytics** | `GET /api/analytics/trends` | Public | Release year & activity timelines |
| **Posters** | `GET /api/posters/:id` | Public | Deterministic cinematic SVG poster |

---

## Installation & Running Locally

### Prerequisites
- Node.js v20+ and npm

### 1. Backend Setup
```bash
cd backend
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate dev --name init
npx tsx prisma/seed.ts
npm run dev
```
The backend API runs at `http://localhost:4000`.

> **Optional TMDB Posters**: To fetch TMDB posters server-side, set `TMDB_API_KEY` in `backend/.env`. The key stays strictly on the backend. Without it, REELVERSE serves crisp built-in cinematic SVG artwork for every movie.

### 2. Frontend Setup
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
The frontend runs at `http://localhost:5173` (proxying `/api` to `http://localhost:4000`).

### 3. Run Tests
```bash
cd backend
npm test
```

---

## Demo Login Credentials

- **Email**: `demo@reelverse.app`
- **Password**: `Reelverse@2026`
