import { ProcessingQueue } from './processingQueue';
import { Select } from '@/components/ui/select';
import { StorageStatus } from './storageStatus';
import type { Document, DocumentDetail } from '../types/upload-contracts';

interface Option {
  label: string;
  value: string | number;
}

interface UploadDashboardSidebarPanelProps {
  filterOptions: readonly Option[];
  filterValue: string;
  onFilterChange: (value: string) => void;
  documents: Document[];
  isPending: boolean;
  isError: boolean;
  activeCount: number;
  storageUsedGb: number;
  storageLimitGb: number;
  canPreviousPage: boolean;
  canNextPage: boolean;
  onPreviousPage: () => void;
  onNextPage: () => void;
  onRetryDocument: (documentId: string) => void;
  onDeleteDocument: (documentId: string) => void;
  onSelectDocument: (documentId: string) => void;
  selectedDocumentId: string | null;
  selectedDocument: DocumentDetail | null;
  isDocumentDetailPending: boolean;
  retryingDocumentId: string | null;
  deletingDocumentId: string | null;
}

function renderDetailValue(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') return '—';
  return String(value);
}

function classifyDocumentMessage(
  pipelineStep: Document['pipelineStep'] | undefined,
  errorMessage: string | null | undefined,
): { tone: 'error' | 'info'; text: string } | null {
  if (!errorMessage) return null;

  if (pipelineStep === 'done' && errorMessage.startsWith('QA diagnostics:')) {
    return { tone: 'info', text: errorMessage };
  }

  return { tone: 'error', text: errorMessage };
}

export function UploadDashboardSidebarPanel({
  filterOptions,
  filterValue,
  onFilterChange,
  documents,
  isPending,
  isError,
  activeCount,
  storageUsedGb,
  storageLimitGb,
  canPreviousPage,
  canNextPage,
  onPreviousPage,
  onNextPage,
  onRetryDocument,
  onDeleteDocument,
  onSelectDocument,
  selectedDocumentId,
  selectedDocument,
  isDocumentDetailPending,
  retryingDocumentId,
  deletingDocumentId,
}: UploadDashboardSidebarPanelProps) {
  const messageState = classifyDocumentMessage(
    selectedDocument?.pipelineStep,
    selectedDocument?.errorMessage,
  );

  return (
    <aside className="lg:col-span-5 space-y-6 min-w-0">
      <div className="bg-surface border border-border rounded-xl p-4 shadow-soft space-y-3">
        <Select
          label="Queue Status"
          options={filterOptions}
          value={filterValue}
          onChange={onFilterChange}
        />
      </div>

      <ProcessingQueue
        documents={documents}
        isPending={isPending}
        isError={isError}
        activeCount={activeCount}
        canPreviousPage={canPreviousPage}
        canNextPage={canNextPage}
        onPreviousPage={onPreviousPage}
        onNextPage={onNextPage}
        onRetryDocument={onRetryDocument}
        onDeleteDocument={onDeleteDocument}
        onSelectDocument={onSelectDocument}
        selectedDocumentId={selectedDocumentId}
        retryingDocumentId={retryingDocumentId}
        deletingDocumentId={deletingDocumentId}
      />

      <div className="bg-surface border border-border rounded-xl p-4 shadow-soft">
        <h3 className="text-xs font-bold text-foreground uppercase tracking-widest mb-3">
          Document Detail
        </h3>

        {isDocumentDetailPending ? (
          <p className="text-sm text-muted">Loading document details…</p>
        ) : selectedDocumentId && selectedDocument ? (
          <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
            <dt className="text-faint uppercase tracking-wide">Title</dt>
            <dd className="text-foreground truncate">
              {renderDetailValue(selectedDocument.title)}
            </dd>

            <dt className="text-faint uppercase tracking-wide">Status</dt>
            <dd className="text-foreground">{selectedDocument.pipelineStep}</dd>

            <dt className="text-faint uppercase tracking-wide">Grade</dt>
            <dd className="text-foreground">{renderDetailValue(selectedDocument.grade)}</dd>

            <dt className="text-faint uppercase tracking-wide">Subject</dt>
            <dd className="text-foreground truncate">
              {renderDetailValue(selectedDocument.subject?.name ?? selectedDocument.subjectId)}
            </dd>

            <dt className="text-faint uppercase tracking-wide">Topic</dt>
            <dd className="text-foreground truncate">
              {renderDetailValue(selectedDocument.topic?.name ?? selectedDocument.topicId)}
            </dd>

            <dt className="text-faint uppercase tracking-wide">Chunks</dt>
            <dd className="text-foreground">{renderDetailValue(selectedDocument.chunkCount)}</dd>

            <dt className="text-faint uppercase tracking-wide">Size</dt>
            <dd className="text-foreground">
              {selectedDocument.fileSizeBytes
                ? `${(selectedDocument.fileSizeBytes / (1024 * 1024)).toFixed(2)} MB`
                : '—'}
            </dd>

            <dt className="text-faint uppercase tracking-wide">Updated</dt>
            <dd className="text-foreground">
              {new Date(selectedDocument.updatedAt).toLocaleString()}
            </dd>
          </dl>
        ) : (
          <p className="text-sm text-muted">Select a document from queue to inspect.</p>
        )}

        {messageState && (
          <div
            className={`mt-3 rounded-md border p-2 text-xs ${
              messageState.tone === 'info'
                ? 'border-info/30 bg-info/10 text-info'
                : 'border-error/30 bg-error-muted text-error'
            }`}
          >
            {messageState.text}
          </div>
        )}
      </div>

      <StorageStatus limit={storageLimitGb} used={storageUsedGb} />
    </aside>
  );
}
