/**
 * Global Supabase auth state.
 *
 * Hydrated once in __root.tsx via the INITIAL_SESSION event from
 * supabase.auth.onAuthStateChange — no separate getSession() call needed.
 * All subsequent events (SIGNED_IN, SIGNED_OUT, TOKEN_REFRESHED) keep
 * this store in sync automatically.
 */

import { create } from 'zustand';
import type { Session, User } from '@supabase/supabase-js';

import { supabase } from '@/lib/supabaseClient';

interface AuthState {
  user: User | null;
  session: Session | null;
  /** true once the INITIAL_SESSION event has fired — prevents flicker on protected routes */
  initialized: boolean;

  setSession: (session: Session | null) => void;
  setInitialized: () => void;
  signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  session: null,
  initialized: false,

  setSession: (session) => set({ session, user: session?.user ?? null }),

  setInitialized: () => set({ initialized: true }),

  signOut: async () => {
    await supabase.auth.signOut();
    // SIGNED_OUT event from onAuthStateChange in __root.tsx clears the store
    // and redirects
  },
}));
