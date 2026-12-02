import { z } from 'zod';

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters.')
    .max(60, 'Name must be under 60 characters.'),
  email: z.string().trim().email('Please enter a valid email address.').toLowerCase(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters long.')
    .max(72, 'Password must be under 72 characters.'),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.').toLowerCase(),
  password: z.string().min(1, 'Password is required.'),
});

export const movieListQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  genre: z.string().trim().max(40).optional(),
  year: z.coerce.number().int().min(1900).max(2030).optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
  sort: z.enum(['popularity', 'rating', 'year', 'title']).optional().default('popularity'),
  order: z.enum(['asc', 'desc']).optional().default('desc'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(60).optional().default(12),
});

export const createRatingSchema = z.object({
  movieId: z.coerce.number().int().positive('Invalid movie ID.'),
  score: z.coerce
    .number()
    .int('Rating score must be a whole number from 1 to 5.')
    .min(1, 'Minimum rating is 1 star.')
    .max(5, 'Maximum rating is 5 stars.'),
});

export const updateRatingSchema = z.object({
  score: z.coerce
    .number()
    .int('Rating score must be a whole number from 1 to 5.')
    .min(1, 'Minimum rating is 1 star.')
    .max(5, 'Maximum rating is 5 stars.'),
});

export const createReviewSchema = z.object({
  movieId: z.coerce.number().int().positive('Invalid movie ID.'),
  content: z
    .string()
    .trim()
    .min(10, 'Review must be at least 10 characters long.')
    .max(1500, 'Review must be under 1500 characters.'),
});

export const watchlistSchema = z.object({
  movieId: z.coerce.number().int().positive('Invalid movie ID.'),
});
