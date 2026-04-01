import { motion } from 'framer-motion';

export default function RemindersPreview() {
  const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const done = [true, true, true, true, false, false, false];
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-1.5">
        {days.map((d, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05, duration: 0.3 }}
            className="flex flex-col items-center gap-1.5 flex-1"
          >
            <span className="text-[9px] text-muted-foreground font-medium">{d}</span>
            <div
              className={`w-full aspect-square rounded-lg flex items-center justify-center text-[10px] font-bold transition-colors ${done[i] ? 'bg-foreground text-background' : i === 4 ? 'bg-primary/10 text-primary border border-primary/20 animate-pulse' : 'bg-faint text-muted-foreground border border-border'}`}
            >
              {done[i] ? '✓' : i + 1}
            </div>
          </motion.div>
        ))}
      </div>
      <div className="flex items-center gap-3 p-3.5 bg-faint rounded-xl border border-border/50">
        <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 text-sm">
          📚
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold text-foreground">Time to study</p>
          <p className="text-[10px] text-muted-foreground">Mathematics · in 30 minutes</p>
        </div>
        <span className="text-[10px] font-bold text-primary bg-primary/10 px-2.5 py-1 rounded-full shrink-0">
          4 🔥
        </span>
      </div>
    </div>
  );
}
