const fs = require('fs');

const code = `import { cn } from '@/lib/cn';
import { Sparkles, Calculator, Sigma, Activity } from 'lucide-react';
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
  subjectId,
  activeTopicId,
  subjects,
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
      desc: \`Deep dive into \${activeTopic?.name ?? 'this topic'}.\`,
      icon: Activity,
      iconClass: 'bg-tertiary-fixed text-on-tertiary-fixed',
      prompt: \`Let's analyze the core concepts of \${activeTopic?.name ?? 'this topic'} step-by-step.\`
    },
    {
      title: 'Mental Model Check',
      desc: 'Validate your understanding of first principles.',
      icon: Calculator,
      iconClass: 'bg-primary-fixed text-on-primary-fixed',
      prompt: \`Test my understanding of \${activeTopic?.name ?? 'first principles'} with a scenario.\`
    },
    {
      title: 'Derivation Help',
      desc: 'Step-by-step guidance through complex problems.',
      icon: Sigma,
      iconClass: 'bg-secondary-fixed text-on-secondary-fixed',
      prompt: \`Can you guide me through a complex problem in \${activeTopic?.name ?? 'the current subject'}?\`
    },
  ];

  return (
    <div className="flex-1 overflow-y-auto px-5 sm:px-8 py-12 flex flex-col items-center justify-center">
      <div className="max-w-3xl w-full">
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-surface-container-high mb-6">
            <Sparkles className="w-10 h-10 text-primary/40" />
          </div>
          <h2 className="font-headline text-3xl font-bold text-on-surface tracking-tight mb-3">
            Welcome to your Studio {studentName ? \`, \${studentName}\` : ''}
          </h2>
          <p className="text-on-surface-variant max-w-md mx-auto leading-relaxed">
            Your curriculum is locked in. Start a deep-dive session or try one of the academic prompts below.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-16">
          {starterPrompts.map((card, idx) => {
            const Icon = card.icon;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => onSend(card.prompt)}
                className="group p-6 bg-surface-container-lowest border border-surface-container-high rounded-2xl text-left hover:border-primary/30 transition-all hover:shadow-xl hover:shadow-primary/5"
              >
                <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform", card.iconClass)}>
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-headline font-bold text-on-surface mb-1">
                  {card.title}
                </h3>
                <p className="text-xs text-on-surface-variant leading-tight">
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
`;

fs.writeFileSync('src/features/tutoring/components/session-entrance-panel.tsx', code);
