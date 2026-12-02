import { Router } from 'express';
import {
  getMovieById,
  listGenres,
  listMovies,
  searchMovies,
} from '../controllers/movieController';
import { optionalAuth } from '../middleware/auth';

const router = Router();

router.get('/', optionalAuth, listMovies);
router.get('/search', optionalAuth, searchMovies);
router.get('/genres', listGenres);
router.get('/:id', optionalAuth, getMovieById);

export default router;
