/**
 * SubjectSidebar
 *
 * Left panel: subject selector + topic tree fetched from API.
 * Topic tree is loaded via TanStack Query from GET /api/rag/topics.
 */

import { useState } from 'react';

import {
  Calculator,
  FlaskConical,
  BookOpenText,
  Languages,
  Globe,
  Sprout,
  Palette,
  Wrench,
  Church,
  ChevronRight,
  ChevronDown,
  Loader2,
} from 'lucide-react';

import { GlassCard } from '@/components/ui/glass-card';
import { cn } from '@/lib/cn';
import type { Strand, SubStrand } from '../types';
import { SUBJECTS } from '../types';
import { useTopics } from '../hooks/use-topics';

/* ─── Icon map ───────────────────────────────────────────────── */

const SUBJECT_ICONS: Record<string, typeof Calculator> = {
  mathematics: Calculator,
  integrated_science: FlaskConical,
  english: BookOpenText,
  kiswahili: Languages,
  social_studies: Globe,
  agriculture_and_nutrition: Sprout,
  creative_arts_and_sports: Palette,
  pre_technical_studies: Wrench,
  cre: Church,
};

/* ─── Types ──────────────────────────────────────────────────── */

interface SubjectSidebarProps {
  activeSubjectId: string;
  activeSubStrandId: string | null;
  grade: number;
  onSubjectSelect: (subjectId: string) => void;
  onTopicSelect: (subStrand: SubStrand, strand: Strand) => void;
}

/* ─── Component ─────────────────────────────────────────────── */

export function SubjectSidebar({
  activeSubjectId,
  activeSubStrandId,
  grade,
  onSubjectSelect,
  onTopicSelect,
}: SubjectSidebarProps) {
  const [openStrands, setOpenStrands] = useState<Set<string>>(new Set());

  // Fetch topic tree from backend
  const { data: topicsData, isLoading: topicsLoading } = useTopics(grade, activeSubjectId);

  const strands = topicsData?.strands ?? [];

  // Auto-open first strand when data arrives
  if (strands.length > 0 && openStrands.size === 0) {
    setOpenStrands(new Set([strands[0].id]));
  }

  const toggleStrand = (strandId: string) => {
    setOpenStrands((prev) => {
      const next = new Set(prev);
      if (next.has(strandId)) next.delete(strandId);
      else next.add(strandId);
      return next;
    });
  };

  return (
    <aside className="flex w-64 flex-col gap-4 overflow-y-auto pr-1">
      {/* ── Grade + Subject selector ──────────────────────── */}
      <GlassCard className="p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold text-foreground">Grade {grade}</h2>
          <ChevronDown size={16} className="text-muted" />
        </div>

        <div className="flex flex-col gap-1">
          {SUBJECTS.map((subject) => {
            const Icon = SUBJECT_ICONS[subject.id] ?? Calculator;
            const isActive = subject.id === activeSubjectId;

            return (
              <button
                key={subject.id}
                onClick={() => onSubjectSelect(subject.id)}
                type="button"
                className={cn(
                  'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-all',
                  isActive
                    ? 'bg-primary/12 text-primary border border-primary/20'
                    : 'text-muted hover:bg-raised hover:text-foreground border border-transparent',
                )}
              >
                <Icon size={16} />
                {subject.label}
              </button>
            );
          })}
        </div>
      </GlassCard>

      {/* ── Topic tree ────────────────────────────────────── */}
      <GlassCard className="flex-1 p-4">
        <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">Topics</h3>

        {topicsLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 size={20} className="animate-spin text-primary" />
          </div>
        ) : strands.length === 0 ? (
          <p className="py-6 text-center text-xs text-faint">
            No topics available yet for this subject.
          </p>
        ) : (
          <div className="flex flex-col gap-0.5">
            {strands.map((strand) => {
              const isOpen = openStrands.has(strand.id);

              return (
                <div key={strand.id}>
                  <button
                    onClick={() => toggleStrand(strand.id)}
                    type="button"
                    className="flex w-full items-center gap-2 rounded-md py-2 text-left transition-colors hover:text-foreground"
                  >
                    <ChevronRight
                      size={13}
                      className={cn(
                        'text-muted transition-transform duration-200',
                        isOpen && 'rotate-90 text-primary',
                      )}
                    />
                    <span
                      className={cn(
                        'text-sm font-medium',
                        isOpen ? 'text-foreground' : 'text-muted',
                      )}
                    >
                      {strand.label}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="ml-2 flex flex-col gap-0.5 border-l border-border pl-4 pt-0.5 pb-1.5">
                      {strand.subStrands.map((sub) => {
                        const isActiveSub = sub.id === activeSubStrandId;

                        return (
                          <button
                            key={sub.id}
                            onClick={() => onTopicSelect(sub, strand)}
                            type="button"
                            className={cn(
                              'relative py-1.5 text-left text-sm transition-colors',
                              isActiveSub
                                ? 'font-semibold text-primary'
                                : 'text-muted hover:text-foreground',
                            )}
                          >
                            {isActiveSub && (
                              <span className="absolute -left-4 top-1/2 h-px w-2.5 bg-primary" />
                            )}
                            {sub.label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </GlassCard>
    </aside>
  );
}
