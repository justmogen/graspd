import { createFileRoute, redirect } from '@tanstack/react-router';

import AuthPage from '@/features/auth';
import MeshGradientBackground from '@/shared/mesh-gradient-background';
import { supabase } from '@/lib/supabaseClient';

export const Route = createFileRoute('/auth/')({
  beforeLoad: async () => {
    // Already logged in — bounce to "/" which checks profile and redirects
    const { data } = await supabase.auth.getSession();
    if (data.session) {
      // eslint-disable-next-line @typescript-eslint/only-throw-error
      throw redirect({ to: '/' });
    }
  },
  component: AuthLayout,
});
function AuthLayout() {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden">
      <MeshGradientBackground />
      <AuthPage />
    </div>
  );
}
