import { redirect } from '@tanstack/react-router';

import api, { ApiError } from './api-client';
import { supabase } from './supabaseClient';
import { getMe } from './profile-api';

// ─── requireOnboarding ───────────────────────────────────────────────────────
// Use ONLY on the /onBoardingForm route.
// Requires a session AND confirms no profile exists yet.
//   No session    → /auth
//   Profile exists → /tutoring  (re-onboarding blocked)
//   Profile 404   → allow (this is the expected state for new users)

export async function requireOnboarding() {
  const { data } = await supabase.auth.getSession();
  if (!data.session) {
    // eslint-disable-next-line @typescript-eslint/only-throw-error
    throw redirect({ to: '/auth', params: {} });
  }

  try {
    await api.get('/me');
    // Profile already exists — this user has completed onboarding
    // eslint-disable-next-line @typescript-eslint/only-throw-error
    throw redirect({ to: '/tutoring' });
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      // No profile yet — allow access to onboarding
      return { session: data.session };
    }
    // Re-throw TanStack Router redirects (they are not ApiError instances)
    throw err;
  }
}

// ─── requireProfile ──────────────────────────────────────────────────────────
// Use on all post-onboarding routes (session-config, tutoring, etc.).
// Requires a session AND a completed profile.
//   401 / network  → /auth
//   404            → /onBoardingForm  (profile missing — onboard first)
//   200            → allow

export async function requireProfile() {
  try {
    await api.get('/me');
  } catch (err) {
    if (err instanceof ApiError) {
      if (err.status === 401 || err.status === 0) {
        // eslint-disable-next-line @typescript-eslint/only-throw-error
        throw redirect({ to: '/auth' });
      }
      if (err.status === 404) {
        // eslint-disable-next-line @typescript-eslint/only-throw-error
        throw redirect({ to: '/onBoardingForm' });
      }
    }
    // Unknown error — bounce to auth
    // eslint-disable-next-line @typescript-eslint/only-throw-error
    throw redirect({ to: '/auth' });
  }
}

// ─── requireAdminProfile ─────────────────────────────────────────────────────
// Use on admin-only routes.
// Requires an authenticated user with role=admin.
//   401 / network  → /auth
//   404            → /onBoardingForm
//   non-admin      → /tutoring

export async function requireAdminProfile() {
  try {
    const me = await getMe();
    if (me.role !== 'admin') {
      // eslint-disable-next-line @typescript-eslint/only-throw-error
      throw redirect({ to: '/tutoring' });
    }
  } catch (err) {
    if (err instanceof ApiError) {
      if (err.status === 401 || err.status === 0) {
        // eslint-disable-next-line @typescript-eslint/only-throw-error
        throw redirect({ to: '/auth' });
      }
      if (err.status === 404) {
        // eslint-disable-next-line @typescript-eslint/only-throw-error
        throw redirect({ to: '/onBoardingForm' });
      }
    }
    throw err;
  }
}
