import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import { cn } from '@/lib/cn';
import { Check, ChevronDown, Sparkles, Target, Compass } from 'lucide-react';
import type { RagTaxonomySubject } from '../types';

interface ConversationEntrancePanelProps {
  studentName: string | null;
  contextEnabled: boolean;
  subjectId: string;
  activeTopicId: string | null;
  activeSubStrandId: string | null;
  inputDockHeight: number;
  subjects: RagTaxonomySubject[];
  onToggleContext: () => void;
  onSelectSubject: (subjectId: string) => void;
  onSelectTopic: (
    subStrandId: string,
    subStrandLabel: string,
    topicId: string | null,
    topicLabel: string | null,
  ) => void;
  onSend: (msg: string) => void;
}

interface SelectOption {
  value: string;
  label: string;
  description?: string;
}

interface ContextSelectProps {
  id: string;
  label: string;
  value: string;
  placeholder: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  disabled?: boolean;
}

function ContextSelect({
  id,
  label,
  value,
  placeholder,
  options,
  onChange,
  disabled = false,
}: ContextSelectProps) {
  const [open, setOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const rootRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const selectedIndex = options.findIndex((option) => option.value === value);

  const closeMenu = () => {
    setOpen(false);
    setHighlightedIndex(-1);
  };

  const openMenu = () => {
    setOpen(true);
    setHighlightedIndex(selectedIndex >= 0 ? selectedIndex : 0);
  };

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        closeMenu();
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeMenu();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  useEffect(() => {
    if (!open || highlightedIndex < 0) return;
    optionRefs.current[highlightedIndex]?.scrollIntoView({ block: 'nearest' });
  }, [open, highlightedIndex]);

  const selectByIndex = (index: number) => {
    const option = options[index];
    if (!option) return;
    onChange(option.value);
    closeMenu();
  };

  const moveHighlight = (direction: 1 | -1) => {
    if (!open) {
      openMenu();
      return;
    }

    setHighlightedIndex((prev) => {
      const length = options.length;
      if (length === 0) return -1;
      if (prev < 0) return 0;
      return (prev + direction + length) % length;
    });
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLElement>) => {
    if (disabled) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      moveHighlight(1);
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      moveHighlight(-1);
      return;
    }

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }

      const targetIndex = highlightedIndex >= 0 ? highlightedIndex : selectedIndex;
      if (targetIndex >= 0) {
        selectByIndex(targetIndex);
      }
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      closeMenu();
    }
  };

  const selectedOption = options.find((option) => option.value === value) ?? null;

  return (
    <div ref={rootRef} className="flex flex-col gap-2 text-left">
      <label
        htmlFor={id}
        className="ml-1 text-[11px] font-bold uppercase tracking-widest text-muted"
      >
        {label}
      </label>

      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-listbox`}
        aria-activedescendant={
          open && highlightedIndex >= 0 ? `${id}-option-${highlightedIndex}` : undefined
        }
        onClick={() => {
          if (!disabled) {
            if (open) {
              closeMenu();
            } else {
              openMenu();
            }
          }
        }}
        onKeyDown={handleKeyDown}
        className={cn(
          'group flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left transition-all',
          'bg-surface text-foreground shadow-sm',
          'hover:border-primary/35 hover:bg-raised',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30',
          open ? 'border-primary/45 ring-2 ring-primary/20' : 'border-border/80',
          disabled && 'cursor-not-allowed opacity-60 hover:border-border/80 hover:bg-surface',
        )}
      >
        <span
          className={cn(
            'min-w-0 truncate text-[14px] font-medium',
            !selectedOption && 'text-muted',
          )}
        >
          {selectedOption?.label ?? placeholder}
        </span>
        <ChevronDown
          className={cn('h-4 w-4 shrink-0 text-muted transition-transform', open && 'rotate-180')}
        />
      </button>

      {open && !disabled && (
        <div
          id={`${id}-listbox`}
          role="listbox"
          tabIndex={-1}
          onKeyDown={handleKeyDown}
          className="z-30 mt-1 max-h-64 overflow-auto rounded-2xl border border-border bg-surface p-1.5 shadow-soft animate-slide-down"
        >
          {options.map((option, optionIndex) => {
            const selected = option.value === value;
            const highlighted = optionIndex === highlightedIndex;
            return (
              <button
                key={option.value || `empty-${option.label}`}
                id={`${id}-option-${optionIndex}`}
                type="button"
                role="option"
                aria-selected={selected}
                ref={(node) => {
                  optionRefs.current[optionIndex] = node;
                }}
                onMouseEnter={() => setHighlightedIndex(optionIndex)}
                onClick={() => {
                  onChange(option.value);
                  closeMenu();
                }}
                className={cn(
                  'flex w-full items-start justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors',
                  selected
                    ? 'bg-primary/10 text-foreground'
                    : highlighted
                      ? 'bg-raised text-foreground'
                      : 'text-foreground hover:bg-raised active:bg-primary/8',
                )}
              >
                <span className="min-w-0">
                  <span className="block truncate text-[14px] font-medium">{option.label}</span>
                  {option.description ? (
                    <span className="mt-0.5 block text-xs text-muted">{option.description}</span>
                  ) : null}
                </span>

                {selected ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" /> : null}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function ConversationEntrancePanel({
  studentName,
  contextEnabled,
  subjectId,
  activeTopicId,
  inputDockHeight,
  subjects,
  onToggleContext,
  onSelectSubject,
  onSelectTopic,
  onSend,
}: ConversationEntrancePanelProps) {
  const activeSubject = subjects.find((subject) => subject.id === subjectId) ?? subjects[0];
  const activeTopic = activeSubject?.topics.find((topic) => topic.id === activeTopicId) ?? null;

  const subjectOptions = useMemo<SelectOption[]>(
    () => subjects.map((subject) => ({ value: subject.id, label: subject.name })),
    [subjects],
  );

  const topicOptions = useMemo<SelectOption[]>(() => {
    if (!activeSubject) return [{ value: '', label: 'All topics (broader)' }];

    const dynamicTopics = activeSubject.topics.map((topic) => ({
      value: topic.id,
      label: topic.name,
    }));

    return [{ value: '', label: 'All topics (broader)' }, ...dynamicTopics];
  }, [activeSubject]);

  const starterPrompts = [
    {
      title: 'Build Understanding',
      desc: activeTopicId
        ? `Learn ${activeTopic?.name ?? 'this topic'} step by step.`
        : 'Start learning about a new topic.',
      icon: Sparkles,
      iconClass: 'bg-accent-blue-muted text-accent-blue',
      prompt: activeTopicId
        ? `I want to learn about ${activeTopic?.name ?? 'this'} and really understand it.`
        : `Help me understand a topic in ${activeSubject?.name ?? 'my subject'}.`,
    },
    {
      title: 'Practice & Check',
      desc: activeTopicId
        ? `Work through problems in ${activeTopic?.name ?? 'this topic'}.`
        : 'Test what you already know.',
      icon: Target,
      iconClass: 'bg-accent-coral text-white',
      prompt: activeTopicId
        ? `Let me work through problems in ${activeTopic?.name ?? 'this'} and get feedback.`
        : `Give me a practice problem to work on.`,
    },
    {
      title: 'Explore & Connect',
      desc: contextEnabled
        ? `See how topics relate in ${activeSubject?.name ?? 'this subject'}.`
        : 'Discover connections between concepts.',
      icon: Compass,
      iconClass: 'bg-primary-muted text-primary',
      prompt: contextEnabled
        ? `How does ${activeTopic?.name ?? 'this concept'} connect to the real world in Kenya?`
        : `Show me how these concepts relate to each other and to everyday life.`,
    },
  ];

  return (
    <div
      className="absolute inset-x-0 top-0 z-10 bg-background overflow-y-auto overflow-x-hidden"
      style={{ bottom: Math.max(inputDockHeight, 144) }}
    >
      <div className="max-w-3xl w-full mx-auto px-5 py-10 sm:px-8 sm:py-12">
        <div className="text-center mb-10">
          <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-foreground tracking-tight mb-4">
            Welcome to your Studio {studentName ? `, ${studentName}` : ''}
          </h2>
          <p className="text-muted text-sm sm:text-base max-w-md mx-auto leading-relaxed">
            Set your focus below or pick a learning path to get started.
          </p>
        </div>

        {/* Configuration Panel */}
        <div className="glass-card mb-10 sm:mb-12 flex w-full max-w-2xl flex-col items-center gap-6 p-6 shadow-sm mx-auto">
          <div className="flex items-center gap-3 w-full justify-between pb-6 border-b border-border/60">
            <div className="flex flex-col text-left">
              <span className="text-sm font-semibold text-foreground tracking-tight">
                Specific Context
              </span>
              <span className="text-xs text-muted">
                Use selected subject & topic for intelligent answers
              </span>
            </div>
            <button
              type="button"
              onClick={onToggleContext}
              className={cn(
                'w-12 h-6 rounded-full relative flex items-center px-1 transition-all duration-300 ease-out cursor-pointer shrink-0',
                contextEnabled
                  ? 'bg-primary shadow-sm shadow-primary/20'
                  : 'bg-raised border border-border/80',
              )}
            >
              <div
                className={cn(
                  'w-4 h-4 bg-white rounded-full transition-all duration-300 shadow-sm',
                  contextEnabled ? 'ml-auto' : 'ml-0 bg-muted',
                )}
              />
            </button>
          </div>

          {contextEnabled ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 w-full">
              <ContextSelect
                id="subject-select"
                label="Subject"
                value={activeSubject?.id ?? ''}
                placeholder="Choose subject"
                options={subjectOptions}
                onChange={(nextSubjectId) => {
                  onSelectSubject(nextSubjectId);
                  onSelectTopic('', '', null, null);
                }}
              />

              <ContextSelect
                id="topic-select"
                label="Topic"
                value={activeTopic?.id ?? ''}
                placeholder="Choose topic"
                options={topicOptions}
                disabled={!activeSubject}
                onChange={(nextTopicId) => {
                  if (!nextTopicId) {
                    onSelectTopic('', '', null, null);
                    return;
                  }

                  const selectedTopic = activeSubject?.topics.find(
                    (topic) => topic.id === nextTopicId,
                  );
                  if (selectedTopic) {
                    onSelectTopic('', '', selectedTopic.id, selectedTopic.name);
                  }
                }}
              />
            </div>
          ) : (
            <div className="text-sm text-foreground/80 w-full text-center py-4 bg-surface/50 border border-border/60 rounded-2xl font-medium tracking-tight">
              General Mode Active. Ready for any topic.
            </div>
          )}
        </div>

        <div className="flex gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-2 md:grid md:grid-cols-3 md:gap-4 md:overflow-visible md:snap-none">
          {starterPrompts.map((card, idx) => {
            const Icon = card.icon;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => onSend(card.prompt)}
                className="glass-card group min-w-62.5 sm:min-w-70 md:min-w-0 snap-start md:snap-none flex flex-col p-6 text-left transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5 active:scale-[0.98] cursor-pointer"
              >
                <div
                  className={cn(
                    'w-10 h-10 rounded-xl flex items-center justify-center mb-4 transition-transform duration-300 group-hover:scale-110 shadow-sm',
                    card.iconClass,
                  )}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-semibold text-foreground mb-2 text-[15px] leading-snug">
                  {card.title}
                </h3>
                <p className="text-sm text-muted leading-relaxed">{card.desc}</p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export { ConversationEntrancePanel as SessionEntrancePanel };
