import { motion, useInView, AnimatePresence } from 'framer-motion';
import { useRef, useState } from 'react';
import { ease } from '../shared/animations';
import { FEATURES } from '../shared/constants';
import FeaturePreview from '../previews/FeaturePreview';

export default function Features() {
  const ref = useRef<HTMLElement>(null);
  const isVisible = useInView(ref, { once: true, amount: 0.1 });
  const [selected, setSelected] = useState(0);

  return (
    <section
      id="features"
      ref={ref}
      className="section-overlap py-16 md:py-24 lg:py-32 relative overflow-hidden px-2 sm:px-4 md:px-8"
      style={{ background: 'hsl(var(--faint))' }}
      aria-labelledby="features-heading"
    >
      <div className="container-wide px-2 sm:px-4 md:px-6 mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 24, filter: 'blur(8px)' }}
          animate={isVisible ? { opacity: 1, y: 0, filter: 'blur(0px)' } : {}}
          transition={{ duration: 0.7, ease }}
          className="mb-16"
        >
          <span className="label-muted block mb-3">Features</span>
          <h2 id="features-heading" className="text-display-md font-extrabold text-foreground mb-4">
            Three modes. One learning flow.
          </h2>
          <p className="text-body-md text-muted-foreground max-w-lg">
            Each mode connects to the next — ask, learn, practise, remember.
          </p>
        </motion.div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-6 items-start">
          <div className="lg:col-span-4 flex flex-row lg:flex-col gap-1.5 overflow-x-auto lg:overflow-visible scrollbar-hide pb-2 lg:pb-0 min-w-0">
            {FEATURES.map((f, i) => (
              <motion.button
                key={f.id}
                onClick={() => setSelected(i)}
                initial={{ opacity: 0, x: -24, filter: 'blur(4px)' }}
                animate={isVisible ? { opacity: 1, x: 0, filter: 'blur(0px)' } : {}}
                transition={{ duration: 0.5, delay: i * 0.05, ease }}
                whileTap={{ scale: 0.98 }}
                className={`shrink-0 text-left px-4 md:px-5 py-3 md:py-4 rounded-2xl border transition-all duration-300 relative overflow-hidden w-full ${i === selected ? 'bg-card border-border shadow-raised' : 'bg-transparent border-transparent hover:bg-card/60 hover:border-border/40'}`}
                style={{ minWidth: '140px' }}
              >
                {i === selected && (
                  <motion.div
                    layoutId="feature-indicator"
                    className="absolute left-0 top-3 bottom-3 w-0.75 bg-primary rounded-full"
                    transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                  />
                )}
                <div className="flex items-center gap-2 md:gap-3 pl-1 md:pl-2">
                  <span
                    className={`text-sm font-bold transition-colors duration-200 ${i === selected ? 'text-foreground' : 'text-muted-foreground'}`}
                  >
                    {f.title}
                  </span>
                </div>
                {i === selected && (
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="block text-[11px] text-muted-foreground mt-1.5 pl-2 leading-relaxed"
                  >
                    {f.tag}
                  </motion.span>
                )}
              </motion.button>
            ))}
          </div>
          <div className="lg:col-span-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={selected}
                initial={{ opacity: 0, y: 20, scale: 0.97, filter: 'blur(8px)' }}
                animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -10, scale: 0.97, filter: 'blur(4px)' }}
                transition={{ duration: 0.5, ease }}
                className="bg-card rounded-3xl border border-border shadow-raised overflow-hidden"
              >
                <div className="p-8">
                  <div className="flex items-center gap-2 md:gap-3 mb-4 md:mb-6">
                    <span className="px-2 md:px-3 py-1 rounded-full text-[10px] md:text-[11px] font-bold bg-primary/10 text-primary border border-primary/15">
                      {FEATURES[selected].tag}
                    </span>
                    <h3 className="text-lg font-bold text-foreground">
                      {FEATURES[selected].title}
                    </h3>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed mb-6 max-w-md">
                    {FEATURES[selected].description}
                  </p>
                  <div className="bg-faint/50 rounded-2xl border border-border/50 p-5">
                    <FeaturePreview id={FEATURES[selected].id} />
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
