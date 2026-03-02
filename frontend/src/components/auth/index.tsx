import { useState } from 'react';

import AuthLayout from './auth-layout';
import RegisterForm from './register-form';

import type { RegisterPayload } from './register-form';

/* ────────────────────────────────────────────────────────────────────────── */
/*  Branding header shared across auth views                                 */
/* ────────────────────────────────────────────────────────────────────────── */

function AuthHeader() {
  return (
    <div className="mb-8 flex flex-col items-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-linear-to-br from-primary to-primary-hover text-white shadow-glow">
        <span className="material-symbols-outlined text-[28px]">auto_awesome</span>
      </div>
      <h1 className="text-2xl font-bold tracking-tight text-text-slate-dark">
        Create your account
      </h1>
      <p className="mt-1 text-sm text-text-slate-muted">
        Start your AI-powered learning journey
      </p>
    </div>
  );
}

/* ────────────────────────────────────────────────────────────────────────── */
/*  AuthPage                                                                 */
/* ────────────────────────────────────────────────────────────────────────── */

export default function AuthPage() {
  const [loading, setLoading] = useState(false);

  const handleRegister = async (data: RegisterPayload) => {
    setLoading(true);
    try {
      // TODO: wire to Supabase / backend auth endpoint
      console.warn('[auth] register', data);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignUp = () => {
    // TODO: redirect to OAuth provider
    console.warn('[auth] google sign-up');
  };

  return (
    <AuthLayout>
      <AuthHeader />

      {/* Card */}
      <div className="overflow-hidden rounded-3xl border border-white/50 bg-surface-white p-2 shadow-card backdrop-blur-sm">
        <div className="px-6 pb-6 pt-4">
          <RegisterForm
            onSubmit={handleRegister}
            onGoogleSignUp={handleGoogleSignUp}
            loading={loading}
          />
        </div>
      </div>

      {/* Footer link */}
      <p className="mt-8 text-center text-sm text-text-slate-muted">
        Already have an account?{' '}
        <a
          href="/login"
          className="font-semibold text-primary transition-colors hover:text-primary-hover"
        >
          Log in
        </a>
      </p>
    </AuthLayout>
  );
}
