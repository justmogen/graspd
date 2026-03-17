import { useCallback, useEffect, useRef, useState } from 'react';

import { useNavigate } from '@tanstack/react-router';

import { AnimatePresence, motion } from 'framer-motion';

import api, { ApiError } from '@/lib/api-client';
import { supabase } from '@/lib/supabaseClient';

import { LoginCard } from './components/login-card';
import { VerifyCard } from './components/verify-card';

type AuthStep = 'login' | 'verify';

const enter = {
  initial: { opacity: 0, y: 28, scale: 0.97 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: -20, scale: 0.97 },
};

const transition = { duration: 0.32, ease: [0.22, 1, 0.36, 1] as const };

export default function AuthPage() {
  const [step, setStep] = useState<AuthStep>('login');
  const [email, setEmail] = useState('');

  const navigate = useNavigate();
  // Guard: prevent double-navigation if the auth-state listener and the OTP
  // callback both fire in quick succession.
  const navigatedRef = useRef(false);

  const handleContinue = (userEmail: string) => {
    setEmail(userEmail);
    setStep('verify');
  };

  /**
   * Called after any successful sign-in (OTP or Google OAuth).
   * Checks whether a student profile exists and routes accordingly:
   *   - Profile found  → /session-config  (returning user)
   *   - Profile 404    → /onBoardingForm   (new user, needs onboarding)
   */
  const handleVerified = useCallback(async () => {
    if (navigatedRef.current) return;
    navigatedRef.current = true;

    try {
      await api.get('/me');
      void navigate({ to: '/dashboard' });
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        void navigate({ to: '/onBoardingForm', params: {} });
      } else {
        // Unknown error — reset flag so user can retry
        navigatedRef.current = false;
        console.error('[auth] profile check failed:', err);
      }
    }
  }, [navigate]);

  /**
   * Subscribe to Supabase auth state changes.
   * Handles the Google OAuth redirect case: user lands back on /auth
   * with a fresh session (SIGNED_IN fires on mount).
   * The OTP path fires the same event; the navigatedRef guard prevents
   * double-navigation when both this listener and onVerified fire.
   */
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN') {
        void handleVerified();
      }
    });
    return () => subscription.unsubscribe();
  }, [handleVerified]);

  return (
    <AnimatePresence mode="wait" initial={false}>
      {step === 'login' ? (
        <motion.div key="login" {...enter} transition={transition}>
          <LoginCard onContinue={handleContinue} />
        </motion.div>
      ) : (
        <motion.div key="verify" {...enter} transition={transition}>
          <VerifyCard
            email={email}
            onBack={() => setStep('login')}
            onVerified={() => {
              void handleVerified();
            }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
