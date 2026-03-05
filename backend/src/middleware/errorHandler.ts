/**
 * errorHandler.ts — Global Express error handler.
 *
 * Handles two categories:
 *   1. AppError — intentionally thrown structured errors (known status + code)
 *   2. Unexpected errors — logged and returned as 500
 *
 * All responses share a consistent shape:
 *   { "error": "Human message", "code": "ERROR_CODE" }
 */

import type { Request, Response, NextFunction } from 'express';
import { AppError } from '../lib/AppError.js';

export function errorHandler(err: Error, req: Request, res: Response, _next: NextFunction) {
  if (res.headersSent) return _next(err);

  const isProd = process.env.NODE_ENV === 'production';
  const method = req.method;
  const path = req.originalUrl;

  // ── AppError: intentional, structured ─────────────────────────────────────

  if (err instanceof AppError) {
    if (err.status >= 500) {
      console.error(`[server] ${err.status} ${method} ${path} [${err.code}]:`, err.message);
    } else {
      console.warn(`[server] ${err.status} ${method} ${path} [${err.code}]:`, err.message);
    }
    res.status(err.status).json({ error: err.message, code: err.code });
    return;
  }

  // ── Multer: wrong file type ────────────────────────────────────────────────

  if (err.message === 'Only PDF files are accepted') {
    console.warn(`[server] 400 ${method} ${path} — ${err.message}`);
    res.status(400).json({ error: err.message, code: 'VALIDATION_ERROR' });
    return;
  }

  // ── Multer: file too large ─────────────────────────────────────────────────

  if ('code' in err && (err as NodeJS.ErrnoException).code === 'LIMIT_FILE_SIZE') {
    console.warn(`[server] 413 ${method} ${path} — File too large`);
    res
      .status(413)
      .json({ error: 'File too large. Maximum size is 50 MB.', code: 'VALIDATION_ERROR' });
    return;
  }

  // ── Database connection errors ─────────────────────────────────────────────

  if (err.message.includes('ECONNREFUSED') || err.message.includes('connection timeout')) {
    console.error(`[server] 503 ${method} ${path} — DB connection error:`, err.message);
    res
      .status(503)
      .json({
        error: 'Service temporarily unavailable. Please try again.',
        code: 'INTERNAL_ERROR',
      });
    return;
  }

  // ── Fallback: unexpected ───────────────────────────────────────────────────

  console.error(`[server] 500 ${method} ${path}:`, err);
  res.status(500).json({
    error: 'Internal server error',
    code: 'INTERNAL_ERROR',
    ...(!isProd && { message: err.message }),
  });
}
