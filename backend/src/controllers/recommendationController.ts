import { NextFunction, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import { getRecommendationsForUser } from '../services/recommendationService';

export async function getRecommendations(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user?.userId ?? null;
    const data = await getRecommendationsForUser(userId);
    res.json(data);
  } catch (err) {
    next(err);
  }
}
