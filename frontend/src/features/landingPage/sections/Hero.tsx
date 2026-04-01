import { motion, useScroll, useTransform } from 'framer-motion';
import { useRef } from 'react';
import { stagger, slideUp, slideRight, ease } from '../shared/animations';
import { TRUST_ITEMS, MARQUEE_ITEMS } from '../shared/constants';

export default function Hero() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const mockupY = useTransform(scrollYProgress, [0, 1], [0, -100]);
  const mockupScale = useTransform(scrollYProgress, [0, 1], [1, 0.92]);
  const mockupRotate = useTransform(scrollYProgress, [0, 1], [0, -2]);
  const textY = useTransform(scrollYProgress, [0, 1], [0, 60]);
  const textOpacity = useTransform(scrollYProgress, [0, 0.4], [1, 0]);

  return (
    <section
      ref={ref}
      className="section-overlap relative min-h-[90vh] flex flex-col justify-center items-center overflow-hidden bg-background px-2 sm:px-4 md:px-8"
      aria-labelledby="hero-heading"
    >
      <div className="absolute inset-0" aria-hidden="true">
        <div
          className="absolute inset-0 opacity-[0.3]"
          style={{
            backgroundImage:
              'linear-gradient(hsl(var(--border)/0.35) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--border)/0.35) 1px, transparent 1px)',
            backgroundSize: '72px 72px',
          }}
        />
        <div
          className="absolute top-0 right-0 w-[60%] h-[70%]"
          style={{
            background:
              'radial-gradient(ellipse at 80% 20%, hsl(var(--primary) / 0.06) 0%, transparent 60%)',
          }}
        />
        <div
          className="absolute bottom-0 left-0 w-[50%] h-[50%]"
          style={{
            background:
              'radial-gradient(ellipse at 20% 80%, hsl(var(--primary) / 0.04) 0%, transparent 60%)',
          }}
        />
      </div>

      <div className="relative z-10 container-wide mx-auto px-2 sm:px-4 md:px-6 grid grid-cols-1 lg:grid-cols-2 gap-8 md:gap-12 lg:gap-16 items-center py-16 md:py-24 lg:py-32">
        <motion.div
          style={{ y: textY, opacity: textOpacity }}
          variants={stagger}
          initial="hidden"
          animate="show"
        >
          <motion.div variants={slideRight}>
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-bold tracking-wide uppercase bg-primary/8 text-primary border border-primary/15 mb-10">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-60" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-primary" />
              </span>
              Kenya CBC · AI-Powered Learning
            </span>
          </motion.div>
          <motion.h1
            id="hero-heading"
            variants={slideUp}
            className="text-[2.2rem] sm:text-[2.75rem] md:text-[3.5rem] lg:text-[clamp(2.75rem,6vw,5rem)] font-extrabold text-foreground leading-[1.05] md:leading-[0.92] tracking-[-0.045em] mb-5 md:mb-7"
          >
            Your CBC tutor.
            <br />
            <span className="relative inline-block">
              Always
              <motion.span
                className="absolute -bottom-1 left-0 right-0 h-0.75 bg-primary rounded-full origin-left"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.8, delay: 0.8, ease }}
              />
            </span>{' '}
            <span className="text-primary">ready.</span>
          </motion.h1>
          <motion.p
            variants={slideUp}
            className="text-base sm:text-lg text-muted-foreground max-w-full md:max-w-105 mb-8 md:mb-10 leading-[1.7]"
          >
            Ask any question, follow guided lessons, or practise with your voice — an AI companion
            built around the Kenyan curriculum.
          </motion.p>
          <motion.div
            variants={slideUp}
            className="flex flex-col sm:flex-row items-center gap-4 sm:gap-5 mb-10 md:mb-14"
          >
            <motion.a
              href="/auth/sign-up"
              whileHover={{ scale: 1.04, y: -2 }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 400, damping: 17 }}
              className="group relative px-8 py-4 text-[15px] font-semibold bg-foreground text-background rounded-full overflow-hidden focus-ring"
            >
              <span className="relative z-10">Start learning — free</span>
              <motion.div
                className="absolute inset-0 bg-primary"
                initial={{ x: '-100%' }}
                whileHover={{ x: 0 }}
                transition={{ duration: 0.3, ease }}
              />
            </motion.a>
            <span className="text-[13px] text-muted-foreground hidden sm:block">
              No credit card needed
            </span>
          </motion.div>
          <motion.div variants={slideUp} className="flex flex-wrap gap-x-3 gap-y-2.5">
            {TRUST_ITEMS.map((t, i) => (
              <motion.span
                key={i}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.9 + i * 0.08, duration: 0.5 }}
                className="flex items-center gap-1.5 text-[12px] text-muted-foreground font-medium"
              >
                <span className="material-symbols-outlined text-primary text-[16px]">
                  check_circle
                </span>
                {t}
              </motion.span>
            ))}
          </motion.div>
        </motion.div>

        <motion.div
          style={{ y: mockupY, scale: mockupScale, rotate: mockupRotate }}
          initial={{ opacity: 0, y: 60, filter: 'blur(12px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: 1, delay: 0.4, ease }}
          className="relative mt-10 md:mt-0 w-full max-w-xl mx-auto"
        >
          <div className="rounded-[1.5rem] overflow-hidden border border-border/70 shadow-raised bg-card">
            <div className="flex items-center gap-2 px-4 py-3 border-b border-border/80 bg-faint/60">
              <div className="flex gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-[hsl(0_70%_72%)]" />
                <div className="w-2.5 h-2.5 rounded-full bg-[hsl(45_80%_70%)]" />
                <div className="w-2.5 h-2.5 rounded-full bg-[hsl(140_50%_65%)]" />
              </div>
              <div className="flex-1 mx-6">
                <div className="h-4 bg-border/40 rounded-md mx-auto max-w-35" />
              </div>
            </div>
            <div className="p-3 sm:p-5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 sm:gap-3 min-h-40 md:min-h-65">
              <div className="col-span-1 space-y-2">
                <div className="h-2 bg-primary/20 rounded w-2/3 mb-4" />
                {['Mathematics', 'English', 'Integrated Science', 'Kiswahili'].map((s, i) => (
                  <motion.div
                    key={s}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 1.0 + i * 0.08, duration: 0.45, ease }}
                    className={`flex items-center gap-2 p-2 rounded-xl text-[11px] font-medium transition-colors ${i === 0 ? 'bg-primary/10 border border-primary/20 text-primary' : 'text-muted-foreground hover:bg-faint'}`}
                  >
                    <div
                      className={`w-1.5 h-1.5 rounded-full ${i === 0 ? 'bg-primary' : 'bg-border'}`}
                    />
                    {s}
                  </motion.div>
                ))}
              </div>
              <div className="col-span-2 flex flex-col gap-3">
                <motion.div
                  initial={{ opacity: 0, y: 10, filter: 'blur(4px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  transition={{ delay: 1.2, duration: 0.5 }}
                  className="flex gap-2"
                >
                  <div className="w-6 h-6 rounded-full bg-primary/15 shrink-0 flex items-center justify-center">
                    <div className="w-2.5 h-2.5 rounded-full bg-primary/50" />
                  </div>
                  <div className="flex-1 space-y-1.5">
                    <div className="h-2.5 bg-border/80 rounded-lg w-full" />
                    <div className="h-2.5 bg-border/60 rounded-lg w-4/5" />
                  </div>
                </motion.div>
                <motion.div
                  initial={{ opacity: 0, y: 10, filter: 'blur(4px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  transition={{ delay: 1.4, duration: 0.5 }}
                  className="flex gap-2 justify-end"
                >
                  <div className="flex-1 space-y-1.5">
                    <div className="h-2.5 bg-primary/12 rounded-lg w-full" />
                    <div className="h-2.5 bg-primary/8 rounded-lg w-3/5 ml-auto" />
                  </div>
                  <div className="w-6 h-6 rounded-full bg-primary shrink-0 flex items-center justify-center">
                    <div className="w-2.5 h-2.5 rounded-full bg-white/60" />
                  </div>
                </motion.div>
                <div className="mt-auto" />
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1.6, duration: 0.5 }}
                  className="flex items-center gap-2"
                >
                  <div className="flex-1 h-9 bg-faint rounded-xl border border-border/80 flex items-center px-3">
                    <span className="text-[11px] text-muted-foreground">
                      Ask anything about your topic…
                    </span>
                  </div>
                  <motion.div
                    whileHover={{ scale: 1.08 }}
                    whileTap={{ scale: 0.95 }}
                    className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center cursor-pointer shadow-sm"
                  >
                    <span className="material-symbols-outlined text-background text-[20px]">
                      arrow_forward
                    </span>
                  </motion.div>
                </motion.div>
              </div>
            </div>
          </div>
          <motion.div
            initial={{ opacity: 0, y: 24, x: -24, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, x: 0, scale: 1 }}
            transition={{ delay: 1.8, duration: 0.7, ease }}
            className="absolute -bottom-5 -left-5 bg-card/95 backdrop-blur-sm rounded-2xl border border-border shadow-raised p-3 flex items-center gap-3"
          >
            <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center text-sm">
              🔥
            </div>
            <div>
              <div className="text-[12px] font-bold text-foreground">4-day streak</div>
              <div className="text-[10px] text-muted-foreground">Keep going!</div>
            </div>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: -24, x: 24, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, x: 0, scale: 1 }}
            transition={{ delay: 2.0, duration: 0.7, ease }}
            className="absolute -top-4 -right-4 bg-primary backdrop-blur-sm rounded-2xl border border-border shadow-raised px-4 py-3 flex items-center gap-3"
          >
            <div className="text-xl font-extrabold text-muted-foreground tabular-nums leading-none">
              8/10
            </div>
            <div className="text-[10px] text-muted-foreground leading-tight font-medium">
              QuickFire
              <br />
              Score
            </div>
          </motion.div>
        </motion.div>
      </div>

      <div className="absolute bottom-0 left-0 right-0 border-t border-border/50 bg-background/80 backdrop-blur-sm overflow-hidden">
        <motion.div
          className="flex whitespace-nowrap py-2 sm:py-3.5"
          animate={{ x: ['0%', '-50%'] }}
          transition={{
            repeat: Infinity,
            ease: 'linear',
            duration: 20, // controls speed (constant)
          }}
          whileHover={{ animationPlayState: 'paused' }}
        >
          {/* Render twice for seamless loop */}
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, i) => (
            <div key={i} className="flex items-center gap-4 sm:gap-10 px-2 sm:px-5">
              <span className="flex items-center gap-1.5 sm:gap-2.5 text-[10px] sm:text-[11px] font-semibold text-muted-foreground/70 tracking-wide uppercase">
                <span className="w-1 h-1 rounded-full bg-primary/40" />
                {item}
              </span>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
