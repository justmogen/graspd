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
  BookOpen,
  Languages,
  Globe2,
  Leaf,
  Palette,
  Wrench,
  Building,
  Loader2,
  FolderOpen,
  ChevronRight,
} from 'lucide-react';

import { cn } from '@/lib/cn';
import { type Strand, type SubStrand, SUBJECTS } from '../types';
import { useTopics } from '../hooks/use-topics';

const ICON_MAP: Record<string, React.ElementType> = {
  calculate: Calculator,
  science: FlaskConical,
  menu_book: BookOpen,
  translate: Languages,
  public: Globe2,
  eco: Leaf,
  palette: Palette,
  construction: Wrench,
  church: Building,
  mosque: Building,
  temple_hindu: Building,
};

/* ─── Label helpers ────────────────────────────────────── */

/**
 * Split a numbered CBC label into its ordinal prefix and title.
 * "1.1 Importance of Studying CRE" → { number: "1.1", title: "Importance of Studying CRE" }
 * "Creation" (no number) → { number: null, title: "Creation" }
 */
function parseLabel(label: string): { number: string | null; title: string } {
  // Strip trailing lesson count
  const clean = label.replace(/\s*\(\d+\s+lessons?\)/i, '').trim();

  // Try X.X format
  const m = clean.match(/^(\d+\.\d+)\s+(.+)$/);
  if (m) return { number: m[1], title: m[2].trim() };

  // Try X.0 format
  const m2 = clean.match(/^(\d+\.0)\s+(.+)$/);
  if (m2) return { number: m2[1], title: m2[2].trim() };

  return { number: null, title: clean };
}

/* ─── Types ───────────────────────────────────────────── */

interface SubjectSidebarProps {
  activeSubjectId: string;
  activeSubStrandId: string | null;
  grade: number;
  onSubjectSelect: (subjectId: string) => void;
  onTopicSelect: (subStrand: SubStrand, strand: Strand) => void;
  className?: string;
}

/* ─── Component ──────────────────────────────────────── */

