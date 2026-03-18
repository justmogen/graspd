import { useState } from 'react';
import type { WorkspaceSource } from './types';

interface SourcesSidebarProps {
  sources: WorkspaceSource[];
  isOpen?: boolean;
  isLoading?: boolean;
  onToggle?: () => void;
  onAddSource?: () => void;
  onToggleSource?: (sourceId: string, isSelected: boolean) => void;
  onRemoveSource?: (sourceId: string) => void;
}

const SOURCE_ICON: Record<WorkspaceSource['type'], { icon: string; bg: string; color: string }> = {
  pdf: { icon: 'picture_as_pdf', bg: 'bg-red-50', color: 'text-red-600' },
  article: { icon: 'article', bg: 'bg-blue-50', color: 'text-blue-600' },
  code: { icon: 'code', bg: 'bg-slate-100', color: 'text-slate-600' },
  other: { icon: 'description', bg: 'bg-amber-50', color: 'text-amber-600' },
};

export function SourcesSidebar({
  sources,
  isOpen = true,
  isLoading = false,
  onToggle,
  onAddSource,
  onToggleSource,
  onRemoveSource,
}: SourcesSidebarProps) {
  const [query, setQuery] = useState('');

  const filtered = query.trim()
    ? sources.filter((s) => s.name.toLowerCase().includes(query.toLowerCase()))
    : sources;

  if (!isOpen) {
    return (
      <aside className="hidden md:flex w-10 bg-white rounded-2xl flex-col items-center py-4 shadow-sm border border-slate-100 shrink-0 gap-3">
        <button
          onClick={onToggle}
          className="p-1.5 text-slate-400 hover:text-slate-700 transition-colors"
          aria-label="Expand sources"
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
            <path d="M9 3v18" />
          </svg>
        </button>
        <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest [writing-mode:vertical-rl] rotate-180">
          Sources
        </span>
      </aside>
    );
  }

  return (
    <aside className="flex-1 md:flex-none w-full md:w-80 bg-white rounded-2xl flex flex-col shadow-sm border border-slate-100 md:shrink-0 min-h-0">
      {/* Header */}
      <div className="p-5 flex items-center justify-between border-b border-slate-50">
        <h2 className="text-xl font-semibold text-slate-900">Sources</h2>
        <button
          onClick={onToggle}
          className="hidden md:block text-slate-400 hover:text-slate-600 transition-colors"
          aria-label="Collapse sources"
        >
          <svg
            width="20"
            height="20"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            viewBox="0 0 24 24"
          >
            <rect width="18" height="18" x="3" y="3" rx="2" />
            <path d="M9 3v18" />
          </svg>
        </button>
      </div>

      {/* Actions */}
      <div className="p-5 space-y-4">
        <button
          onClick={onAddSource}
          disabled={isLoading}
          className={`w-full bg-indigo-500 text-white font-semibold py-3 px-4 rounded-xl flex items-center justify-center gap-2 transition-colors ${isLoading ? 'opacity-60 cursor-not-allowed' : 'hover:bg-indigo-600'}`}
        >
          {isLoading ? (
            <>
              <span className="material-symbols-outlined text-[18px] animate-spin">
                progress_activity
              </span>
              Uploading…
            </>
          ) : (
            <>
              <svg
                width="18"
                height="18"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                viewBox="0 0 24 24"
              >
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              Add Source
            </>
          )}
        </button>

        <div className="relative">
          <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-slate-400">
            <svg
              width="16"
              height="16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              viewBox="0 0 24 24"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
          </div>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search sources…"
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-indigo-500/20 placeholder:text-slate-400 transition-all"
          />
        </div>
      </div>

      {/* List or empty state */}
      <div className="flex-1 overflow-y-auto px-3 pb-4">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center px-4">
            <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mb-4">
              <svg
                width="24"
                height="24"
                fill="none"
                stroke="#94A3B8"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                viewBox="0 0 24 24"
              >
                <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
                <line x1="10" y1="9" x2="8" y2="9" />
              </svg>
            </div>
            <p className="text-sm font-medium text-slate-900 mb-1">
              Saved sources will appear here
            </p>
            <p className="text-xs text-slate-400 leading-relaxed">
              Click <strong>Add Source</strong> above to add PDFs and text.
            </p>
          </div>
        ) : (
          <div className="space-y-1 mt-1">
            {filtered.map((source) => {
              const { icon, bg, color } = SOURCE_ICON[source.type];
              return (
                <div
                  key={source.id}
                  className="flex items-center gap-3 p-2 rounded-xl hover:bg-slate-50 cursor-pointer group"
                >
                  <input
                    type="checkbox"
                    aria-label={`Toggle ${source.name}`}
                    checked={source.isSelected}
                    onChange={(e) => onToggleSource?.(source.id, e.target.checked)}
                    className="rounded border-slate-300 text-indigo-500 focus:ring-indigo-500/30 w-4 h-4 cursor-pointer shrink-0"
                  />
                  <div
                    className={`w-8 h-8 rounded-lg ${bg} ${color} flex items-center justify-center shrink-0`}
                  >
                    <span className="material-symbols-outlined text-[18px]">{icon}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-slate-800 truncate">{source.name}</p>
                    <p className="text-xs text-slate-400">{getTimeAgo(source.addedAt)}</p>
                  </div>
                  <button
                    onClick={() => onRemoveSource?.(source.id)}
                    className="p-1 rounded-lg opacity-0 group-hover:opacity-100 hover:bg-red-50 text-red-500 transition-all shrink-0"
                    aria-label={`Remove ${source.name}`}
                  >
                    <span className="material-symbols-outlined text-[16px]">close</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}

function getTimeAgo(dateString: string): string {
  const diffMs = Date.now() - new Date(dateString).getTime();
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return days < 7 ? `${days}d ago` : new Date(dateString).toLocaleDateString();
}
