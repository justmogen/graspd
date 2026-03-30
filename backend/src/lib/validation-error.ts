import type { ZodError } from 'zod';
import { AppError } from './AppError.ts';

export function toValidationAppError(error: ZodError, message = 'Validation failed'): AppError {
  return AppError.badRequest(message, 'VALIDATION_ERROR', {
    fieldErrors: error.flatten().fieldErrors,
  });
}
