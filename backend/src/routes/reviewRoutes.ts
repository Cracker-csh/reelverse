import { Router } from 'express';
import { createReview, getMovieReviews } from '../controllers/reviewController';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.post('/', requireAuth, createReview);
router.get('/:movieId', getMovieReviews);

export default router;
