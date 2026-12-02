import { Router } from 'express';
import {
  addToWatchlist,
  getWatchlist,
  removeFromWatchlist,
} from '../controllers/watchlistController';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.get('/', requireAuth, getWatchlist);
router.post('/', requireAuth, addToWatchlist);
router.delete('/:movieId', requireAuth, removeFromWatchlist);

export default router;
