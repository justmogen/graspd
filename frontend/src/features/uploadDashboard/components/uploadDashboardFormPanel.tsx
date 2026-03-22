import type { ChangeEvent } from 'react';
import { FileDropzone } from './fileDropZone';
import { Select } from './select';

interface Option {
  label: string;
  value: string | number;
}

interface UploadDashboardFormPanelProps {
  gradeOptions: readonly Option[];
  subjectOptions: Option[];
  topicOptions: Option[];
  contentTypeOptions: readonly Option[];
  newSubjectName: string;
  newTopicName: string;
  taxonomyError: string | null;
  taxonomyMessage: string | null;
  isCreatingSubject: boolean;
  isCreatingTopic: boolean;
  uploadForm: {
    grade: number;
    subjectId: string | null;
    topicId: string | null;
    contentType: string;
    title: string;
    skipQa: boolean;
  };
  derivedSubtopics: Array<{ id: string; name: string }>;
  selectedFile: File | null;
  isUploading: boolean;
  isRetrying: boolean;
  lastDocId: string | null;
  ingestFeedback: {
    isError: boolean;
    isSuccess: boolean;
    errorMessage?: string;
  };
  retryFeedback: {
    isError: boolean;
    isSuccess: boolean;
    message?: string;
    errorMessage?: string;
  };
  onGradeChange: (val: string) => void;
  onSubjectChange: (val: string) => void;
  onTopicChange: (val: string) => void;
  onContentTypeChange: (val: string) => void;
  onTitleChange: (e: ChangeEvent<HTMLInputElement>) => void;
  onSkipQaChange: (e: ChangeEvent<HTMLInputElement>) => void;
  onNewSubjectNameChange: (e: ChangeEvent<HTMLInputElement>) => void;
  onNewTopicNameChange: (e: ChangeEvent<HTMLInputElement>) => void;
  onFileSelect: (file: File | null) => void;
  onClear: () => void;
  onIngest: () => void;
  onPipelineRetry: () => void;
  onCreateSubject: () => Promise<void>;
  onCreateTopic: () => Promise<void>;
}

