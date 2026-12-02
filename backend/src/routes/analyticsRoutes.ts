import { Router } from 'express';
import { genres, overview, ratings, trends } from '../controllers/analyticsController';

const router = Router();

router.get('/overview', overview);
router.get('/ratings', ratings);
router.get('/genres', genres);
router.get('/trends', trends);

export default router;
