import { memo, useMemo, type HTMLAttributes } from 'react';
import type { Document, DocumentStatus } from '../types/upload-contracts';

const PIPELINE_PROGRESS: Record<Document['pipelineStep'], number> = {
  uploading: 5,
  queued: 0,
  parsing: 20,
  chunked: 40,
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

interface ProcessingItemProps {
  doc: Document;
  onRetry: (documentId: string) => void;
  onDelete: (documentId: string) => void;
  onInspect: (documentId: string) => void;
  isRetrying: boolean;
  isDeleting: boolean;
  isSelected: boolean;
}

const ProcessingItem = memo(function ProcessingItem({
  doc,
  onRetry,
  onDelete,
  onInspect,
  isRetrying,
  isDeleting,
  isSelected,
}: ProcessingItemProps) {
  const { status, progress, label } = useMemo(() => {
    const itemStatus = toDisplayStatus(doc.pipelineStep);
    const itemProgress = PIPELINE_PROGRESS[doc.pipelineStep] ?? 0;
    const itemLabel = doc.title ?? doc.filePath.split('/').pop() ?? doc.id;

    return {
      status: itemStatus,
      progress: itemProgress,
      label: itemLabel,
    };
  }, [doc]);

  if (status === 'completed') {
    return (
      <div
        className={`rounded-lg p-4 flex items-center justify-between gap-3 border ${
          isSelected
            ? 'bg-accent-green-muted/40 border-accent-green/40'
            : 'bg-accent-green-muted/30 border-accent-green/20'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="material-symbols-outlined text-accent-green">check_circle</span>
          <div className="min-w-0">
            <p className="text-sm font-medium text-foreground truncate max-w-52">{label}</p>
            <p className="text-[10px] text-accent-green uppercase font-bold tracking-widest">
              Completed{doc.chunkCount ? ` · ${doc.chunkCount} chunks` : ''}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onInspect(doc.id)}
          className="text-xs px-2.5 py-1 rounded-md border border-accent-green/30 text-accent-green hover:bg-accent-green/10"
        >
          View
        </button>
      </div>
    );
  }

  if (status === 'failed') {
    return (
      <div
        className={`rounded-lg p-4 border ${
          isSelected ? 'bg-error-muted/70 border-error/40' : 'bg-error-muted border-error/20'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <span className="material-symbols-outlined text-error mt-0.5">error</span>
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground truncate max-w-52">{label}</p>
              <p className="text-[10px] text-error uppercase font-bold tracking-widest">Failed</p>
              {doc.errorMessage && (
                <p className="text-xs text-error/90 mt-1 line-clamp-2">{doc.errorMessage}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onInspect(doc.id)}
            className="text-xs px-2.5 py-1 rounded-md border border-error/30 text-error hover:bg-error/10"
          >
            Details
          </button>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onRetry(doc.id)}
            disabled={isRetrying}
            className="text-xs px-3 py-1.5 rounded-md border border-primary/40 text-primary hover:bg-primary-muted disabled:opacity-50"
          >
            {isRetrying ? 'Retrying...' : 'Retry'}
          </button>
          <button
            type="button"
            onClick={() => onDelete(doc.id)}
            disabled={isDeleting}
            className="text-xs px-3 py-1.5 rounded-md border border-error/40 text-error hover:bg-error/10 disabled:opacity-50"
          >
            {isDeleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>
    );
  }

  const isPending = status === 'pending';

  return (
    <div
      className={`rounded-lg p-4 border ${
        isSelected ? 'bg-sunken border-primary/40' : 'bg-sunken border-border'
      }`}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 bg-primary-muted flex items-center justify-center rounded text-primary shrink-0">
            <span className="material-symbols-outlined text-[20px]">description</span>
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-foreground truncate max-w-52">{label}</p>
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
            } as HTMLAttributes<HTMLDivElement>)}
          />
        </div>
      )}

      <div className="mt-3 flex justify-end">
        <button
          type="button"
          onClick={() => onInspect(doc.id)}
          className="text-xs px-2.5 py-1 rounded-md border border-border text-muted hover:text-foreground hover:bg-surface"
        >
          Details
        </button>
      </div>
    </div>
  );
});

interface ProcessingQueueProps {
  documents: Document[];
  isPending: boolean;
  isError: boolean;
  activeCount: number;
  canPreviousPage: boolean;
  canNextPage: boolean;
  onPreviousPage: () => void;
  onNextPage: () => void;
  onRetryDocument: (documentId: string) => void;
  onDeleteDocument: (documentId: string) => void;
  onSelectDocument: (documentId: string) => void;
  selectedDocumentId: string | null;
  retryingDocumentId: string | null;
  deletingDocumentId: string | null;
}

export function ProcessingQueue({
  documents,
  isPending,
  isError,
  activeCount,
  canPreviousPage,
  canNextPage,
  onPreviousPage,
  onNextPage,
  onRetryDocument,
  onDeleteDocument,
  onSelectDocument,
  selectedDocumentId,
  retryingDocumentId,
  deletingDocumentId,
}: ProcessingQueueProps) {
  const docs = useMemo(() => {
    return [...documents]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 10);
  }, [documents]);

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
        <>
          <div className="space-y-3">
            {docs.map((doc) => (
              <ProcessingItem
                key={doc.id}
                doc={doc}
                onRetry={onRetryDocument}
                onDelete={onDeleteDocument}
                onInspect={onSelectDocument}
                isRetrying={retryingDocumentId === doc.id}
                isDeleting={deletingDocumentId === doc.id}
                isSelected={selectedDocumentId === doc.id}
              />
            ))}
          </div>
          <div className="mt-4 flex items-center justify-end gap-2 border-t border-border pt-4">
            <button
              type="button"
              onClick={onPreviousPage}
              disabled={!canPreviousPage}
              className="px-3 py-1.5 text-xs rounded-md border border-border text-muted hover:text-foreground hover:bg-sunken disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <button
              type="button"
              onClick={onNextPage}
              disabled={!canNextPage}
              className="px-3 py-1.5 text-xs rounded-md border border-border text-muted hover:text-foreground hover:bg-sunken disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </>
      )}
    </div>
  );
}
