import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AppError } from '../utils/errors';

export interface AuthPayload {
  userId: number;
  email: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthPayload;
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return null;
  }
  const token = header.slice(7).trim();
  return token.length > 0 ? token : null;
}

export function requireAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): void {
  const token = extractBearerToken(req);
  if (!token) {
    return next(new AppError('Authentication required.', 401, 'UNAUTHORIZED'));
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret) as AuthPayload;
    if (!decoded || typeof decoded.userId !== 'number') {
      return next(new AppError('Invalid authentication token.', 401, 'INVALID_TOKEN'));
    }
    req.user = { userId: decoded.userId, email: decoded.email };
    next();
  } catch {
    next(new AppError('Session expired or invalid token.', 401, 'INVALID_TOKEN'));
  }
}

export function optionalAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): void {
  const token = extractBearerToken(req);
  if (!token) {
    return next();
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret) as AuthPayload;
    if (decoded && typeof decoded.userId === 'number') {
      req.user = { userId: decoded.userId, email: decoded.email };
    }
  } catch {
    // Ignore invalid optional token and proceed as anonymous visitor
  }
  next();
}
