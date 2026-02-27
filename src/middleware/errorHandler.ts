/**
 * errorHandler.ts — Global Express error handler.
 *
 * Catches unhandled errors and returns consistent JSON responses.
 * Classifies errors by type for appropriate status codes and logging.
 */

import type { Request, Response, NextFunction } from 'express';

export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction,
) {
  // Already sent headers — delegate to Express default handler
  if (res.headersSent) {
    return _next(err);
  }

  const isProd = process.env.NODE_ENV === 'production';
  const method = req.method;
  const path = req.originalUrl;

  // ── Multer: wrong file type
  if (err.message === 'Only PDF files are accepted') {
    console.warn(`[server] 400 ${method} ${path} — ${err.message}`);
    res.status(400).json({ error: err.message });
    return;
  }

  // ── Multer: file too large
  if ('code' in err && (err as NodeJS.ErrnoException).code === 'LIMIT_FILE_SIZE') {
    console.warn(`[server] 413 ${method} ${path} — File too large`);
    res.status(413).json({ error: 'File too large. Maximum size is 50 MB.' });
    return;
  }

  // ── Database connection errors
  if (err.message.includes('ECONNREFUSED') || err.message.includes('connection timeout')) {
    console.error(`[server] 503 ${method} ${path} — DB connection error:`, err.message);
    res.status(503).json({ error: 'Service temporarily unavailable. Please try again.' });
    return;
  }

  // ── Fallback: unexpected server error
  console.error(`[server] 500 ${method} ${path}:`, err);

  res.status(500).json({
    error: 'Internal server error',
    ...(!isProd && { message: err.message }),
  });
}
