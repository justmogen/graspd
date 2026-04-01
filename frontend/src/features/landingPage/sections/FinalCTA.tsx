import { motion, useInView } from 'framer-motion';
import { useRef } from 'react';

import { ease } from '../shared/animations';

export default function FinalCTA() {
  const ref = useRef<HTMLElement>(null);
  const isVisible = useInView(ref, { once: true, amount: 0.25 });

  return (
    <section
      id="final-cta"
      ref={ref}
      className="section-overlap py-16 md:py-24 lg:py-32 bg-background relative overflow-hidden px-2 sm:px-4 md:px-8"
      aria-labelledby="final-cta-heading"
    >
      <motion.div
        initial={{ opacity: 0, y: 40, filter: 'blur(10px)' }}
        animate={isVisible ? { opacity: 1, y: 0, filter: 'blur(0px)' } : {}}
        transition={{ duration: 0.8, ease }}
        className="container-wide px-2 sm:px-4 md:px-6 mx-auto"
      >
        <div className="relative rounded-[2rem] overflow-hidden px-4 md:px-8 py-16 md:py-24 lg:py-32 text-center bg-foreground">
          <div
            className="absolute inset-0 opacity-[0.04]"
            style={{
              backgroundImage:
                'linear-gradient(rgba(255,255,255,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.4) 1px, transparent 1px)',
              backgroundSize: '48px 48px',
            }}
            aria-hidden="true"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 60% 50% at 50% 130%, hsl(var(--primary) / 0.3) 0%, transparent 60%)',
            }}
            aria-hidden="true"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(to bottom, transparent 60%, hsl(var(--primary) / 0.05) 100%)',
            }}
            aria-hidden="true"
          />
          <div className="relative z-10 max-w-2xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={isVisible ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.5, delay: 0.15 }}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-bold tracking-wide bg-white/8 text-white/70 border border-white/10 mb-6 md:mb-10"
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-50" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-primary" />
              </span>
              Free to start · No card required
            </motion.div>
            <motion.h2
              id="final-cta-heading"
              initial={{ opacity: 0, y: 20, filter: 'blur(6px)' }}
              animate={isVisible ? { opacity: 1, y: 0, filter: 'blur(0px)' } : {}}
              transition={{ duration: 0.7, delay: 0.2 }}
              className="text-[clamp(2rem,5vw,3.75rem)] font-extrabold text-background leading-[0.95] tracking-[-0.035em] mb-6 px-2 sm:px-0"
            >
              Ready to learn
              <br />
              differently?
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={isVisible ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.6, delay: 0.25 }}
              className="text-base text-white/50 mb-10 leading-relaxed max-w-md mx-auto"
            >
              Join thousands of Kenyan learners building real understanding — at their own speed, in
              their own voice.
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={isVisible ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-3 md:gap-4"
            >
              <motion.a
                href="/auth/sign-up"
                whileHover={{ scale: 1.05, y: -2 }}
                whileTap={{ scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 400, damping: 17 }}
                className="px-9 py-4 text-[15px] font-bold bg-background text-foreground rounded-full shadow-xl hover:shadow-2xl transition-shadow duration-300 focus-ring"
              >
                Start learning — free
              </motion.a>
              <a
                href="#how-it-works"
                className="px-6 py-4 text-[15px] font-medium text-white/40 hover:text-white/70 transition-colors duration-200 focus-ring rounded-full"
              >
                How it works →
              </a>
            </motion.div>
            <motion.div
              initial={{ opacity: 0 }}
              animate={isVisible ? { opacity: 1 } : {}}
              transition={{ duration: 0.5, delay: 0.5 }}
              className="flex items-center justify-center gap-4 md:gap-6 mt-8 md:mt-12 flex-wrap"
            >
              {['No credit card', 'Cancel anytime', 'CBC-aligned content'].map((t) => (
                <span
                  key={t}
                  className="flex items-center gap-1.5 text-[11px] text-white/30 font-medium"
                >
                  <span className="material-symbols-outlined text-white/50 text-[15px]">check</span>
                  {t}
                </span>
              ))}
            </motion.div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
