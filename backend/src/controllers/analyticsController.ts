import { NextFunction, Request, Response } from 'express';
import {
  getAnalyticsOverview,
  getGenreAnalytics,
  getRatingsAnalytics,
  getTrendsAnalytics,
} from '../services/analyticsService';

export async function overview(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = await getAnalyticsOverview();
    res.json(data);
  } catch (err) {
    next(err);
  }
}

export async function ratings(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = await getRatingsAnalytics();
    res.json(data);
  } catch (err) {
    next(err);
  }
}

export async function genres(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = await getGenreAnalytics();
    res.json(data);
  } catch (err) {
    next(err);
  }
}

export async function trends(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = await getTrendsAnalytics();
    res.json(data);
  } catch (err) {
    next(err);
  }
}
