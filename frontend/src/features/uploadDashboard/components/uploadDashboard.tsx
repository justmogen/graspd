import { ProfileAvatar } from '@/features/profile';
import { StatCard } from './statCard';
import { UploadDashboardFormPanel } from './uploadDashboardFormPanel';
import { UploadDashboardSidebarPanel } from './uploadDashboardSidebarPanel';
import { useUploadDashboardController } from '../hooks/useUploadDashboardController';

export function UploadDashboard() {
  const controller = useUploadDashboardController();

  return (
    <main className="flex-1 flex flex-col min-h-screen bg-background overflow-x-hidden">
      <div className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-border bg-background/95 px-4 sm:px-6 lg:px-8 backdrop-blur-sm">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-sm font-medium text-muted whitespace-nowrap">Admin Portal</span>
          <div className="flex items-center gap-2 px-3 py-1 bg-accent-green-muted rounded-full border border-accent-green/20 shrink-0">
            <span className="w-2 h-2 rounded-full bg-accent-green animate-pulse" />
            <span className="text-[10px] uppercase tracking-wider font-bold text-accent-green whitespace-nowrap">
              Pipeline Active
            </span>
          </div>
        </div>
        <ProfileAvatar />
      </div>

      <div className="p-4 sm:p-6 lg:p-8 space-y-8 max-w-7xl mx-auto w-full">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard
            title="Total Docs"
            value={String(controller.totalDocs)}
            icon="description"
            color="primary"
          />
          <StatCard
            title="Vector Chunks"
            value={controller.totalChunks > 0 ? controller.totalChunks.toLocaleString() : '—'}
            icon="dataset"
            color="info"
          />
          <StatCard
            title="Completed Docs"
            value={String(controller.completedInView)}
            icon="task_alt"
            color="success"
          />
          <StatCard
            title="Parse Queue"
            value={String(controller.activeQueue)}
            subValue={
              controller.activeQueue === 1 ? '1 Active' : `${controller.activeQueue} Active`
            }
            icon="queue"
            color="info"
          />
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 lg:gap-8 items-start">
          <UploadDashboardFormPanel
            gradeOptions={controller.gradeOptions}
            subjectOptions={controller.subjectOptions}
            topicOptions={controller.topicOptions}
            contentTypeOptions={controller.contentTypeOptions}
            newSubjectName={controller.newSubjectName}
            newTopicName={controller.newTopicName}
            taxonomyError={controller.taxonomyError}
            taxonomyMessage={controller.taxonomyMessage}
            isCreatingSubject={controller.isCreatingSubject}
            isCreatingTopic={controller.isCreatingTopic}
            uploadForm={controller.uploadForm}
            derivedSubtopics={controller.derivedSubtopics}
            selectedFile={controller.selectedFile}
            isUploading={controller.isUploading}
            isRetrying={controller.isRetrying}
            lastDocId={controller.lastDocId}
            ingestFeedback={controller.ingestFeedback}
            retryFeedback={controller.retryFeedback}
            onGradeChange={controller.handleGradeChange}
            onSubjectChange={controller.handleSubjectChange}
            onTopicChange={controller.handleTopicChange}
            onContentTypeChange={controller.handleContentTypeChange}
            onTitleChange={controller.handleTitleChange}
            onSkipQaChange={controller.handleSkipQaChange}
            onNewSubjectNameChange={controller.handleNewSubjectNameChange}
            onNewTopicNameChange={controller.handleNewTopicNameChange}
            onFileSelect={controller.handleFileSelect}
            onClear={controller.handleClear}
            onIngest={controller.handleIngest}
            onPipelineRetry={controller.handlePipelineRetry}
            onCreateSubject={controller.handleCreateSubject}
            onCreateTopic={controller.handleCreateTopic}
          />

          <UploadDashboardSidebarPanel
            filterOptions={controller.pipelineFilterOptions}
            filterValue={controller.documentFilters.pipelineStep ?? ''}
            onFilterChange={controller.handleQueueStatusFilterChange}
            documents={controller.docsData?.documents ?? []}
            isPending={controller.isDocsPending}
            isError={controller.isDocsError}
            activeCount={controller.activeQueue}
            storageUsedGb={controller.storageUsedGb}
            storageLimitGb={controller.storageLimitGb}
            canPreviousPage={controller.pagination.history.length > 0}
            canNextPage={Boolean(controller.pagination.nextCursor)}
            onPreviousPage={controller.goToPreviousPage}
            onNextPage={controller.goToNextPage}
            onRetryDocument={controller.handleRetryDocument}
            onDeleteDocument={controller.handleDeleteDocument}
            onSelectDocument={controller.handleSelectDocument}
            selectedDocumentId={controller.selectedDocumentId}
            selectedDocument={controller.selectedDocument}
            isDocumentDetailPending={controller.isDocumentDetailPending}
            retryingDocumentId={controller.retryingDocumentId}
            deletingDocumentId={controller.deletingDocumentId}
          />
        </div>
      </div>
    </main>
  );
}