export function SubjectSidebar({
  activeSubjectId,
  activeSubStrandId,
  grade,
  onSubjectSelect,
  onTopicSelect,
  className,
}: SubjectSidebarProps) {
  const [openStrandsBySubject, setOpenStrandsBySubject] = useState<Record<string, string[]>>({});

  const { data: topicsData, isLoading: topicsLoading } = useTopics(grade, activeSubjectId);

  const strands = topicsData?.strands ?? [];

  const openIdsForSubject = openStrandsBySubject[activeSubjectId] ?? [];
  const fallbackOpenId = strands[0]?.id;
  const openStrands = new Set(
    openIdsForSubject.length > 0 ? openIdsForSubject : fallbackOpenId ? [fallbackOpenId] : [],
  );

  const toggleStrand = (strandId: string) => {
    setOpenStrandsBySubject((prev) => {
      const current = prev[activeSubjectId] ?? (fallbackOpenId ? [fallbackOpenId] : []);
      const next = new Set(current);
      if (next.has(strandId)) next.delete(strandId);
      else next.add(strandId);
      return { ...prev, [activeSubjectId]: Array.from(next) };
    });
  };

  return (
    <aside
      className={cn(
        'hidden lg:flex w-full lg:w-[280px] shrink-0 flex-col gap-8 overflow-y-auto custom-scrollbar h-full bg-background px-4 py-8',
        className,
      )}
    >
      {/* ── Grade + Subject selector ──────────────────── */}
      <div className="flex flex-col shrink-0">
        <div className="mb-4 px-2 flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-widest text-muted">
            Grade {grade} Subjects
          </h2>
        </div>

        <div className="flex flex-col gap-1">
          {SUBJECTS.map((subject) => {
            const isActive = subject.id === activeSubjectId;
            const Icon = ICON_MAP[subject.icon] || BookOpen;

            return (
              <button
                key={subject.id}
                onClick={() => onSubjectSelect(subject.id)}
                type="button"
                className={cn(
                  'group flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition-all duration-200',
                  isActive
                    ? 'bg-primary/10 text-primary font-semibold'
                    : 'text-muted hover:bg-surface hover:text-foreground border border-transparent',
                )}
              >
                <div
                  className={cn(
                    'flex h-8 w-8 items-center justify-center rounded-xl transition-colors',
                    isActive
                      ? 'bg-primary/20 text-primary'
                      : 'bg-transparent text-muted group-hover:bg-surface group-hover:text-foreground group-hover:shadow-sm',
                  )}
                >
                  <Icon size={16} strokeWidth={2.5} />
                </div>
                {subject.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Topic tree ──────────────────────────────── */}
      <div className="flex flex-col shrink-0">
        <div className="mb-4 px-2 flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-widest text-muted">Topics</h3>
        </div>

        {topicsLoading ? (
          <div className="flex items-center justify-start gap-2 px-2 py-4">
            <Loader2 className="animate-spin text-primary" size={16} />
            <span className="text-xs text-muted font-medium">Loading topics...</span>
          </div>
        ) : strands.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-surface">
              <FolderOpen size={20} className="text-muted" strokeWidth={2} />
            </div>
            <p className="text-xs text-faint font-medium">No topics available.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-0.5">
            {strands.map((strand) => {
              const isOpen = openStrands.has(strand.id);
              const strandParsed = parseLabel(strand.label);

              return (
                <div key={strand.id}>
                  {/* Strand header — click to expand/collapse */}
                  <button
                    onClick={() => toggleStrand(strand.id)}
                    type="button"
                    className={cn(
                      'flex w-full items-center gap-2.5 rounded-xl py-2.5 px-2 text-left transition-all duration-200',
                      isOpen
                        ? 'text-foreground bg-raised/50'
                        : 'text-muted hover:text-foreground hover:bg-raised/30',
                    )}
                  >
                    <ChevronRight
                      size={16}
                      strokeWidth={2.5}
                      className={cn(
                        'shrink-0 transition-transform duration-200',
                        isOpen ? 'rotate-90 text-primary' : 'text-muted/60',
                      )}
                    />

                    <span className="flex min-w-0 flex-1 items-baseline gap-1.5">
                      {strandParsed.number && (
                        <span
                          className={cn(
                            'shrink-0 text-xs font-bold tabular-nums',
                            isOpen ? 'text-primary' : 'text-muted',
                          )}
                        >
                          {strandParsed.number}
                        </span>
                      )}
                      <span className="truncate text-sm font-semibold">{strandParsed.title}</span>
                    </span>
                  </button>

                  {/* Sub-strands list */}
                  {isOpen && (
                    <div className="ml-2 mb-1 flex flex-col border-l border-border pl-4">
                      {strand.subStrands.map((sub) => {
                        const isActiveSub = sub.id === activeSubStrandId;
                        const subParsed = parseLabel(sub.label);

                        return (
                          <button
                            key={sub.id}
                            onClick={() => onTopicSelect(sub, strand)}
                            type="button"
                            className={cn(
                              'group relative flex items-baseline gap-1.5 py-1.5 text-left transition-colors',
                              isActiveSub ? 'text-primary' : 'text-muted hover:text-foreground',
                            )}
                          >
                            {/* Active indicator bar */}
                            {isActiveSub && (
                              <span className="absolute -left-4 top-1/2 h-px w-3 bg-primary" />
                            )}

                            {subParsed.number && (
                              <span
                                className={cn(
                                  'shrink-0 text-xs tabular-nums min-w-5',
                                  isActiveSub
                                    ? 'font-bold text-primary'
                                    : 'text-faint group-hover:text-muted',
                                )}
                              >
                                {subParsed.number}
                              </span>
                            )}
                            <span
                              className={cn(
                                'text-sm leading-snug',
                                isActiveSub ? 'font-semibold' : 'font-normal',
                              )}
                            >
                              {subParsed.title}
                            </span>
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
