/** Shared glass card wrapper used by every settings section. */

import { cn } from '@/lib/cn';

export interface SectionCardProps {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
  className?: string;
}

export function SectionCard({ icon, title, children, className }: SectionCardProps) {
  return (
    <div className={cn('glass-card p-5 sm:p-6 lg:p-8', className)}>
      <div className="mb-5 flex items-center gap-2.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          {icon}
        </span>
        <h2 className="text-base font-bold text-foreground">{title}</h2>
      </div>
      {children}
    </div>
  );
}
