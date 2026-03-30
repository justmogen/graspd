/**
 * AppError.ts — Typed, structured error class for the Graspd backend.
 *
 * Throw AppError instead of generic Error in routes and services.
 * The errorHandler middleware catches it and returns a consistent JSON shape:
 *
 *   { "error": "Document not found", "code": "NOT_FOUND" }
 *
 * The frontend ApiError class captures `code` so UI components can
 * discriminate specific error scenarios without string-matching messages.
 */

export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMIT'
  | 'PIPELINE_ERROR'
  | 'INTERNAL_ERROR';

export class AppError extends Error {
  readonly status: number;
  readonly code: ErrorCode;
  readonly details?: unknown;

  constructor(status: number, code: ErrorCode, message: string, details?: unknown) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.details = details;
  }

  // ─── Factory helpers

  static badRequest(message: string, code: ErrorCode = 'VALIDATION_ERROR', details?: unknown): AppError {
    return new AppError(400, code, message, details);
  }

  static unauthorized(message = 'Unauthorized'): AppError {
    return new AppError(401, 'UNAUTHORIZED', message);
  }

  static forbidden(message = 'Forbidden'): AppError {
    return new AppError(403, 'FORBIDDEN', message);
  }

  static notFound(message: string): AppError {
    return new AppError(404, 'NOT_FOUND', message);
  }

  static conflict(message: string): AppError {
    return new AppError(409, 'CONFLICT', message);
  }

  static pipeline(message: string): AppError {
    return new AppError(500, 'PIPELINE_ERROR', message);
  }
}
