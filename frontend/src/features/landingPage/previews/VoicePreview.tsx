import { motion } from 'framer-motion';

export default function VoicePreview() {
  return (
    <div className="flex flex-col items-center gap-5 py-6">
      <div className="relative">
        <motion.div
          className="absolute -inset-3 rounded-full bg-primary/8"
          animate={{ scale: [1, 1.25, 1], opacity: [0.5, 0, 0.5] }}
          transition={{ duration: 2.5, repeat: Infinity }}
        />
        <motion.div
          className="absolute -inset-1.5 rounded-full bg-primary/12"
          animate={{ scale: [1, 1.15, 1], opacity: [0.6, 0.1, 0.6] }}
          transition={{ duration: 2.5, delay: 0.3, repeat: Infinity }}
        />
        <div className="relative w-16 h-16 rounded-full bg-foreground flex items-center justify-center shadow-md">
          <svg width="20" height="20" viewBox="0 0 18 18" fill="none">
            <rect
              x="6"
              y="2"
              width="6"
              height="9"
              rx="3"
              stroke="hsl(var(--background))"
              strokeWidth="1.6"
            />
            <path
              d="M3 9.5C3 12.5 5.69 15 9 15C12.31 15 15 12.5 15 9.5"
              stroke="hsl(var(--background))"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <path
              d="M9 15V17"
              stroke="hsl(var(--background))"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </div>
      <div className="flex gap-0.75 items-end h-10">
        {[3, 6, 9, 5, 11, 7, 4, 10, 6, 3, 8, 5].map((h, i) => (
          <motion.div
            key={i}
            className="w-0.75 rounded-full bg-foreground/30"
            animate={{ height: [h * 2, h * 3.5, h * 2] }}
            transition={{ duration: 0.6, delay: i * 0.04, repeat: Infinity, ease: 'easeInOut' }}
          />
        ))}
      </div>
      <span className="text-[11px] text-muted-foreground font-semibold tracking-wide">
        Listening…
      </span>
    </div>
  );
}
