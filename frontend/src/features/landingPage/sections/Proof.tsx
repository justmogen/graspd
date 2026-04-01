'use client';

import { motion, useInView } from 'framer-motion';
import { useRef } from 'react';
import { ease } from '../shared/animations';
import { METRICS, QUOTES } from '../shared/constants';
import { AnimatedNumber } from '../shared/helpers';
import { BookTestimonials } from '@/components/ui/3d-book-testimonial';

export default function Proof() {
  const ref = useRef<HTMLElement>(null);
  const isVisible = useInView(ref, { once: true, amount: 0.15 });

  const testimonials = QUOTES.map((q) => ({
    text: q.quote,
    name: q.name,
    jobtitle: q.role,
    rating: 5,
    initials: q.initials,
  }));

  return (
    <section
      id="proof"
      ref={ref}
      className="section-overlap py-16 md:py-24 lg:py-32 bg-background relative overflow-hidden px-2 sm:px-4 md:px-8"
      aria-labelledby="proof-heading"
    >
      <div className="container-wide px-2 sm:px-4 md:px-6 mx-auto">
        {/* HEADER */}
        <motion.div
          initial={{ opacity: 0, y: 24, filter: 'blur(8px)' }}
          animate={isVisible ? { opacity: 1, y: 0, filter: 'blur(0px)' } : {}}
          transition={{ duration: 0.7, ease }}
          className="text-center mb-20"
        >
          <span className="label-muted block mb-3">Impact</span>
          <h2 className="text-display-md font-extrabold text-foreground mb-4">
            Numbers that matter
          </h2>
          <p className="text-body-md text-muted-foreground max-w-lg mx-auto">
            Real metrics from real learners — not projections.
          </p>
        </motion.div>

        {/* METRICS (UNCHANGED) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-border rounded-3xl overflow-hidden mb-16 md:mb-24 shadow-card">
          {METRICS.map((m, i) => (
            <motion.div
              key={m.label}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={isVisible ? { opacity: 1, scale: 1 } : {}}
              transition={{ duration: 0.6, delay: i * 0.08, ease }}
              className="bg-card p-8 text-center"
            >
              <div className="text-4xl font-extrabold mb-3">
                <AnimatedNumber value={m.value} suffix={m.suffix} isVisible={isVisible} />
              </div>
              <div className="text-sm font-bold">{m.label}</div>
              <div className="text-xs text-muted-foreground">{m.detail}</div>
            </motion.div>
          ))}
        </div>

        {/* 🔥 NEW TESTIMONIAL SECTION */}
        <motion.div
          initial={{ opacity: 0, y: 40, filter: 'blur(10px)' }}
          animate={isVisible ? { opacity: 1, y: 0, filter: 'blur(0px)' } : {}}
          transition={{ duration: 0.8, ease }}
        >
          <BookTestimonials testimonials={testimonials} />
        </motion.div>
      </div>
    </section>
  );
}
