import { cn } from '@/lib/cn';

/** Five reactive amplitude bars — driven by a 0–1 normalised value. */
export function VolumeBars({ amplitude }: { amplitude: number }) {
  const v = Number.isFinite(amplitude) ? Math.min(Math.max(amplitude, 0), 1) : 0;
  const scales = [0.9, 0.6, 1, 0.7, 0.85];

  return (
    <div className="flex h-5 items-end gap-0.75" aria-hidden="true">
      {scales.map((s, i) => (
        <span
          key={i}
          className={cn(
            'w-0.75 rounded-full bg-primary transition-[height] duration-100',
            v > 0.05 ? 'opacity-100' : 'opacity-40',
          )}
          style={{ height: `${Math.max(4, Math.round(18 * v * s) + 4)}px` }}
        />
      ))}
    </div>
  );
}

/** Horizontal sweep bar for thinking / loading states. */
export function ThinkingBar() {
  return (
    <div
      className="relative mt-1 h-1 w-full overflow-hidden rounded-full bg-border/50"
      aria-hidden="true"
    >
      <span className="absolute inset-y-0 left-0 w-1/4 rounded-full bg-primary/50 animate-[sweep_1.2s_linear_infinite]" />
    </div>
  );
}
