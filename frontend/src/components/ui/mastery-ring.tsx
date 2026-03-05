import { cn } from '@/lib/cn';

interface MasteryRingProps {
  percentage: number;
  size?: number;
  /** Stroke width in SVG units (default: 8) */
  strokeWidth?: number;
  className?: string;
}

const GRADIENT_ID = 'mastery-gradient';

export function MasteryRing({
  percentage,
  size = 128,
  strokeWidth = 8,
  className,
}: MasteryRingProps) {
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  // Clamp between 0-100 and compute stroke offset
  const clamped = Math.max(0, Math.min(100, percentage));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className={cn('relative flex items-center justify-center', className)}
      style={{ width: size, height: size }}
    >
      <svg className="-rotate-90" viewBox="0 0 100 100" width={size} height={size}>
        <defs>
          <linearGradient id={GRADIENT_ID} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6467f2" />
            <stop offset="100%" stopColor="#38BDF8" />
          </linearGradient>
        </defs>

        {/* Background track */}
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="transparent"
          stroke="var(--g-border)"
          strokeWidth={strokeWidth}
        />

        {/* Progress arc */}
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="transparent"
          stroke={`url(#${GRADIENT_ID})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>

      {/* Center label */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold text-foreground">
          {clamped}
          <span className="text-lg text-primary">%</span>
        </span>
      </div>
    </div>
  );
}
