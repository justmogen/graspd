import React from 'react';
import type { DocumentStatus } from '../../../stores/uploadStore';

// ─── Types ───────────────────────────────────────────────────────────────────

interface QueueItem {
  id: string;
  name: string;
  status: DocumentStatus;
  /** Progress 0-100 — only shown for 'processing' items */
  progress?: number;
  /** Extra detail shown on completion */
  detail?: string;
}

interface ProcessingQueueProps {
  /** Pass your actual queue array once wired to a real data source */
  items?: QueueItem[];
}

// ─── Placeholder data (replace with real Supabase subscription) ───────────────

const PLACEHOLDER_ITEMS: QueueItem[] = [
  { id: '1', name: 'Algebra_Notes.pdf',  status: 'processing', progress: 62 },
  { id: '2', name: 'History_T2.docx',    status: 'completed',  detail: '124 QA pairs' },
  { id: '3', name: 'Science_Ch3.pdf',    status: 'pending' },
];

// ─── Sub-components ──────────────────────────────────────────────────────────

function ProcessingItem({ item }: { item: QueueItem }) {
  if (item.status === 'completed') {
    return (
      <div className="bg-accent-green-muted/30 border border-accent-green/20 rounded-lg p-4 flex items-center gap-3">
        <span className="material-symbols-outlined text-accent-green">check_circle</span>
        <div>
          <p className="text-sm font-medium text-foreground">{item.name}</p>
          <p className="text-[10px] text-accent-green uppercase font-bold tracking-widest">
            Completed{item.detail ? ` · ${item.detail}` : ''}
          </p>
        </div>
      </div>
    );
  }

  if (item.status === 'failed') {
    return (
      <div className="bg-error-muted border border-error/20 rounded-lg p-4 flex items-center gap-3">
        <span className="material-symbols-outlined text-error">error</span>
        <div>
          <p className="text-sm font-medium text-foreground">{item.name}</p>
          <p className="text-[10px] text-error uppercase font-bold tracking-widest">Failed</p>
        </div>
      </div>
    );
  }

  const isPending = item.status === 'pending';
  const progress = item.progress ?? 0;

  return (
    <div className="bg-sunken border border-border rounded-lg p-4">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-primary-muted flex items-center justify-center rounded text-primary shrink-0">
            <span className="material-symbols-outlined text-[20px]">description</span>
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-foreground truncate max-w-48">{item.name}</p>
            <p className="text-[10px] text-primary uppercase font-bold tracking-widest">
              {isPending ? 'Queued' : 'Embedding...'}
            </p>
          </div>
        </div>
        {!isPending && <span className="text-xs font-mono text-muted shrink-0">{progress}%</span>}
      </div>
      {!isPending && (
        <div className="w-full bg-border rounded-full h-1.5 overflow-hidden">
          {/* CSS custom property drives the dynamic width — avoids inline style lint warning */}
          <div
            className="bg-primary h-full transition-all duration-500 w-(--progress)"
            // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
            {...({ style: { '--progress': `${progress}%` } } as React.HTMLAttributes<HTMLDivElement>)}
          />
        </div>
      )}
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function ProcessingQueue({ items = PLACEHOLDER_ITEMS }: ProcessingQueueProps) {
  const activeCount = items.filter((i) => i.status === 'processing').length;

  return (
    <div className="bg-surface border border-border rounded-xl p-6 shadow-soft">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-base font-semibold text-foreground">Processing Queue</h2>
        {activeCount > 0 && (
          <span className="text-xs font-medium text-accent-blue bg-accent-blue-muted px-2 py-0.5 rounded-full">
            {activeCount} Active
          </span>
        )}
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-muted text-center py-6">No documents in queue.</p>
      ) : (
        <div className="space-y-3">
          {items.map((item) => <ProcessingItem key={item.id} item={item} />)}
        </div>
      )}
    </div>
  );
}