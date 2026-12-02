import { Router } from 'express';
import {
  createOrUpdateRating,
  getMovieRatings,
  updateRatingById,
} from '../controllers/ratingController';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.post('/', requireAuth, createOrUpdateRating);
router.put('/:id', requireAuth, updateRatingById);
router.get('/movie/:movieId', getMovieRatings);

export default router;
