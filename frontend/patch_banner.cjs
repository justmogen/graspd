const fs = require('fs');

const code = `import { cn } from '@/lib/cn';
import { X } from 'lucide-react';
import { useUserStore } from '@/stores/user-store';

interface StrandContextBannerProps {
  subjectLabel: string;
  strandLabel?: string | null;
  subStrandLabel?: string | null;
  contextEnabled?: boolean;
  className?: string;
}

export function StrandContextBanner({
  subjectLabel,
  strandLabel,
  subStrandLabel,
  contextEnabled = true,
  className,
}: StrandContextBannerProps) {
  const grade = useUserStore((s) => s.grade ?? 7);
  const topicLabel = strandLabel?.trim() || 'General';
  const contextLabel = subStrandLabel?.trim() || (topicLabel === 'General' ? 'General Chat' : 'Topic');

  return (
    <div
      className={cn(
        'bg-surface-container-lowest/80 backdrop-blur-sm px-5 sm:px-8 py-3 flex items-center justify-between sticky top-0 z-30 border-b border-surface-container',
        className,
      )}
    >
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        <span className="text-[10px] font-bold uppercase tracking-widest text-outline mr-2">
          Context:
        </span>
        <div className="flex gap-2 shrink-0">
          <span className="px-3 py-1 bg-primary text-white text-xs font-medium rounded-full flex items-center gap-1.5 shrink-0">
            Grade {grade}
          </span>
          <span className="px-3 py-1 bg-primary/10 text-primary text-xs font-medium rounded-full flex items-center gap-1.5 border border-primary/20 shrink-0">
            {subjectLabel} 
          </span>
          {topicLabel !== 'General' && (
            <span className="px-3 py-1 bg-primary/10 text-primary text-xs font-medium rounded-full flex items-center gap-1.5 border border-primary/20 shrink-0">
              {topicLabel} 
            </span>
          )}
          {contextLabel !== 'Topic' && contextLabel !== 'General Chat' && (
            <span className="px-3 py-1 bg-primary/10 text-primary text-xs font-medium rounded-full flex items-center gap-1.5 border border-primary/20 shrink-0">
              {contextLabel} 
            </span>
          )}
        </div>
      </div>
      
      <div className="flex items-center gap-3 ml-4 border-l border-outline-variant/30 pl-4 shrink-0">
        <span className="hidden sm:inline text-xs font-semibold text-on-surface-variant uppercase tracking-tighter">
          {contextEnabled ? 'Context Enabled' : 'Context Disabled'}
        </span>
        <div 
          className={cn(
            "w-10 h-5 rounded-full relative flex items-center px-1 transition-colors",
            contextEnabled ? "bg-primary" : "bg-outline-variant/50"
          )}
        >
          <div 
            className={cn(
              "w-3.5 h-3.5 bg-white rounded-full transition-all",
              contextEnabled ? "ml-auto" : "ml-0"
            )}
          />
        </div>
      </div>
    </div>
  );
}
`;
fs.writeFileSync('src/features/tutoring/components/strand-context-banner.tsx', code);
