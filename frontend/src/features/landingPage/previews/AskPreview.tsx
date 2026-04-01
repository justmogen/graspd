import { motion } from 'framer-motion';

export default function AskPreview() {
  return (
    <div className="space-y-3">
      {[
        { role: 'user', text: 'Explain photosynthesis for Grade 6 CBC' },
        { role: 'ai', text: 'Plants make their own food using sunlight...' },
      ].map((m, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, x: m.role === 'user' ? 20 : -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.2, duration: 0.5 }}
          className={`flex gap-2.5 ${m.role === 'user' ? 'justify-end' : ''}`}
        >
          {m.role === 'ai' && (
            <div className="w-7 h-7 rounded-full bg-primary/15 shrink-0 flex items-center justify-center mt-0.5">
              <div className="w-3 h-3 rounded-full bg-primary" />
            </div>
          )}
          <div
            className={`max-w-[82%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed ${m.role === 'user' ? 'bg-foreground text-background rounded-br-md' : 'bg-faint text-foreground border border-border rounded-bl-md'}`}
          >
            {m.text}
          </div>
        </motion.div>
      ))}
      <div className="flex gap-2 pt-1">
        <div className="flex-1 h-9 bg-faint rounded-xl border border-border flex items-center px-3">
          <span className="text-[11px] text-muted-foreground">Ask a follow-up…</span>
        </div>
        <div className="w-9 h-9 bg-foreground rounded-xl flex items-center justify-center">
          <span className="material-symbols-outlined text-background text-[16px]">
            arrow_forward
          </span>
        </div>
      </div>
    </div>
  );
}
