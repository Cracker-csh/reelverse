import path from 'node:path';
import { NextFunction, Request, Response, Router } from 'express';
import { prisma } from '../utils/prisma';
import { findLocalPosterFilename, POSTERS_DIR } from '../services/posterService';
import { AppError } from '../utils/errors';

const router = Router();

router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError('Invalid movie poster ID.', 400, 'INVALID_ID');
    }

    const movie = await prisma.movie.findUnique({
      where: { id },
      select: { id: true, title: true, posterUrl: true },
    });

    if (!movie) {
      throw new AppError('Poster not found.', 404, 'NOT_FOUND');
    }

    if (movie.posterUrl && movie.posterUrl.startsWith('http')) {
      res.redirect(302, movie.posterUrl);
      return;
    }

    const filename = await findLocalPosterFilename(movie.id, movie.title);
    if (!filename) {
      throw new AppError('Poster asset not found.', 404, 'POSTER_NOT_FOUND');
    }

    res.setHeader('Cache-Control', 'public, max-age=604800');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.sendFile(path.join(POSTERS_DIR, filename));
  } catch (err) {
    next(err);
  }
});

export default router;
