import type { Response } from 'express';
import type { ZodError } from 'zod';

export function sendValidationError(
  res: Response,
  error: ZodError,
  message = 'Validation failed',
) {
  res.status(400).json({
    error: message,
    code: 'VALIDATION_ERROR',
    fieldErrors: error.flatten().fieldErrors,
  });
}
