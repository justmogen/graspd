import { motion, useInView } from 'framer-motion';
import { useRef, useEffect, useState } from 'react';
import { ease, fadeUp } from '../shared/animations';
import { STEPS } from '../shared/constants';
import { accentBgClass } from '../shared/accent';

export default function HowItWorks() {
  const ref = useRef<HTMLElement>(null);
  const isVisible = useInView(ref, { once: true, amount: 0.15 });
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (!isVisible) return;
    const timer = setInterval(() => setActive((p) => (p + 1) % STEPS.length), 4500);
    return () => clearInterval(timer);
  }, [isVisible]);

  return (
    <section
      id="how-it-works"
      ref={ref}
      className="section-overlap py-16 md:py-24 lg:py-32 bg-background relative overflow-hidden px-2 sm:px-4 md:px-8"
      aria-labelledby="how-heading"
    >
      <div
        className="absolute top-0 left-1/2 -translate-x-px w-px h-24 bg-linear-to-b from-border to-transparent"
        aria-hidden="true"
      />
      <div className="container-wide px-2 sm:px-4 md:px-6 mx-auto">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate={isVisible ? 'visible' : 'hidden'}
          className="text-center mb-10 md:mb-20"
        >
          <span className="label-muted block mb-3">How It Works</span>
          <h2
            id="how-heading"
            className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground mb-5"
          >
            Four steps to confident learning
          </h2>
          <p className="text-base text-muted-foreground max-w-lg mx-auto leading-relaxed">
            A repeatable cycle that turns curiosity into deep understanding.
          </p>
        </motion.div>
        <div className="flex flex-col lg:flex-row gap-2 md:gap-3">
          {STEPS.map((step, i) => {
            const isActive = i === active;
            const accentClass = accentBgClass(step.accent);
            return (
              <motion.button
                variants={fadeUp}
                key={step.number}
                onClick={() => setActive(i)}
                initial={'hidden'}
                animate={isVisible ? 'visible' : 'hidden'}
                transition={{ duration: 0.6, delay: 0.1 + i * 0.08, ease }}
                whileHover={!isActive ? { y: -4, scale: 1.01 } : {}}
                whileTap={{ scale: 0.98 }}
                className={`relative text-left rounded-2xl border overflow-hidden transition-all duration-500 focus-ring w-full ${isActive ? 'lg:flex-[2.5] bg-card border-primary/25 shadow-raised' : 'lg:flex-1 bg-sunken/55 border-border/60 hover:bg-card hover:border-border hover:shadow-card'}`}
                style={{ minHeight: isActive ? '200px' : '120px', minWidth: 0 }}
              >
                <motion.div
                  className={`absolute top-0 left-0 right-0 h-0.75 ${accentClass}`}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: isActive ? 1 : 0 }}
                  transition={{ duration: isActive ? 4.5 : 0.3, ease: 'linear' }}
                />
                <div className="p-6 lg:p-8 h-full flex flex-col">
                  <div className="flex items-center gap-3 mb-4">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-extrabold transition-all duration-500 ${isActive ? `${accentClass} text-inverse shadow-sm` : 'text-muted-foreground bg-border/50'}`}
                    >
                      {step.number}
                    </div>
                    <h3
                      className={`text-[17px] font-bold transition-colors duration-300 ${isActive ? 'text-foreground' : 'text-muted-foreground'}`}
                    >
                      {step.title}
                    </h3>
                  </div>
                  <motion.div
                    variants={fadeUp}
                    initial="hidden"
                    animate={isVisible ? 'visible' : 'hidden'}
                    transition={{ duration: 0.4, ease }}
                    className="overflow-hidden"
                  >
                    <p className="text-base text-muted-foreground leading-relaxed max-w-sm mb-6">
                      {step.description}
                    </p>
                    <div className="flex items-center gap-2 text-xs font-medium text-primary">
                      <span className="w-5 h-px bg-primary" />
                      Step {step.number} of 04
                    </div>
                  </motion.div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
