import type React from 'react';
import type { Document, DocumentStatus } from '../api/upload.api';
import { useDocuments } from '../hooks/useDocuments';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const PIPELINE_PROGRESS: Record<string, number> = {
  uploading: 5,
  queued: 0,
  parsing: 20,
  chunked: 40,
  captioning: 55,
  embedding: 70,
  qa_generating: 85,
  done: 100,
  failed: 0,
};

function toDisplayStatus(step: Document['pipelineStep']): DocumentStatus {
  if (step === 'done') return 'completed';
  if (step === 'failed') return 'failed';
  if (step === 'queued') return 'pending';
  return 'processing';
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function ProcessingItem({ doc }: { doc: Document }) {
  const status = toDisplayStatus(doc.pipelineStep);
  const progress = PIPELINE_PROGRESS[doc.pipelineStep] ?? 0;
  const label = doc.title ?? doc.filePath.split('/').pop() ?? doc.id;

  if (status === 'completed') {
    return (
      <div className="bg-accent-green-muted/30 border border-accent-green/20 rounded-lg p-4 flex items-center gap-3">
        <span className="material-symbols-outlined text-accent-green">check_circle</span>
        <div>
          <p className="text-sm font-medium text-foreground truncate max-w-48">{label}</p>
          <p className="text-[10px] text-accent-green uppercase font-bold tracking-widest">
            Completed{doc.chunkCount ? ` · ${doc.chunkCount} chunks` : ''}
          </p>
        </div>
      </div>
    );
  }

  if (status === 'failed') {
    return (
      <div className="bg-error-muted border border-error/20 rounded-lg p-4 flex items-center gap-3">
        <span className="material-symbols-outlined text-error">error</span>
        <div>
          <p className="text-sm font-medium text-foreground truncate max-w-48">{label}</p>
          <p className="text-[10px] text-error uppercase font-bold tracking-widest">Failed</p>
        </div>
      </div>
    );
  }

  const isPending = status === 'pending';

  return (
    <div className="bg-sunken border border-border rounded-lg p-4">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-primary-muted flex items-center justify-center rounded text-primary shrink-0">
            <span className="material-symbols-outlined text-[20px]">description</span>
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-foreground truncate max-w-48">{label}</p>
            <p className="text-[10px] text-primary uppercase font-bold tracking-widest">
              {isPending ? 'Queued' : doc.pipelineStep.replace('_', ' ')}
            </p>
          </div>
        </div>
        {!isPending && <span className="text-xs font-mono text-muted shrink-0">{progress}%</span>}
      </div>
      {!isPending && (
        <div className="w-full bg-border rounded-full h-1.5 overflow-hidden">
          <div
            className="bg-primary h-full transition-all duration-500 w-(--progress)"
            {...({
              style: { '--progress': `${progress}%` },
            } as React.HTMLAttributes<HTMLDivElement>)}
          />
        </div>
      )}
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function ProcessingQueue() {
  // Fetch most recent 10 docs; auto-polls every 5 s via useDocuments default
  const { data, isPending, isError } = useDocuments({ limit: 10 });

  const docs = data?.documents ?? [];
  const activeCount = docs.filter(
    (d) => d.pipelineStep !== 'done' && d.pipelineStep !== 'failed',
  ).length;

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

      {isPending ? (
        <div className="flex items-center justify-center py-8 gap-2 text-muted text-sm">
          <span className="w-4 h-4 border-2 border-muted/30 border-t-muted rounded-full animate-spin" />
          Loading documents…
        </div>
      ) : isError ? (
        <p className="text-sm text-error text-center py-6">Failed to load documents.</p>
      ) : docs.length === 0 ? (
        <p className="text-sm text-muted text-center py-6">No documents in queue.</p>
      ) : (
        <div className="space-y-3">
          {docs.map((doc) => (
            <ProcessingItem key={doc.id} doc={doc} />
          ))}
        </div>
      )}
    </div>
  );
}
