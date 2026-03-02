export default function DailyXpCard() {
  return (
    <div className="relative col-span-1 flex flex-col items-center justify-center rounded-xl p-6 card-solid">
      <h3 className="absolute left-6 top-6 text-sm font-bold uppercase tracking-wider text-slate-400">
        Daily XP
      </h3>

      {/* Concentric progress rings */}
      <div className="relative mt-4 flex h-40 w-40 items-center justify-center">
        {/* Outer ring — study progress */}
        <svg className="-rotate-90 h-full w-full">
          <circle cx="80" cy="80" r="70" fill="transparent" stroke="#f1f5f9" strokeWidth="8" />
          <circle
            cx="80"
            cy="80"
            r="70"
            fill="transparent"
            stroke="var(--color-primary)"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray="440"
            strokeDashoffset="110"
            className="transition-all duration-1000 ease-out"
          />
        </svg>

        {/* Inner ring — quiz progress */}
        <svg className="absolute -rotate-90 h-[70%] w-[70%]">
          <circle cx="50%" cy="50%" r="45%" fill="transparent" stroke="#f1f5f9" strokeWidth="10" />
          <circle
            cx="50%"
            cy="50%"
            r="45%"
            fill="transparent"
            stroke="var(--color-accent-coral)"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray="280"
            strokeDashoffset="160"
            className="transition-all duration-1000 ease-out delay-200"
          />
        </svg>

        {/* Center label */}
        <div className="absolute flex flex-col items-center">
          <span className="text-3xl font-bold text-slate-800">1120</span>
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
            XP Earned
          </span>
        </div>
      </div>

      {/* Legend */}
      <div className="mt-4 flex gap-4 text-xs font-medium">
        <div className="flex items-center gap-1.5 text-slate-500">
          <span className="h-2 w-2 rounded-full bg-primary" /> Study
        </div>
        <div className="flex items-center gap-1.5 text-slate-500">
          <span className="h-2 w-2 rounded-full bg-accent-coral" /> Quiz
        </div>
      </div>
    </div>
  );
}
