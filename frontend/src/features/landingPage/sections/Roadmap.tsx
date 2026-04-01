import { motion, useInView } from 'framer-motion';
import { useRef } from 'react';
import { ease } from '../shared/animations';
import { ROADMAP } from '../shared/constants';

export default function Roadmap() {
  const ref = useRef<HTMLElement>(null);
  const isVisible = useInView(ref, { once: true, amount: 0.15 });

  return (
    <section
      id="roadmap"
      ref={ref}
      className="section-overlap py-16 md:py-24 lg:py-32 bg-background relative overflow-hidden px-2 sm:px-4 md:px-8"
      aria-labelledby="roadmap-heading"
    >
      <div className="container-wide px-6 mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 24, filter: 'blur(8px)' }}
          animate={isVisible ? { opacity: 1, y: 0, filter: 'blur(0px)' } : {}}
          transition={{ duration: 0.7, ease }}
          className="text-center mb-10 md:mb-20"
        >
          <span className="label-muted block mb-3">Coming Next</span>
          <h2 id="roadmap-heading" className="text-display-md font-extrabold text-foreground mb-4">
            What we&apos;re building next
          </h2>
          <p className="text-body-md text-muted-foreground max-w-lg mx-auto">
            An ambitious, phased roadmap — each milestone making Graspd more powerful for learners
            and educators.
          </p>
        </motion.div>
        <div className="max-w-5xl mx-auto relative">
          <div
            className="hidden lg:block absolute left-1/2 -translate-x-px top-0 bottom-0 w-px bg-border"
            aria-hidden="true"
          />
          <motion.div
            className="hidden lg:block absolute left-1/2 -translate-x-px top-0 bottom-0 w-px bg-primary origin-top"
            initial={{ scaleY: 0 }}
            animate={isVisible ? { scaleY: 1 } : {}}
            transition={{ duration: 1.5, delay: 0.3, ease }}
          />
          <div className="space-y-6 lg:space-y-0">
            {ROADMAP.map((item, i) => (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, x: i % 2 === 0 ? -50 : 50, filter: 'blur(8px)' }}
                animate={isVisible ? { opacity: 1, x: 0, filter: 'blur(0px)' } : {}}
                transition={{ duration: 0.7, delay: 0.15 + i * 0.12, ease }}
                className="relative lg:grid lg:grid-cols-2 lg:gap-16 lg:py-6"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={isVisible ? { scale: 1 } : {}}
                  transition={{ delay: 0.4 + i * 0.12, type: 'spring', stiffness: 300 }}
                  className={`hidden lg:block absolute left-1/2 -translate-x-1/2 top-8 w-5 h-5 rounded-full border-[3px] border-background z-10 ${item.status === 'coming' ? 'bg-primary shadow-primary/30 shadow-sm' : 'bg-border'}`}
                />
                <div className={i % 2 === 0 ? 'lg:pr-16' : 'lg:col-start-2 lg:pl-16'}>
                  <motion.div
                    whileHover={{ y: -6, scale: 1.01 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                    className="p-7 rounded-2xl border border-border bg-card hover:shadow-raised transition-shadow duration-300 group"
                  >
                    <div className="flex items-center gap-3 mb-4">
                      <span
                        className={`text-[11px] font-bold px-3 py-1 rounded-full ${item.status === 'coming' ? 'bg-primary/10 text-primary border border-primary/20' : 'bg-faint text-muted-foreground border border-border'}`}
                      >
                        {item.quarter}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${item.status === 'coming' ? 'bg-primary animate-pulse' : 'bg-muted-foreground/30'}`}
                        />
                        <span className="text-[10px] font-medium text-muted-foreground">
                          {item.status === 'coming' ? 'Building now' : 'Planned'}
                        </span>
                      </div>
                    </div>
                    <h3 className="text-base font-bold text-foreground mb-2">{item.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {item.description}
                    </p>
                  </motion.div>
                </div>
                {i % 2 === 0 && <div className="hidden lg:block" />}
              </motion.div>
            ))}
          </div>
        </div>
        <motion.p
          initial={{ opacity: 0 }}
          animate={isVisible ? { opacity: 1 } : {}}
          transition={{ duration: 0.5, delay: 1 }}
          className="text-sm text-muted-foreground mt-16 text-center"
        >
          Timelines are targets, not promises. We ship when quality is right.
        </motion.p>
      </div>
    </section>
  );
}
