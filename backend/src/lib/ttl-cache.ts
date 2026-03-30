import { eq, like } from 'drizzle-orm';
import db from '../db/client.ts';
import { keyValueCache } from '../db/schema.ts';
import { logger } from '../platform/logging/logger.ts';

class TtlCache {
  async get<T>(key: string): Promise<T | null> {
    try {
      const [entry] = await db
        .select({ value: keyValueCache.value, expiresAt: keyValueCache.expiresAt })
        .from(keyValueCache)
        .where(eq(keyValueCache.key, key))
        .limit(1);

      if (!entry) return null;

      if (entry.expiresAt && entry.expiresAt.getTime() <= Date.now()) {
        await this.delete(key);
        return null;
      }

      return entry.value as T;
    } catch (err) {
      logger.error({ key, err }, '[ttl-cache] get error - falling back to null');
      return null;
    }
  }

  async set<T>(key: string, value: T, ttlMs: number): Promise<void> {
    const expiresAt = new Date(Date.now() + ttlMs);
    try {
      await db
        .insert(keyValueCache)
        .values({
          key,
          value,
          expiresAt,
        })
        .onConflictDoUpdate({
          target: keyValueCache.key,
          set: { value, expiresAt },
        });
    } catch (err) {
      logger.error({ key, err }, '[ttl-cache] set error');
    }
  }

  async delete(key: string): Promise<void> {
    try {
      await db.delete(keyValueCache).where(eq(keyValueCache.key, key));
    } catch (err) {
      logger.error({ key, err }, '[ttl-cache] delete error');
    }
  }

  async deleteByPrefix(prefix: string): Promise<void> {
    // Escape % and _ for LIKE if needed, though simple strings shouldn't have them usually.
    // For prefix we just append %
    const likePattern = `${prefix}%`;
    try {
      await db.delete(keyValueCache).where(like(keyValueCache.key, likePattern));
    } catch (err) {
      logger.error({ prefix, err }, '[ttl-cache] deleteByPrefix error');
    }
  }

  async getOrSet<T>(key: string, ttlMs: number, producer: () => Promise<T>): Promise<T> {
    const cached = await this.get<T>(key);
    if (cached !== null) return cached;

    const fresh = await producer();
    await this.set(key, fresh, ttlMs);
    return fresh;
  }
}

export const ttlCache = new TtlCache();
