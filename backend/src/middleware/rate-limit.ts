import rateLimit, { type Options } from 'express-rate-limit';
import type { Request, Response, NextFunction } from 'express';
import { AppError } from '../lib/AppError.ts';
import { env } from '../env.ts';
import db from '../db/client.ts';
import { rateLimits } from '../db/schema.ts';
import { eq, sql } from 'drizzle-orm';
import { logger } from '../platform/logging/logger.ts';

const RATE_LIMIT_WINDOW_MS = env.RATE_LIMIT_WINDOW_MS;
const RATE_LIMIT_MAX = env.RATE_LIMIT_MAX;

/** Custom Postgres Drizzle Store for express-rate-limit */
class PostgresStore {
  options!: Options;
  
  init(options: Options) {
    this.options = options;
  }

  async increment(key: string) {
    const now = new Date();
    const resetTime = new Date(now.getTime() + this.options.windowMs);

    try {
      const [record] = await db
        .insert(rateLimits)
        .values({
          key,
          hits: 1,
          resetTstamp: resetTime,
        })
        .onConflictDoUpdate({
          target: rateLimits.key,
          set: {
            // If the window has lapsed, reset to 1. Otherwise, increment.
            hits: sql`CASE WHEN ${rateLimits.resetTstamp} <= ${now.toISOString()} THEN 1 ELSE ${rateLimits.hits} + 1 END`,
            resetTstamp: sql`CASE WHEN ${rateLimits.resetTstamp} <= ${now.toISOString()} THEN ${resetTime.toISOString()} ELSE ${rateLimits.resetTstamp} END`,
          },
        })
        .returning();

      if (!record) throw new Error('Failed to upsert rate limit');

      const totalHits = record.hits;
      return {
        totalHits,
        resetTime: record.resetTstamp,
      };
    } catch (err) {
      logger.error({ key, err }, '[rate-limit] PostgresStore increment failed (failing open)');
      // Fail open: allow the request if the DB goes down temporarily
      return { totalHits: 1, resetTime };
    }
  }

  async decrement(key: string): Promise<void> {
    try {
      await db
        .update(rateLimits)
        .set({ hits: sql`GREATEST(${rateLimits.hits} - 1, 0)` })
        .where(eq(rateLimits.key, key));
    } catch (err) {
      logger.error({ key, err }, '[rate-limit] PostgresStore decrement failed');
    }
  }

  async resetKey(key: string): Promise<void> {
    try {
      await db.delete(rateLimits).where(eq(rateLimits.key, key));
    } catch (err) {
      logger.error({ key, err }, '[rate-limit] PostgresStore resetKey failed');
    }
  }
}

export const apiRateLimit = rateLimit({
  windowMs: Number.isFinite(RATE_LIMIT_WINDOW_MS) ? RATE_LIMIT_WINDOW_MS : 60_000,
  max: Number.isFinite(RATE_LIMIT_MAX) ? RATE_LIMIT_MAX : 120,
  standardHeaders: true,
  legacyHeaders: false,
  store: new PostgresStore(),
  skip: (req: Request) => req.path === '/api/health',
  handler: (_req: Request, _res: Response, next: NextFunction) => {
    next(new AppError(429, 'RATE_LIMIT', 'Too many requests. Please try again shortly.'));
  },
});
