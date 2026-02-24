/**
 * errorHandler.ts — Global Express error handler.
 *
 * Catches unhandled errors and returns consistent JSON responses.
 */

import type { Request, Response, NextFunction } from 'express';

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  console.error('[server] Unhandled error:', err);

  // Multer: wrong file type
  if (err.message === 'Only PDF files are accepted') {
    res.status(400).json({ error: err.message });
    return;
  }

  // Multer: file too large
  if ('code' in err && (err as NodeJS.ErrnoException).code === 'LIMIT_FILE_SIZE') {
    res.status(413).json({ error: 'File too large. Maximum size is 50 MB.' });
    return;
  }

  res.status(500).json({
    error: 'Internal server error',
    ...(process.env.NODE_ENV !== 'production' && { message: err.message }),
  });
}
