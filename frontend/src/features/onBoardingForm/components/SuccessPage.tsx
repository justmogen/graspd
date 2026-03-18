//when onboarding complete, show success message and animated loading dots while workspace is being initialised

import { useEffect } from 'react';

import { CheckCircle2, Sparkles } from 'lucide-react';
import { useNavigate } from '@tanstack/react-router';
import { motion } from 'framer-motion';

import { useOnboardingStore } from '../store/useOnboardingStore';

export function SuccessPage() {
  const firstName = useOnboardingStore((s) => s.identity.firstName);
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => {
      void navigate({ to: '/workspace' });
    }, 2800);
    return () => clearTimeout(timer);
  }, [navigate]);

  const dotDelayClasses = [
    '[animation-delay:0s]',
    '[animation-delay:0.2s]',
    '[animation-delay:0.4s]',
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-col items-center justify-center gap-8 py-12 text-center"
    >
      {/* Animated check icon */}
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.15 }}
        className="relative flex h-24 w-24 items-center justify-center rounded-full border-2 border-primary/30 bg-primary/10"
      >
        <CheckCircle2 size={48} className="text-primary" />
        {/* Sparkle accent */}
        <motion.div
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5, duration: 0.3 }}
          className="absolute -right-1 -top-1"
        >
          <Sparkles size={18} className="text-accent-coral" />
        </motion.div>
      </motion.div>

      {/* Copy */}
      <div className="space-y-2">
        <h2 className="gradient-text text-3xl font-black tracking-tight">
          You&apos;re all set{firstName ? `, ${firstName}` : ''}!
        </h2>
        <p className="text-base leading-relaxed text-muted">
          Taking you to your workspace now&hellip;
        </p>
      </div>

      {/* Loading dots */}
      <div className="flex gap-1.5">
        {dotDelayClasses.map((delayClass) => (
          <div
            key={delayClass}
            className={`h-2 w-2 rounded-full bg-primary animate-[typing-dot_1.2s_ease-in-out_infinite] ${delayClass}`}
          />
        ))}
      </div>
    </motion.div>
  );
}
