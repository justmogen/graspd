/**
 * requireAuth.ts — JWT verification via Supabase JWKS (asymmetric, rotation-safe).
 *
 * Supabase's new signing-key system publishes public keys at a JWKS endpoint.
 * jose's createRemoteJWKSet fetches + caches them automatically, selects the
 * correct key by `kid`, and re-fetches when it sees an unknown kid (zero-downtime
 * key rotation — no env changes needed when Supabase rotates keys).
 *
 * Required env var:
 *   SUPABASE_URL  — e.g. https://abcdefgh.supabase.co
 *
 * JWKS endpoint used:
 *   ${SUPABASE_URL}/auth/v1/.well-known/jwks.json
 */

import type { Request, Response, NextFunction } from 'express';
import { jwtVerify, createRemoteJWKSet, errors as joseErrors } from 'jose';
import { AppError } from '../lib/AppError.ts';

type UserRole = 'admin' | 'student';

function deriveUserRole(payload: Record<string, unknown>): UserRole {
  const directRole = payload['role'];
  if (directRole === 'admin') return 'admin';

  const appMetadata = payload['app_metadata'];
  if (appMetadata && typeof appMetadata === 'object') {
    const role = (appMetadata as Record<string, unknown>)['role'];
    if (role === 'admin') return 'admin';

    const roles = (appMetadata as Record<string, unknown>)['roles'];
    if (Array.isArray(roles) && roles.includes('admin')) return 'admin';
  }

  return 'student';
}


if (!process.env.SUPABASE_URL) {
  throw new Error('[requireAuth] SUPABASE_URL is not set.');
}

// createRemoteJWKSet returns a reusable key fetcher.
// It caches the JWKS in-process and only re-fetches when a new kid appears
// (key rotation) or the cache TTL lapses — no network call on every request.
const JWKS = createRemoteJWKSet(
  new URL(`${process.env.SUPABASE_URL}/auth/v1/.well-known/jwks.json`),
);

// ─── Auth accessor ────────────────────────────────────────────────────────────

/**
 * Use this in every controller instead of req.auth!
 * Throws 401 if somehow called on a route that skipped requireAuth.
 */
export function getAuth(req: Request): { userId: string; email: string } {
  const auth = req.auth;
  if (!auth) throw AppError.unauthorized('No auth context on request.');
  return { userId: auth.userId, email: auth.email };
}

// ─── Middleware ───────────────────────────────────────────────────────────────

export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith('Bearer ')) {
    return next(AppError.unauthorized('Missing or malformed Authorization header.'));
  }

  const token = authHeader.slice(7);

  try {
    const { payload } = await jwtVerify(token, JWKS);

    const userId = payload.sub;
    const email = payload['email'] as string | undefined;

    if (!userId || !email) {
      return next(AppError.unauthorized('JWT is missing required claims.'));
    }

    req.auth = {
      userId,
      email,
      role: deriveUserRole(payload as Record<string, unknown>),
    };
    return next();
  } catch (err) {
    if (err instanceof joseErrors.JWTExpired) {
      return next(AppError.unauthorized('Session expired. Please sign in again.'));
    }
    if (
      err instanceof joseErrors.JWSSignatureVerificationFailed ||
      err instanceof joseErrors.JWTInvalid ||
      err instanceof joseErrors.JWSInvalid
    ) {
      return next(AppError.unauthorized('Invalid token.'));
    }
    return next(AppError.unauthorized('Token verification failed.'));
  }
}
