import { motion } from 'framer-motion';
import { ease } from '../shared/animations';

export default function QuickFirePreview() {
  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
          Progress
        </span>
        <motion.span
          className="text-xl font-extrabold text-foreground tabular-nums"
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.3, type: 'spring', stiffness: 300 }}
        >
          7/10
        </motion.span>
      </div>
      <div className="h-2.5 bg-faint rounded-full overflow-hidden">
        <motion.div
          className="h-full bg-primary rounded-full"
          initial={{ width: '0%' }}
          animate={{ width: '70%' }}
          transition={{ duration: 1, delay: 0.2, ease }}
        />
      </div>
      <div className="p-4 bg-faint rounded-2xl">
        <p className="text-xs font-semibold text-foreground mb-3">
          What is the powerhouse of the cell?
        </p>
        <div className="grid grid-cols-2 gap-2">
          {['Nucleus', 'Mitochondria', 'Ribosome', 'Vacuole'].map((opt, i) => (
            <motion.div
              key={opt}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.4 + i * 0.08 }}
              className={`px-3 py-2.5 rounded-xl text-[11px] font-semibold text-center border cursor-pointer transition-all duration-200 ${i === 1 ? 'bg-primary/10 border-primary/30 text-primary shadow-sm' : 'bg-card border-border text-muted-foreground hover:border-primary/20 hover:text-foreground'}`}
            >
              {opt}
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
