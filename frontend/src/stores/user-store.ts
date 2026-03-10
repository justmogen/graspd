/**
 * Shared user state — synced once from the /api/me profile response.
 *
 * Any feature store or component can read from here instead of calling
 * useProfile() or threading props from a parent. This is intentionally
 * read-only outside the sync action.
 *
 * Sync point: __root.tsx calls sync(profile) whenever useProfile() resolves.
 */

import { create } from 'zustand';

import type { StudentProfile } from '@/features/profile/types';

interface UserState {
  /** Student's display name (firstName). */
  firstName: string | null;
  lastName: string | null;
  /** CBC grade level (7, 8, 9 …). Falls back to 7 when null. */
  grade: number | null;
  /** The student's preferred default session mode from their profile. */
  defaultMode: 'deep_dive' | 'quickfire' | null;
  curriculumType: StudentProfile['curriculumType'];

  /** Populate state from a fresh profile response. No-op if profile is nullish. */
  sync: (profile: StudentProfile | null | undefined) => void;
}

export const useUserStore = create<UserState>()((set) => ({
  firstName: null,
  lastName: null,
  grade: null,
  defaultMode: null,
  curriculumType: null,

  sync: (profile) => {
    if (!profile) return;
    set({
      firstName: profile.firstName ?? null,
      lastName: profile.lastName ?? null,
      grade: profile.grade ?? null,
      defaultMode: profile.defaultMode ?? null,
      curriculumType: profile.curriculumType ?? null,
    });
  },
}));
