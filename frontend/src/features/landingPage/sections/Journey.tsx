import { motion, useInView } from 'framer-motion';
import { useRef } from 'react';
import { ease } from '../shared/animations';
import { JOURNEY_CARDS } from '../shared/constants';

// Utility to map accent to Tailwind class
const accentToClass = (accent: string) => {
  switch (accent) {
    case 'hsl(30 80% 55%)':
      return 'bg-[hsl(30_80%_55%)]';
    case 'hsl(var(--primary))':
      return 'bg-[hsl(var(--primary))]';
    case 'hsl(150 50% 45%)':
      return 'bg-[hsl(150_50%_45%)]';
    case 'hsl(45 90% 50%)':
      return 'bg-[hsl(45_90%_50%)]';
    case 'hsl(280 55% 55%)':
      return 'bg-[hsl(280_55%_55%)]';
    default:
      return 'bg-[hsl(var(--primary))]';
  }
};

export default function Journey() {
  const ref = useRef<HTMLElement>(null);
  const isVisible = useInView(ref, { once: true, amount: 0.1 });

  return (
    <section
      id="journey"
      ref={ref}
      className="section-overlap py-16 md:py-24 lg:py-32 bg-background relative overflow-hidden px-2 sm:px-4 md:px-8"
      aria-labelledby="journey-heading"
    >
      <div className="container-wide px-6 mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 24, filter: 'blur(8px)' }}
          animate={isVisible ? { opacity: 1, y: 0, filter: 'blur(0px)' } : {}}
          transition={{ duration: 0.7, ease }}
          className="text-center mb-10 md:mb-20"
        >
          <span className="label-muted block mb-3">A Day with Graspd</span>
          <h2 id="journey-heading" className="text-display-md font-extrabold text-foreground mb-4">
            Learning woven into real life
          </h2>
          <p className="text-body-md text-muted-foreground max-w-lg mx-auto">
            Follow Renee, a Grade 7 student from La Salle, from sunrise to bedtime.
          </p>
        </motion.div>
        <div className="relative -mx-6">
          <div
            className="absolute left-0 top-0 bottom-0 w-20 z-10 pointer-events-none bg-linear-to-r from-[hsl(var(--faint))] to-transparent"
            aria-hidden="true"
          />
          <div
            className="absolute right-0 top-0 bottom-0 w-20 z-10 pointer-events-none bg-linear-to-l from-[hsl(var(--faint))] to-transparent"
            aria-hidden="true"
          />
          <div
            className="flex gap-5 px-12 overflow-x-auto scrollbar-hide snap-x snap-mandatory pb-4"
            role="list"
            aria-label="Daily learning journey"
          >
            {JOURNEY_CARDS.map((card, i) => (
              <motion.div
                key={card.time}
                initial={{ opacity: 0, y: 30, filter: 'blur(6px)' }}
                animate={isVisible ? { opacity: 1, y: 0, filter: 'blur(0px)' } : {}}
                transition={{ duration: 0.6, delay: i * 0.1, ease }}
                whileHover={{ y: -8, scale: 1.02 }}
                className="shrink-0 w-70 snap-center"
                role="listitem"
                tabIndex={0}
              >
                <div className="h-full bg-card rounded-2xl border border-border p-6 shadow-card hover:shadow-raised transition-shadow duration-300 relative overflow-hidden">
                  <div
                    className={`absolute top-0 left-0 right-0 h-0.75 ${accentToClass(card.accent)}`}
                  />
                  <div className="flex items-center gap-3 mb-4 mt-1">
                    <span className="text-2xl">{card.icon}</span>
                    <span className="text-[11px] font-bold text-muted-foreground bg-faint px-2.5 py-1 rounded-full border border-border/50 tabular-nums">
                      {card.time}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-foreground mb-2">{card.title}</h3>
                  <p className="text-[13px] text-muted-foreground leading-relaxed">{card.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
        <motion.div
          initial={{ opacity: 0 }}
          animate={isVisible ? { opacity: 1 } : {}}
          transition={{ delay: 0.8 }}
          className="flex items-center justify-center gap-2 mt-6"
        >
          <motion.div
            animate={{ x: [0, 6, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
            className="flex items-center gap-1.5 text-[11px] text-muted-foreground font-medium"
          >
            <span>Scroll to explore</span>
            <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
