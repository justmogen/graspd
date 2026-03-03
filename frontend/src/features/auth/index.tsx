import { useState } from 'react';

import { AnimatePresence, motion } from 'framer-motion';

import { LoginCard } from './components/login-card';
import { VerifyCard } from './components/verify-card';

/* ─── Types ─────────────────────────────────────────────────────── */

type AuthStep = 'login' | 'verify';

/* ─── Animation variants ────────────────────────────────────────── */

const enter = {
  initial: { opacity: 0, y: 28, scale: 0.97 },
  animate: { opacity: 1, y: 0,  scale: 1    },
  exit:    { opacity: 0, y: -20, scale: 0.97 },
};

const transition = { duration: 0.32, ease: [0.22, 1, 0.36, 1] as const };

/* ─── Component ─────────────────────────────────────────────────── */

export default function AuthPage() {
  const [step, setStep]   = useState<AuthStep>('login');
  const [email, setEmail] = useState('');

  const handleContinue = (userEmail: string) => {
    setEmail(userEmail);
    setStep('verify');
  };

  const handleVerified = () => {
    // TODO: navigate to /dashboard after verified
    console.log('[auth] verified ✓', email);
  };

  return (
    <AnimatePresence mode="wait" initial={false}>
      {step === 'login' ? (
        <motion.div
          key="login"
          {...enter}
          transition={transition}
        >
          <LoginCard onContinue={handleContinue} />
        </motion.div>
      ) : (
        <motion.div
          key="verify"
          {...enter}
          transition={transition}
        >
          <VerifyCard
            email={email}
            onBack={() => setStep('login')}
            onVerified={handleVerified}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}