import { useEffect } from 'react';

import { createRootRoute, Outlet, useNavigate } from '@tanstack/react-router';
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools';

import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { useProfile } from '@/features/profile';
import { supabase } from '@/lib/supabaseClient';
import { useUserStore } from '@/stores/user-store';

export const Route = createRootRoute({
  component: Root,
});

function Root() {
  const { setSession, setInitialized } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    // onAuthStateChange fires INITIAL_SESSION immediately on subscribe with
    // the current session (or null). This is the single source of truth —
    // no separate getSession() call needed.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session);

      if (event === 'INITIAL_SESSION') {
        // Mark store as hydrated so route guards know auth state is ready
        setInitialized();
      }

      if (event === 'SIGNED_OUT') {
        // Session expired or user signed out from any tab
        void navigate({ to: '/auth' });
      }
    });

    return () => subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync profile into the shared user store once, app-wide.
  // Only enabled when the user is authenticated (avoids 401 on auth page).
  const isAuthenticated = useAuthStore((s) => s.initialized && !!s.user);
  const { data: profile } = useProfile({ enabled: isAuthenticated });
  const syncUser = useUserStore((s) => s.sync);
  useEffect(() => {
    syncUser(profile);
  }, [profile, syncUser]);

  return (
    <>
      <Outlet />
      {import.meta.env.DEV && <TanStackRouterDevtools position="bottom-right" />}
    </>
  );
}
