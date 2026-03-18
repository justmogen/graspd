const STUDIO_ACTIONS = [
  {
    id: 'audio',
    label: 'Audio Overview',
    icon: 'graphic_eq',
    bg: 'bg-indigo-50',
    color: 'text-indigo-500',
  },
  {
    id: 'flashcards',
    label: 'Flashcards',
    icon: 'style',
    bg: 'bg-purple-50',
    color: 'text-purple-600',
  },
  { id: 'quiz', label: 'Quiz', icon: 'quiz', bg: 'bg-orange-50', color: 'text-orange-600' },
  {
    id: 'infographic',
    label: 'Infographic',
    icon: 'bar_chart',
    bg: 'bg-teal-50',
    color: 'text-teal-600',
  },
] as const;

export type StudioActionId = (typeof STUDIO_ACTIONS)[number]['id'];

interface StudioPanelProps {
  isOpen?: boolean;
  onToggle?: () => void;
  onAction?: (action: StudioActionId) => void;
  onAddNote?: () => void;
}

export function StudioPanel({
  isOpen = true,
  onToggle,
  onAction: _onAction,
  onAddNote: _onAddNote,
}: StudioPanelProps) {
  if (!isOpen) {
    return (
      <aside className="hidden md:flex w-10 bg-white rounded-2xl flex-col items-center py-4 shadow-sm border border-slate-100 shrink-0 gap-3">
        <button
          onClick={onToggle}
          className="p-1.5 text-slate-400 hover:text-slate-700 transition-colors"
          aria-label="Expand studio"
        >
          <svg
            width="18"
            height="18"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            viewBox="0 0 24 24"
          >
            <rect width="18" height="18" x="3" y="3" rx="2" />
            <path d="M15 3v18" />
          </svg>
        </button>
        <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest [writing-mode:vertical-rl] rotate-180">
          Studio
        </span>
      </aside>
    );
  }

  return (
    <aside className="flex-1 md:flex-none w-full md:w-80 bg-white rounded-2xl flex flex-col shadow-sm border border-slate-100 overflow-hidden md:shrink-0 min-h-0">
      {/* Header */}
      <div className="p-5 flex items-center justify-between border-b border-slate-50">
        <h2 className="text-xl font-semibold text-slate-900">Studio</h2>
        <button
          onClick={onToggle}
          className="hidden md:block text-slate-400 hover:text-slate-600 transition-colors"
          aria-label="Collapse studio"
        >
          <svg
            width="20"
            height="20"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            viewBox="0 0 24 24"
          >
            <rect width="18" height="18" x="3" y="3" rx="2" />
            <path d="M15 3v18" />
          </svg>
        </button>
      </div>

      {/* Action Grid */}
      <div className="p-5 grid grid-cols-2 gap-3">
        {STUDIO_ACTIONS.map(({ id, label, icon, bg, color }) => (
          <button
            key={id}
            className="group p-4 bg-slate-50 rounded-xl text-left flex flex-col gap-3 hover:bg-slate-100 transition-colors"
          >
            <div
              className={`w-8 h-8 rounded-lg ${bg} ${color} flex items-center justify-center group-hover:scale-110 transition-transform`}
            >
              <span className="material-symbols-outlined text-[18px]">{icon}</span>
            </div>
            <span className="text-xs font-semibold text-slate-700">{label}</span>
          </button>
        ))}
      </div>

      {/* Empty state / output area */}
      <div className="flex-1 border-t border-slate-50 flex flex-col items-center justify-center p-8 text-center">
        <div className="w-10 h-10 bg-slate-50 rounded-lg flex items-center justify-center mb-4 text-indigo-500">
          <svg
            width="24"
            height="24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            viewBox="0 0 24 24"
          >
            <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
          </svg>
        </div>
        <p className="text-sm font-medium text-slate-900 mb-1">Studio output will be saved here.</p>
        <p className="text-xs text-slate-400 leading-relaxed mb-6">
          After adding sources, click to add Audio Overview, Study Guide, Mind Map, and more!
        </p>
      </div>
    </aside>
  );
}
