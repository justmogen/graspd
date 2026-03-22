import { cn } from '@/lib/cn';
import { useUserStore } from '@/stores/user-store';
import { Target } from 'lucide-react';

interface StrandContextBannerProps {
  subjectLabel: string;
  strandLabel?: string | null;
  subStrandLabel?: string | null;
  className?: string;
}

export function StrandContextBanner({
  subjectLabel,
  strandLabel,
  subStrandLabel,
  className,
}: StrandContextBannerProps) {
  const grade = useUserStore((s) => s.grade ?? 7);
  const topicLabel = strandLabel?.trim() || 'General';
  const contextLabel = subStrandLabel?.trim() || (topicLabel === 'General' ? 'General Chat' : 'Topic');

  return (
    <div
      className={cn(
        'sticky top-5 z-30 flex items-center justify-center pointer-events-none mb-4 px-4',
        className,
      )}
    >
      <div className="flex items-center gap-3 overflow-x-auto no-scrollbar pointer-events-auto bg-surface/80 backdrop-blur-xl border border-border/50 shadow-sm rounded-full py-1.5 px-2.5 transition-all duration-300 hover:shadow-md hover:border-border/80">
        <div className="flex items-center gap-1.5 pl-2 shrink-0">
          <Target className="w-3.5 h-3.5 text-primary/70" />
          <span className="text-[10px] font-bold uppercase tracking-widest text-muted">
            Focus
          </span>
        </div>
        
        <div className="flex gap-1.5 shrink-0 border-l border-border/60 pl-3">
          <span className="px-2.5 py-1 bg-primary text-background text-[11px] font-bold rounded-full flex items-center shrink-0 shadow-sm shadow-primary/20">
            Grade {grade}
          </span>
          <span className="px-2.5 py-1 bg-raised text-foreground text-[11px] font-semibold rounded-full flex items-center border border-border/60 shrink-0">
            {subjectLabel} 
          </span>
          {topicLabel !== 'General' && (
            <span className="px-2.5 py-1 bg-raised text-foreground text-[11px] font-semibold rounded-full flex items-center border border-border/60 shrink-0">
              {topicLabel} 
            </span>
          )}
          {contextLabel !== 'Topic' && contextLabel !== 'General Chat' && (
            <span className="px-2.5 py-1 bg-raised text-foreground text-[11px] font-semibold rounded-full flex items-center border border-border/60 shrink-0">
              {contextLabel} 
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
