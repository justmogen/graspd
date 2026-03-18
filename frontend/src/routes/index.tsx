import { createFileRoute, redirect } from '@tanstack/react-router';

import api, { ApiError } from '@/lib/api-client';
import { supabase } from '@/lib/supabaseClient';

/**
 * Acts as a smart redirect based on auth + profile state:
 *   1. No Supabase session         → /auth
 *   2. Session but no profile (404) → /onBoardingForm
 *   3. Session + profile (200)      → /dashboard
 */
export const Route = createFileRoute('/')({
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();

    if (!data.session) {
      // eslint-disable-next-line @typescript-eslint/only-throw-error
      throw redirect({ to: '/auth' });
    }

    try {
      await api.get('/me');
      // eslint-disable-next-line @typescript-eslint/only-throw-error
      throw redirect({ to: '/dashboard' });
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        // eslint-disable-next-line @typescript-eslint/only-throw-error
        throw redirect({ to: '/onBoardingForm', params: {} });
      }
      throw err;
    }
  },
});
