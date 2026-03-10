import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api-client';
import { supabase } from '@/lib/supabaseClient';
import { getMe } from '@/lib/profile-api';
import type { StudentProfile, ProfileUpdatePayload } from '../types';

const PROFILE_KEY = ['profile', 'me'] as const;

/** Fetch the authenticated user's profile. Pass `enabled: false` to suspend on auth-less routes. */
export function useProfile(opts?: { enabled?: boolean }) {
  return useQuery<StudentProfile>({
    queryKey: PROFILE_KEY,
    queryFn: getMe,
    staleTime: 5 * 60 * 1000, // profile rarely changes
    enabled: opts?.enabled ?? true,
  });
}

/** Partial-update the profile. Optimistically patches the cache. */
export function useUpdateProfile() {
  const qc = useQueryClient();

  return useMutation<StudentProfile, Error, ProfileUpdatePayload>({
    mutationFn: async (payload) => {
      const { data } = await api.patch<StudentProfile>('/me', payload);
      return data;
    },
    onMutate: async (payload) => {
      await qc.cancelQueries({ queryKey: PROFILE_KEY });
      const prev = qc.getQueryData<StudentProfile>(PROFILE_KEY);
      if (prev) qc.setQueryData<StudentProfile>(PROFILE_KEY, { ...prev, ...payload });
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if ((ctx as { prev?: StudentProfile })?.prev) {
        qc.setQueryData(PROFILE_KEY, (ctx as { prev: StudentProfile }).prev);
      }
    },
    onSettled: () => qc.invalidateQueries({ queryKey: PROFILE_KEY }),
  });
}

/** Permanently deletes the authenticated user's account, then signs out. */
export function useDeleteAccount() {
  const qc = useQueryClient();

  return useMutation<void, Error, void>({
    mutationFn: async () => {
      await api.delete('/me');
    },
    onSuccess: async () => {
      await supabase.auth.signOut();
      qc.clear();
      window.location.replace('/');
    },
  });
}
