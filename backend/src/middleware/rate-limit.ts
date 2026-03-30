import rateLimit from 'express-rate-limit';
import type { Request, Response } from 'express';
import { AppError } from '../lib/AppError.ts';

const RATE_LIMIT_WINDOW_MS = Number(process.env.RATE_LIMIT_WINDOW_MS ?? 60_000);
const RATE_LIMIT_MAX = Number(process.env.RATE_LIMIT_MAX ?? 120);

export const apiRateLimit = rateLimit({
  windowMs: Number.isFinite(RATE_LIMIT_WINDOW_MS) ? RATE_LIMIT_WINDOW_MS : 60_000,
  max: Number.isFinite(RATE_LIMIT_MAX) ? RATE_LIMIT_MAX : 120,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req: Request) => req.path === '/api/health',
  handler: (_req: Request, _res: Response, next) => {
    next(new AppError(429, 'RATE_LIMIT', 'Too many requests. Please try again shortly.'));
  },
});
