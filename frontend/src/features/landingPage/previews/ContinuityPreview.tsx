import { motion } from 'framer-motion';

export default function ContinuityPreview() {
  const sessions = [
    { subject: 'Mathematics', topic: 'Fractions · Grade 7', time: 'Today, 3:45 PM', pct: 82 },
    { subject: 'English', topic: 'Comprehension · Grade 7', time: 'Yesterday', pct: 60 },
    { subject: 'Science', topic: 'Photosynthesis · Grade 6', time: '2 days ago', pct: 45 },
  ];
  return (
    <div className="space-y-2">
      {sessions.map((s, i) => (
        <motion.div
          key={s.subject}
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.1, duration: 0.4 }}
          className="p-3.5 bg-faint rounded-xl hover:bg-card hover:shadow-card transition-all duration-200 cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-bold text-foreground">{s.subject}</span>
            <span className="text-[10px] text-muted-foreground">{s.time}</span>
          </div>
          <p className="text-[11px] text-muted-foreground mb-2">{s.topic}</p>
          <div className="h-1.5 bg-border rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-primary rounded-full"
              initial={{ width: '0%' }}
              animate={{ width: `${s.pct}%` }}
              transition={{ delay: 0.3 + i * 0.1, duration: 0.6 }}
            />
          </div>
        </motion.div>
      ))}
    </div>
  );
}
