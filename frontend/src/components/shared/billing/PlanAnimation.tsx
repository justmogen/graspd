import { motion } from 'framer-motion';
import type { ReactNode } from 'react';

export function PlanAnimation({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 40, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.7, delay, type: 'spring', bounce: 0.22 }}
    >
      {children}
    </motion.div>
  );
}
