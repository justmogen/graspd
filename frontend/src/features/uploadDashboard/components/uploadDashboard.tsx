import { useState } from 'react';
import { ProfileAvatar } from '@/features/profile';
import { StatCard } from './statCard';
import { FileDropzone } from './fileDropZone';
import { ProcessingQueue } from './processingQueue';
import { Select } from './select';
import { StorageStatus } from './storageStatus';
import { type UploadMetadata } from '../api/upload.api';
import { useIngestDocument, useRetryDocument } from '../hooks/useUploadMutations';
import { useDocuments } from '../hooks/useDocuments';
import {
  GRADE_OPTIONS,
  SUBJECT_OPTIONS,
  CONTENT_TYPE_OPTIONS,
  type GradeValue,
  type SubjectValue,
  type ContentTypeValue,
} from '../constants';

// ─── Component ─────────────────────────────────────────────────────────────────

export function UploadDashboard() {
  // Form state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [grade, setGrade] = useState<GradeValue>(7);
  const [subject, setSubject] = useState<SubjectValue>('mathematics');
  const [contentType, setContentType] = useState<ContentTypeValue>('notes');

  // Queries — stat card data auto-refreshes every 5 s
  const { data: docsData } = useDocuments();
  const totalDocs = docsData?.count ?? '—';
  const activeQueue = (docsData?.documents ?? []).filter(
    (d) => d.pipelineStep !== 'done' && d.pipelineStep !== 'failed',
  ).length;
  const totalChunks = (docsData?.documents ?? []).reduce((sum, d) => sum + (d.chunkCount ?? 0), 0);

  // Mutations — loading/success/error state is owned by TanStack Query
  const ingestMutation = useIngestDocument();
  const retryMutation = useRetryDocument();

  const isUploading = ingestMutation.isPending;
  const isRetrying = retryMutation.isPending;
  // Persist the last uploaded doc id from mutation data so retry button stays visible
  const lastDocId = ingestMutation.data?.id ?? null;

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleFileSelect = (file: File | null) => {
    setSelectedFile(file);
    // Clear previous feedback when a new file is chosen
    if (ingestMutation.isError) ingestMutation.reset();
    retryMutation.reset();
  };

  const handleClear = () => {
    setSelectedFile(null);
    ingestMutation.reset();
    retryMutation.reset();
  };

  const handleIngest = () => {
    if (!selectedFile) return;
    const metadata: UploadMetadata = { grade, subject, contentType };
    ingestMutation.mutate(
      { file: selectedFile, metadata },
      { onSuccess: () => setSelectedFile(null) },
    );
  };

  const handlePipelineRetry = () => {
    if (!lastDocId) return;
    retryMutation.mutate(lastDocId);
  };

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <main className="flex-1 flex flex-col min-h-screen bg-background">
      <div className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-border bg-background/95 px-8 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium text-muted">Admin Portal</span>
          <div className="flex items-center gap-2 px-3 py-1 bg-accent-green-muted rounded-full border border-accent-green/20">
            <span className="w-2 h-2 rounded-full bg-accent-green animate-pulse" />
            <span className="text-[10px] uppercase tracking-wider font-bold text-accent-green">
              Pipeline Active
            </span>
          </div>
        </div>
        <ProfileAvatar />
      </div>

      <div className="p-8 space-y-8 max-w-7xl mx-auto w-full">
        {/* ── Stats ── */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Total Docs"
            value={String(totalDocs)}
            icon="description"
            color="primary"
          />
          <StatCard
            title="Vector Chunks"
            value={totalChunks > 0 ? totalChunks.toLocaleString() : '—'}
            icon="dataset"
            color="amber"
          />
          <StatCard title="QA Pairs" value="—" icon="psychology" color="green" />
          <StatCard
            title="Parse Queue"
            value={String(activeQueue)}
            subValue={activeQueue === 1 ? '1 Active' : `${activeQueue} Active`}
            icon="queue"
            color="blue"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* ── Upload Form ── */}
          <section className="lg:col-span-7 space-y-6">
            <div className="bg-surface border border-border rounded-xl p-8 shadow-soft">
              <div className="mb-8">
                <h2 className="text-xl font-semibold text-foreground">
                  Upload Curriculum Document
                </h2>
                <p className="text-sm text-muted mt-1">
                  Files will be automatically chunked and embedded for AI retrieval.
                </p>
              </div>

              {/* Metadata Selectors */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
                <Select
                  label="Grade Level"
                  options={GRADE_OPTIONS}
                  value={grade}
                  onChange={(val) => setGrade(Number(val) as GradeValue)}
                />
                <Select
                  label="Subject Area"
                  options={SUBJECT_OPTIONS}
                  value={subject}
                  onChange={(val) => setSubject(val as SubjectValue)}
                />
                <Select
                  label="Content Type"
                  options={CONTENT_TYPE_OPTIONS}
                  value={contentType}
                  onChange={(val) => setContentType(val as ContentTypeValue)}
                />
              </div>

              {/* Drop Zone */}
              <FileDropzone onFileSelect={handleFileSelect} selectedFile={selectedFile} />

              {/* Inline feedback banners */}
              {ingestMutation.isError && (
                <div className="mt-4 p-3 bg-error-muted border border-error/20 rounded-lg flex items-center gap-2 text-error text-sm">
                  <span className="material-symbols-outlined text-sm">error</span>
                  {ingestMutation.error.message}
                </div>
              )}
              {ingestMutation.isSuccess && (
                <div className="mt-4 p-3 bg-accent-green-muted border border-accent-green/20 rounded-lg flex items-center gap-2 text-accent-green text-sm">
                  <span className="material-symbols-outlined text-sm">check_circle</span>
                  Ingestion started — the AI pipeline is now processing your document.
                </div>
              )}

              {/* Pipeline retry feedback (only after successful upload) */}
              {retryMutation.isSuccess && (
                <div className="mt-2 p-3 bg-accent-blue-muted border border-accent-blue/20 rounded-lg flex items-center gap-2 text-accent-blue text-sm">
                  <span className="material-symbols-outlined text-sm">refresh</span>
                  {retryMutation.data.message}
                </div>
              )}
              {retryMutation.isError && (
                <div className="mt-2 p-3 bg-error-muted border border-error/20 rounded-lg flex items-center gap-2 text-error text-sm">
                  <span className="material-symbols-outlined text-sm">error</span>
                  {retryMutation.error.message}
                </div>
              )}

              {/* Actions */}
              <div className="mt-8 flex justify-end gap-3 border-t border-border pt-6">
                <button
                  type="button"
                  disabled={isUploading || isRetrying}
                  onClick={handleClear}
                  className="px-6 py-2.5 rounded-md border border-border hover:bg-sunken transition-colors font-medium text-sm disabled:opacity-50"
                >
                  Clear
                </button>

                {/* Retry upload button shown when last attempt failed */}
                {ingestMutation.isError && selectedFile && (
                  <button
                    type="button"
                    disabled={isUploading}
                    onClick={() => {
                      handleIngest();
                    }}
                    className="px-6 py-2.5 rounded-md border border-primary/40 text-primary hover:bg-primary-muted transition-all font-medium text-sm flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <span className="material-symbols-outlined text-sm">refresh</span>
                    Retry Upload
                  </button>
                )}

                {/* Pipeline retry — only visible after a successful upload */}
                {lastDocId && (
                  <button
                    type="button"
                    disabled={isRetrying || isUploading}
                    onClick={() => {
                      handlePipelineRetry();
                    }}
                    className="px-6 py-2.5 rounded-md border border-primary/40 text-primary hover:bg-primary-muted transition-all font-medium text-sm flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isRetrying ? (
                      <>
                        <span className="w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                        Retrying...
                      </>
                    ) : (
                      <>
                        <span className="material-symbols-outlined text-sm">refresh</span>
                        Retry Pipeline
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  disabled={isUploading || !selectedFile || isRetrying}
                  onClick={() => {
                    handleIngest();
                  }}
                  className="px-8 py-2.5 rounded-md bg-primary text-inverse hover:bg-primary-hover shadow-glow transition-all font-medium text-sm flex items-center gap-2 disabled:bg-muted disabled:shadow-none disabled:cursor-not-allowed"
                >
                  {isUploading ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-sm">bolt</span>
                      Ingest &amp; Map
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Live Pipeline Log (visual indicator) */}
            <div className="bg-surface rounded-xl p-6 border border-border">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xs font-bold text-foreground uppercase tracking-widest">
                  Live Pipeline Logs
                </h3>
                <div className="flex gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-border" />
                  <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                </div>
              </div>
              <div className="font-mono text-[11px] text-muted space-y-1.5 bg-sunken p-4 rounded-lg">
                <p>
                  <span className="text-primary/60">[14:02:11]</span> Worker #421 initialized
                  curriculum_parser_v3.2
                </p>
                <p>
                  <span className="text-primary/60">[14:02:15]</span> PDF stream opened:{' '}
                  {selectedFile?.name ?? 'idle'}
                </p>
              </div>
            </div>
          </section>

          {/* ── Sidebar ── */}
          <aside className="lg:col-span-5 space-y-6">
            <ProcessingQueue />
            <StorageStatus limit={20} used={8.4} />
          </aside>
        </div>
      </div>
    </main>
  );
}
