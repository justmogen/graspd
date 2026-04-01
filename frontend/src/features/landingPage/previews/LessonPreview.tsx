import { motion } from 'framer-motion';

export default function LessonPreview() {
  const steps = ['Introduction', 'Core Concept', 'Worked Example', 'Check Understanding'];
  return (
    <div className="space-y-2">
      {steps.map((step, i) => (
        <motion.div
          key={step}
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.1, duration: 0.4 }}
          className={`flex items-center gap-3 p-3 rounded-xl transition-colors ${i < 2 ? 'bg-primary/8 border border-primary/15' : 'bg-faint/80'}`}
        >
          <div
            className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-[10px] font-bold ${i < 2 ? 'bg-primary text-white' : 'bg-border text-muted-foreground'}`}
          >
            {i < 2 ? '✓' : i + 1}
          </div>
          <span
            className={`text-xs font-semibold flex-1 ${i < 2 ? 'text-primary' : 'text-muted-foreground'}`}
          >
            {step}
          </span>
          {i < 2 && (
            <div className="w-14 h-1.5 rounded-full bg-primary/20 overflow-hidden">
              <motion.div
                className="h-full rounded-full bg-primary"
                initial={{ width: '0%' }}
                animate={{ width: i === 0 ? '100%' : '65%' }}
                transition={{ delay: 0.3, duration: 0.6 }}
              />
            </div>
          )}
        </motion.div>
      ))}
    </div>
  );
}
