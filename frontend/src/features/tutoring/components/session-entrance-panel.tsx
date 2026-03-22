import { cn } from '@/lib/cn';
import { Calculator, Sigma, Activity } from 'lucide-react';
import type { RagTaxonomySubject } from '../types';

interface SessionEntrancePanelProps {
  studentName: string | null;
  contextEnabled: boolean;
  subjectId: string;
  activeTopicId: string | null;
  activeSubStrandId: string | null;
  subjects: RagTaxonomySubject[];
  onToggleContext: () => void;
  onSelectSubject: (subjectId: string) => void;
  onSelectTopic: (
    subStrandId: string,
    subStrandLabel: string,
    topicId: string,
    topicLabel: string,
  ) => void;
  onSend: (msg: string) => void;
}

export function SessionEntrancePanel({
  studentName,
  contextEnabled,
  subjectId,
  activeTopicId,
  subjects,
  onToggleContext,
  onSelectSubject,
  onSelectTopic,
  onSend,
}: SessionEntrancePanelProps) {
  const activeSubject = subjects.find((subject) => subject.id === subjectId) ?? subjects[0];
  const activeTopic =
    activeSubject?.topics.find((topic) => topic.id === activeTopicId) ??
    activeSubject?.topics[0] ??
    null;

  const starterPrompts = [
    {
      title: 'Analyze Concept',
      desc: `Deep dive into ${activeTopic?.name ?? 'this topic'}.`,
      icon: Activity,
      iconClass: 'bg-accent-coral text-white',
      prompt: `Let's analyze the core concepts of ${activeTopic?.name ?? 'this topic'} step-by-step.`,
    },
    {
      title: 'Mental Model',
      desc: 'Validate your understanding of first principles.',
      icon: Calculator,
      iconClass: 'bg-primary-muted text-primary',
      prompt: `Test my understanding of ${activeTopic?.name ?? 'first principles'} with a scenario.`,
    },
    {
      title: 'Derivation Help',
      desc: 'Step-by-step guidance through complex problems.',
      icon: Sigma,
      iconClass: 'bg-accent-blue-muted text-accent-blue',
      prompt: `Can you guide me through a complex problem in ${activeTopic?.name ?? 'the current subject'}?`,
    },
  ];

  return (
    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center p-5 sm:p-8 bg-background overflow-hidden pb-32 sm:pb-32">
      <div className="max-w-3xl w-full">
        <div className="text-center mb-10">
          <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-foreground tracking-tight mb-4">
            Welcome to your Studio {studentName ? `, ${studentName}` : ''}
          </h2>
          <p className="text-muted text-sm sm:text-base max-w-md mx-auto leading-relaxed">
            Configure your focus area or jump right into learning with the prompts below.
          </p>
        </div>

        {/* Configuration Panel */}
        <div className="glass-card mb-10 sm:mb-12 flex w-full max-w-2xl flex-col items-center gap-6 p-6 shadow-sm mx-auto">
          <div className="flex items-center gap-3 w-full justify-between pb-6 border-b border-border/60">
            <div className="flex flex-col text-left">
              <span className="text-sm font-semibold text-foreground tracking-tight">Specific Context</span>
              <span className="text-xs text-muted">Use selected subject & topic for intelligent answers</span>
            </div>
            <button 
              type="button"
              onClick={onToggleContext}
              className={cn(
                "w-12 h-6 rounded-full relative flex items-center px-1 transition-all duration-300 ease-out cursor-pointer shrink-0",
                contextEnabled ? "bg-primary shadow-sm shadow-primary/20" : "bg-raised border border-border/80"
              )}
            >
              <div 
                className={cn(
                  "w-4 h-4 bg-white rounded-full transition-all duration-300 shadow-sm",
                  contextEnabled ? "ml-auto" : "ml-0 bg-muted"
                )}
              />
            </button>
          </div>

          {contextEnabled ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 w-full">
              <div className="flex flex-col gap-2 text-left">
                <label htmlFor="subject-select" className="text-[11px] font-bold uppercase tracking-widest text-muted ml-1">
                  Subject
                </label>
                <div className="relative">
                  <select
                    id="subject-select"
                    value={activeSubject?.id || ''}
                    onChange={(e) => onSelectSubject(e.target.value)}
                    className="w-full bg-surface/50 border border-border/80 rounded-2xl px-4 py-3 text-[14px] font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 appearance-none cursor-pointer hover:bg-surface transition-colors"
                  >
                    {subjects.map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {sub.name}
                      </option>
                    ))}
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-muted/60">
                    <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2 text-left">
                <label htmlFor="topic-select" className="text-[11px] font-bold uppercase tracking-widest text-muted ml-1">
                  Topic
                </label>
                <div className="relative">
                  <select
                    id="topic-select"
                    value={activeTopic?.id || ''}
                    onChange={(e) => {
                      const selectedTopic = activeSubject?.topics.find(t => t.id === e.target.value);
                      if (selectedTopic) {
                        onSelectTopic('', '', selectedTopic.id, selectedTopic.name);
                      }
                    }}
                    className="w-full bg-surface/50 border border-border/80 rounded-2xl px-4 py-3 text-[14px] font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 appearance-none cursor-pointer hover:bg-surface transition-colors"
                  >
                    {activeSubject?.topics.map((topic) => (
                      <option key={topic.id} value={topic.id}>
                        {topic.name}
                      </option>
                    ))}
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-muted/60">
                    <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
                  </div>
                </div>
              </div>
            </div>
          ) : (
             <div className="text-sm text-foreground/80 w-full text-center py-4 bg-surface/50 border border-border/60 rounded-2xl font-medium tracking-tight">
               General Mode Active. Ready for any topic.
             </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {starterPrompts.map((card, idx) => {
            const Icon = card.icon;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => onSend(card.prompt)}
                className="glass-card group flex flex-col p-6 text-left transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5 active:scale-[0.98]"
              >
                <div className={cn("w-11 h-11 rounded-2xl flex items-center justify-center mb-4 transition-transform duration-300 group-hover:scale-110 shadow-sm", card.iconClass)}>
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-display font-bold text-foreground mb-1.5 text-sm sm:text-[15px]">
                  {card.title}
                </h3>
                <p className="text-[13px] text-muted leading-relaxed line-clamp-2">
                  {card.desc}
                </p>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  );
}
