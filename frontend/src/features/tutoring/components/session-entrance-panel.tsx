import { useMemo } from 'react';
import { cn } from '@/lib/cn';
import { Sparkles, Target, Compass } from 'lucide-react';
import { Select } from '@/components/ui/select';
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
              <Select
                label="Subject"
                value={activeSubject?.id ?? ''}
                options={subjectOptions}
                onChange={(nextSubjectId: string) => {
                  onSelectSubject(nextSubjectId);
                  onSelectTopic('', '', null, null);
                }}
              />

              <Select
                label="Topic"
                value={activeTopic?.id ?? ''}
                options={topicOptions}
                disabled={!activeSubject}
                onChange={(nextTopicId: string) => {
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
