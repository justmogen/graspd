/**
 * HTTP wrappers for /api/me (student profile).
 *
 * Called by:
 *   - features/profile/hooks/useProfile.ts   (GET — read)
 *   - features/auth/index.tsx                (GET — onboarded probe)
 *   - routes/__root.tsx                      (GET — user-store sync)
 *
 * PATCH /api/me (updateMe) lives in features/profile/hooks/useProfile.ts —
 * it has exactly one consumer and is not shared across features.
 */

import api from './api-client';
import type { StudentProfile } from '@/features/profile/types';

/** GET /api/me — fetch the authenticated student's profile. */
export async function getMe(): Promise<StudentProfile> {
  const { data } = await api.get<StudentProfile>('/me');
  return data;
}