export function UploadDashboardFormPanel({
  gradeOptions,
  subjectOptions,
  topicOptions,
  contentTypeOptions,
  newSubjectName,
  newTopicName,
  taxonomyError,
  taxonomyMessage,
  isCreatingSubject,
  isCreatingTopic,
  uploadForm,
  derivedSubtopics,
  selectedFile,
  isUploading,
  isRetrying,
  lastDocId,
  ingestFeedback,
  retryFeedback,
  onGradeChange,
  onSubjectChange,
  onTopicChange,
  onContentTypeChange,
  onTitleChange,
  onSkipQaChange,
  onNewSubjectNameChange,
  onNewTopicNameChange,
  onFileSelect,
  onClear,
  onIngest,
  onPipelineRetry,
  onCreateSubject,
  onCreateTopic,
}: UploadDashboardFormPanelProps) {
  return (
    <section className="lg:col-span-7 space-y-6">
      <div className="bg-surface border border-border rounded-xl p-8 shadow-soft">
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-foreground">Upload Curriculum Document</h2>
          <p className="text-sm text-muted mt-1">
            Files will be automatically chunked and embedded for AI retrieval.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <Select label="Grade Level" options={gradeOptions} value={uploadForm.grade} onChange={onGradeChange} />
          <Select
            label="Subject Area"
            options={subjectOptions}
            value={uploadForm.subjectId ?? ''}
            onChange={onSubjectChange}
            disabled={subjectOptions.length === 0}
          />
          <Select
            label="Topic"
            options={topicOptions}
            value={uploadForm.topicId ?? ''}
            onChange={onTopicChange}
            disabled={topicOptions.length === 0 || !uploadForm.subjectId}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
          <div className="rounded-lg border border-border bg-sunken p-4 space-y-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-faint">Create Subject</p>
            <input
              type="text"
              value={newSubjectName}
              onChange={onNewSubjectNameChange}
              placeholder="e.g. Mathematics"
              className="w-full bg-surface border border-border rounded-lg px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary focus:border-primary"
            />
            <button
              type="button"
              onClick={() => {
                void onCreateSubject();
              }}
              disabled={isCreatingSubject || newSubjectName.trim().length === 0}
              className="w-full px-3 py-2 rounded-md border border-primary/40 text-primary hover:bg-primary-muted transition-all text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isCreatingSubject ? 'Creating Subject...' : 'Create Subject'}
            </button>
          </div>

          <div className="rounded-lg border border-border bg-sunken p-4 space-y-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-faint">Create Topic</p>
            <input
              type="text"
              value={newTopicName}
              onChange={onNewTopicNameChange}
              placeholder={uploadForm.subjectId ? 'e.g. Algebraic Expressions' : 'Select a subject first'}
              disabled={!uploadForm.subjectId}
              className="w-full bg-surface border border-border rounded-lg px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary focus:border-primary disabled:opacity-60 disabled:cursor-not-allowed"
            />
            <button
              type="button"
              onClick={() => {
                void onCreateTopic();
              }}
              disabled={
                !uploadForm.subjectId ||
                isCreatingTopic ||
                newTopicName.trim().length === 0
              }
              className="w-full px-3 py-2 rounded-md border border-primary/40 text-primary hover:bg-primary-muted transition-all text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isCreatingTopic ? 'Creating Topic...' : 'Create Topic'}
            </button>
          </div>
        </div>

        {taxonomyError && (
          <div className="mb-6 p-3 bg-error-muted border border-error/20 rounded-lg flex items-center gap-2 text-error text-sm">
            <span className="material-symbols-outlined text-sm">error</span>
            {taxonomyError}
          </div>
        )}

        {taxonomyMessage && !taxonomyError && (
          <div className="mb-6 p-3 bg-success/10 border border-success/30 rounded-lg flex items-center gap-2 text-success text-sm">
            <span className="material-symbols-outlined text-sm">check_circle</span>
            {taxonomyMessage}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 mb-8">
          <Select
            label="Content Type"
            options={contentTypeOptions}
            value={uploadForm.contentType}
            onChange={onContentTypeChange}
          />
          <div className="space-y-2">
            <label
              htmlFor="upload-title"
              className="text-[10px] font-bold uppercase tracking-wider text-faint"
            >
              Title Override
            </label>
            <input
              id="upload-title"
              type="text"
              value={uploadForm.title}
              onChange={onTitleChange}
              placeholder="Optional title override"
              className="w-full bg-sunken border border-border rounded-lg px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary focus:border-primary"
            />
          </div>
          <label className="inline-flex items-center gap-2 text-sm text-muted">
            <input
              type="checkbox"
              checked={uploadForm.skipQa}
              onChange={onSkipQaChange}
              className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
            />
            Skip QA generation for this upload
          </label>
        </div>

        {derivedSubtopics.length > 0 && (
          <div className="mb-8 rounded-lg border border-border bg-sunken p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-faint mb-2">
              Derived Subtopics
            </p>
            <div className="flex flex-wrap gap-2">
              {derivedSubtopics.slice(0, 8).map((subtopic) => (
                <span
                  key={subtopic.id}
                  className="rounded-full border border-border bg-surface px-2.5 py-1 text-xs text-muted"
                >
                  {subtopic.name}
                </span>
              ))}
            </div>
          </div>
        )}

        <FileDropzone onFileSelect={onFileSelect} selectedFile={selectedFile} />

        {ingestFeedback.isError && (
          <div className="mt-4 p-3 bg-error-muted border border-error/20 rounded-lg flex items-center gap-2 text-error text-sm">
            <span className="material-symbols-outlined text-sm">error</span>
            {ingestFeedback.errorMessage ?? 'Upload failed. Please try again.'}
          </div>
        )}

        {ingestFeedback.isSuccess && (
          <div className="mt-4 p-3 bg-accent-green-muted border border-accent-green/20 rounded-lg flex items-center gap-2 text-accent-green text-sm">
            <span className="material-symbols-outlined text-sm">check_circle</span>
            Ingestion started - the AI pipeline is now processing your document.
          </div>
        )}

        {retryFeedback.isSuccess && (
          <div className="mt-2 p-3 bg-accent-blue-muted border border-accent-blue/20 rounded-lg flex items-center gap-2 text-accent-blue text-sm">
            <span className="material-symbols-outlined text-sm">refresh</span>
            {retryFeedback.message}
          </div>
        )}

        {retryFeedback.isError && (
          <div className="mt-2 p-3 bg-error-muted border border-error/20 rounded-lg flex items-center gap-2 text-error text-sm">
            <span className="material-symbols-outlined text-sm">error</span>
            {retryFeedback.errorMessage ?? 'Retry failed. Please try again.'}
          </div>
        )}

        <div className="mt-8 flex justify-end gap-3 border-t border-border pt-6">
          <button
            type="button"
            disabled={isUploading || isRetrying}
            onClick={onClear}
            className="px-6 py-2.5 rounded-md border border-border hover:bg-sunken transition-colors font-medium text-sm disabled:opacity-50"
          >
            Clear
          </button>

          {ingestFeedback.isError && selectedFile && (
            <button
              type="button"
              disabled={isUploading}
              onClick={onIngest}
              className="px-6 py-2.5 rounded-md border border-primary/40 text-primary hover:bg-primary-muted transition-all font-medium text-sm flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span className="material-symbols-outlined text-sm">refresh</span>
              Retry Upload
            </button>
          )}

          {lastDocId && (
            <button
              type="button"
              disabled={isRetrying || isUploading}
              onClick={onPipelineRetry}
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
            disabled={
              isUploading ||
              !selectedFile ||
              isRetrying ||
              !uploadForm.subjectId ||
              !uploadForm.topicId
            }
            onClick={onIngest}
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

      <div className="bg-surface rounded-xl p-6 border border-border">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xs font-bold text-foreground uppercase tracking-widest">Live Pipeline Logs</h3>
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
            <span className="text-primary/60">[14:02:15]</span> PDF stream opened: {selectedFile?.name ?? 'idle'}
          </p>
        </div>
      </div>
    </section>
  );
}
