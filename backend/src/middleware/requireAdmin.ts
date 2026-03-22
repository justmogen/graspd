import type { Request, Response, NextFunction } from 'express';
import { AppError } from '../lib/AppError.ts';

export function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  if (!req.auth) {
    return next(AppError.unauthorized('No auth context on request.'));
  }

  if (req.auth.role !== 'admin') {
    return next(AppError.forbidden('Admin role required.'));
  }

  return next();
}
