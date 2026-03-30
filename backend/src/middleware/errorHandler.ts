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
import { AppError } from '../lib/AppError.ts';
import { logger } from '../platform/logging/logger.ts';
import { captureException } from '../platform/observability/sentry.ts';

const DB_CONNECTIVITY_CODES = new Set([
  'ETIMEDOUT',
  'ECONNREFUSED',
  'ENOTFOUND',
  'EHOSTUNREACH',
  'ECONNRESET',
]);

function getErrorCode(err: unknown): string | null {
  if (!err || typeof err !== 'object') return null;
  const code = (err as { code?: unknown }).code;
  return typeof code === 'string' ? code : null;
}

function hasConnectivityCause(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;

  const code = getErrorCode(err);
  if (code && DB_CONNECTIVITY_CODES.has(code)) return true;

  const cause = (err as { cause?: unknown }).cause;
  if (cause instanceof AggregateError) {
    for (const nested of cause.errors) {
      const nestedCode = getErrorCode(nested);
      if (nestedCode && DB_CONNECTIVITY_CODES.has(nestedCode)) return true;
    }
  }

  if (cause && hasConnectivityCause(cause)) return true;
  return false;
}

export function errorHandler(err: Error, req: Request, res: Response, _next: NextFunction) {
  if (res.headersSent) return _next(err);

  const isProd = process.env.NODE_ENV === 'production';
  const method = req.method;
  const path = req.originalUrl;
  const requestId = req.requestId;

  // ── AppError: intentional, structured ─────────────────────────────────────

  if (err instanceof AppError) {
    if (err.status >= 500) {
      logger.error(
        { requestId, method, path, status: err.status, code: err.code, err },
        '[server] AppError',
      );
      captureException(err, { requestId, method, path, status: err.status, code: err.code });
    } else {
      logger.warn(
        { requestId, method, path, status: err.status, code: err.code, message: err.message },
        '[server] AppError',
      );
    }
    res.status(err.status).json({
      error: err.message,
      code: err.code,
      requestId,
      ...(err.details !== undefined ? { details: err.details } : {}),
    });
    return;
  }

  // ── CORS origin rejection ────────────────────────────────────────────────

  if (err.message === 'CORS origin not allowed') {
    logger.warn({ requestId, method, path, message: err.message }, '[server] CORS rejected');
    res.status(403).json({ error: 'Origin not allowed.', code: 'FORBIDDEN', requestId });
    return;
  }

  // ── Multer: wrong file type ────────────────────────────────────────────────

  if (err.message === 'Only PDF files are accepted') {
    logger.warn({ requestId, method, path, message: err.message }, '[server] Multer validation');
    res.status(400).json({ error: err.message, code: 'VALIDATION_ERROR', requestId });
    return;
  }

  // ── Multer: file too large ─────────────────────────────────────────────────

  if ('code' in err && (err as NodeJS.ErrnoException).code === 'LIMIT_FILE_SIZE') {
    logger.warn({ requestId, method, path }, '[server] File too large');
    res
      .status(413)
      .json({
        error: 'File too large. Maximum size is 50 MB.',
        code: 'VALIDATION_ERROR',
        requestId,
      });
    return;
  }

  // ── Database connection errors ─────────────────────────────────────────────

  if (
    err.message.includes('ECONNREFUSED') ||
    err.message.includes('connection timeout') ||
    err.message.includes('ETIMEDOUT') ||
    hasConnectivityCause(err)
  ) {
    logger.error(
      { requestId, method, path, message: err.message, err },
      '[server] Database connectivity error',
    );
    captureException(err, { requestId, method, path, kind: 'db-connectivity' });
    res.status(503).json({
      error: 'Service temporarily unavailable. Please try again.',
      code: 'INTERNAL_ERROR',
      requestId,
    });
    return;
  }

  // ── Fallback: unexpected ───────────────────────────────────────────────────

  logger.error({ requestId, method, path, err }, '[server] Unhandled error');
  captureException(err, { requestId, method, path, kind: 'unhandled' });
  res.status(500).json({
    error: 'Internal server error',
    code: 'INTERNAL_ERROR',
    requestId,
    ...(!isProd && { message: err.message }),
  });
}
