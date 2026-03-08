/**
 * SubjectSidebar
 *
 * Left panel: subject selector + topic tree fetched from API.
 * Topic tree is loaded via TanStack Query from GET /api/rag/topics.
 */

import { useState } from 'react';

import { cn } from '@/lib/cn';
import type { Strand, SubStrand } from '../types';
import { SUBJECTS } from '../types';
import { useTopics } from '../hooks/use-topics';

/* ─── Icon map (Material Symbols) ────────────────────────────── */

const SUBJECT_ICONS: Record<string, string> = {
  mathematics: 'calculate',
  integrated_science: 'science',
  english: 'menu_book',
  kiswahili: 'translate',
  social_studies: 'public',
  agriculture_and_nutrition: 'eco',
  creative_arts_and_sports: 'palette',
  pre_technical_studies: 'construction',
  cre: 'church',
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
    <aside className="hidden w-64 flex-col gap-4 overflow-y-auto pr-1 lg:flex">
      {/* ── Grade + Subject selector ──────────────────────── */}
      <div className="rounded-2xl border border-border bg-surface p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold text-foreground">Grade {grade}</h2>
          <span className="material-symbols-outlined text-base text-muted">expand_more</span>
        </div>

        <div className="flex flex-col gap-0.5">
          {SUBJECTS.map((subject) => {
            const iconName = SUBJECT_ICONS[subject.id] ?? 'calculate';
            const isActive = subject.id === activeSubjectId;

            return (
              <button
                key={subject.id}
                onClick={() => onSubjectSelect(subject.id)}
                type="button"
                className={cn(
                  'flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-all',
                  isActive
                    ? 'bg-primary/12 text-primary border border-primary/20'
                    : 'text-muted hover:bg-raised hover:text-foreground border border-transparent',
                )}
              >
                <span
                  className={cn(
                    'material-symbols-outlined text-base',
                    isActive ? 'text-primary' : 'text-muted',
                  )}
                >
                  {iconName}
                </span>
                {subject.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Topic tree ────────────────────────────────────── */}
      <div className="flex-1 rounded-2xl border border-border bg-surface p-4">
        <h3 className="mb-3 text-xs font-bold uppercase tracking-widest text-muted">Topics</h3>

        {topicsLoading ? (
          <div className="flex items-center justify-center gap-2 py-8">
            <span className="material-symbols-outlined animate-spin text-lg text-primary">
              progress_activity
            </span>
            <span className="text-xs text-muted">Loading topics...</span>
          </div>
        ) : strands.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-8 text-center">
            <span className="material-symbols-outlined text-2xl text-faint">folder_open</span>
            <p className="text-xs text-faint">No topics available yet for this subject.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-0.5">
            {strands.map((strand) => {
              const isOpen = openStrands.has(strand.id);

              return (
                <div key={strand.id}>
                  <button
                    onClick={() => toggleStrand(strand.id)}
                    type="button"
                    className="flex w-full items-center gap-2 rounded-lg py-2 text-left transition-colors hover:text-foreground"
                  >
                    <span
                      className={cn(
                        'material-symbols-outlined text-sm text-muted transition-transform duration-200',
                        isOpen && 'rotate-90 text-primary',
                      )}
                    >
                      chevron_right
                    </span>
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
      </div>
    </aside>
  );
}
