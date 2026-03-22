import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ChangeEvent } from 'react';
import {
  useAdminDerivedSubtopics,
  useAdminSubjects,
  useAdminTopics,
  useCreateSubject,
  useCreateTopic,
} from './useAdminTaxonomy';
import { useDeleteDocument, useIngestDocument, useRetryDocument } from './useUploadMutations';
import { useDocument, useDocumentsWithCursor } from './useDocuments';
import { useUploadDashboardStore } from '../store/useUploadDashboardStore';
import {
  CONTENT_TYPE_OPTIONS,
  GRADE_OPTIONS,
  PIPELINE_FILTER_OPTIONS,
  type ContentTypeValue,
  type GradeValue,
  type PipelineFilterOption,
} from '../constants';
import type { PipelineStep } from '../types/upload-contracts';

const BYTES_PER_GB = 1024 * 1024 * 1024;
const DEFAULT_STORAGE_LIMIT_GB = 20;

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 120);
}

function toErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }
  return fallback;
}

export function useUploadDashboardController() {
  const uploadForm = useUploadDashboardStore((state) => state.uploadForm);
  const setUploadGrade = useUploadDashboardStore((state) => state.setUploadGrade);
  const setUploadSubjectId = useUploadDashboardStore((state) => state.setUploadSubjectId);
  const setUploadTopicId = useUploadDashboardStore((state) => state.setUploadTopicId);
  const setUploadContentType = useUploadDashboardStore((state) => state.setUploadContentType);
  const setUploadTitle = useUploadDashboardStore((state) => state.setUploadTitle);
  const setUploadSkipQa = useUploadDashboardStore((state) => state.setUploadSkipQa);
  const applySubjectDefault = useUploadDashboardStore((state) => state.applySubjectDefault);
  const applyTopicDefault = useUploadDashboardStore((state) => state.applyTopicDefault);
  const toUploadMetadata = useUploadDashboardStore((state) => state.toUploadMetadata);

  const documentFilters = useUploadDashboardStore((state) => state.documentFilters);
  const pagination = useUploadDashboardStore((state) => state.pagination);
  const setDocumentFilters = useUploadDashboardStore((state) => state.setDocumentFilters);
  const setNextCursor = useUploadDashboardStore((state) => state.setNextCursor);
  const goToNextPage = useUploadDashboardStore((state) => state.goToNextPage);
  const goToPreviousPage = useUploadDashboardStore((state) => state.goToPreviousPage);

  const { data: subjectsData } = useAdminSubjects();
  const subjects = useMemo(() => subjectsData ?? [], [subjectsData]);
  const createSubjectMutation = useCreateSubject();
  const createTopicMutation = useCreateTopic();

  const { data: topicsData } = useAdminTopics({
    grade: uploadForm.grade,
    subjectId: uploadForm.subjectId ?? undefined,
  });
  const topics = useMemo(() => topicsData ?? [], [topicsData]);

  const { data: derivedSubtopicsData } = useAdminDerivedSubtopics(uploadForm.topicId);
  const derivedSubtopics = useMemo(() => derivedSubtopicsData ?? [], [derivedSubtopicsData]);

  useEffect(() => {
    if (subjects.length > 0) {
      applySubjectDefault(subjects);
    }
  }, [subjects, applySubjectDefault]);

  useEffect(() => {
    if (topics.length > 0 && uploadForm.subjectId) {
      applyTopicDefault(topics);
    }
  }, [topics, uploadForm.subjectId, applyTopicDefault]);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newTopicName, setNewTopicName] = useState('');
  const [taxonomyError, setTaxonomyError] = useState<string | null>(null);
  const [taxonomyMessage, setTaxonomyMessage] = useState<string | null>(null);
  const [selectedDocumentId, setSelectedDocumentId] = useState<string | null>(null);

  const { data: docsData, isPending: isDocsPending, isError: isDocsError } = useDocumentsWithCursor(
    pagination.currentCursor,
    {
      grade: documentFilters.grade,
      subjectId: documentFilters.subjectId,
      topicId: documentFilters.topicId,
      contentType: documentFilters.contentType,
      pipelineStep: documentFilters.pipelineStep,
      limit: documentFilters.limit,
    },
  );

  const selectedDocument = useDocument(selectedDocumentId);

  const totalDocs = docsData?.count ?? '—';
  const { activeQueue, totalChunks, completedInView } = useMemo(() => {
    const docs = docsData?.documents ?? [];
    return {
      activeQueue: docs.filter((d) => d.pipelineStep !== 'done' && d.pipelineStep !== 'failed').length,
      totalChunks: docs.reduce((sum, d) => sum + (d.chunkCount ?? 0), 0),
      completedInView: docs.filter((d) => d.pipelineStep === 'done').length,
    };
  }, [docsData]);
  const storageUsedGb = (docsData?.totalBytes ?? 0) / BYTES_PER_GB;
  const storageLimitGb = DEFAULT_STORAGE_LIMIT_GB;

  useEffect(() => {
    setNextCursor(docsData?.nextCursor ?? null);
  }, [docsData?.nextCursor, setNextCursor]);

  const ingestMutation = useIngestDocument();
  const retryMutation = useRetryDocument();
  const deleteMutation = useDeleteDocument();

  const isUploading = ingestMutation.isPending;
  const isRetrying = retryMutation.isPending;
  const isDeleting = deleteMutation.isPending;
  const lastDocId = ingestMutation.data?.id ?? null;

  const handleFileSelect = useCallback(
    (file: File | null) => {
      setSelectedFile(file);
      if (ingestMutation.isError) ingestMutation.reset();
      retryMutation.reset();
      deleteMutation.reset();
    },
    [deleteMutation, ingestMutation, retryMutation],
  );

  const handleClear = useCallback(() => {
    setSelectedFile(null);
    ingestMutation.reset();
    retryMutation.reset();
    deleteMutation.reset();
  }, [deleteMutation, ingestMutation, retryMutation]);

  const handleIngest = useCallback(() => {
    if (!selectedFile) return;
    const metadata = toUploadMetadata();
    if (!metadata) return;
    ingestMutation.mutate({ file: selectedFile, metadata }, { onSuccess: () => setSelectedFile(null) });
  }, [ingestMutation, selectedFile, toUploadMetadata]);

  const handlePipelineRetry = useCallback(() => {
    if (!lastDocId) return;
    retryMutation.mutate({ documentId: lastDocId });
  }, [lastDocId, retryMutation]);

  const handleRetryDocument = useCallback(
    (documentId: string) => {
      retryMutation.mutate({ documentId }, { onSuccess: () => setSelectedDocumentId(documentId) });
    },
    [retryMutation],
  );

  const handleDeleteDocument = useCallback(
    (documentId: string) => {
      deleteMutation.mutate(documentId, {
        onSuccess: () => {
          if (selectedDocumentId === documentId) {
            setSelectedDocumentId(null);
          }
        },
      });
    },
    [deleteMutation, selectedDocumentId],
  );

  const handleSelectDocument = useCallback((documentId: string) => {
    setSelectedDocumentId(documentId);
  }, []);

  const handleGradeChange = useCallback(
    (val: string) => setUploadGrade(Number(val) as GradeValue),
    [setUploadGrade],
  );

  const handleSubjectChange = useCallback(
    (val: string) => setUploadSubjectId(val || null),
    [setUploadSubjectId],
  );

  const handleTopicChange = useCallback(
    (val: string) => setUploadTopicId(val || null),
    [setUploadTopicId],
  );

  const handleContentTypeChange = useCallback(
    (val: string) => setUploadContentType(val as ContentTypeValue),
    [setUploadContentType],
  );

  const handleTitleChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => setUploadTitle(e.target.value),
    [setUploadTitle],
  );

  const handleSkipQaChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => setUploadSkipQa(e.target.checked),
    [setUploadSkipQa],
  );

  const handleQueueStatusFilterChange = useCallback(
    (val: string) => {
      setDocumentFilters({ pipelineStep: val ? (val as PipelineStep) : undefined });
    },
    [setDocumentFilters],
  );

  const handleNewSubjectNameChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      setNewSubjectName(e.target.value);
      if (taxonomyError) setTaxonomyError(null);
    },
    [taxonomyError],
  );

  const handleNewTopicNameChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      setNewTopicName(e.target.value);
      if (taxonomyError) setTaxonomyError(null);
    },
    [taxonomyError],
  );

  const handleCreateSubject = useCallback(async () => {
    const name = newSubjectName.trim();
    if (name.length < 2) {
      setTaxonomyError('Subject name must be at least 2 characters.');
      return;
    }

    const slug = toSlug(name);
    if (slug.length < 2) {
      setTaxonomyError('Subject name must contain letters or numbers.');
      return;
    }

    try {
      setTaxonomyError(null);
      const created = await createSubjectMutation.mutateAsync({ name, slug });
      setUploadSubjectId(created.id);
      setUploadTopicId(null);
      setNewSubjectName('');
      setTaxonomyMessage(`Created subject: ${created.name}`);
    } catch (error) {
      setTaxonomyError(toErrorMessage(error, 'Failed to create subject.'));
    }
  }, [createSubjectMutation, newSubjectName, setUploadSubjectId, setUploadTopicId]);

  const handleCreateTopic = useCallback(async () => {
    const name = newTopicName.trim();
    if (!uploadForm.subjectId) {
      setTaxonomyError('Select or create a subject before creating a topic.');
      return;
    }
    if (name.length < 2) {
      setTaxonomyError('Topic name must be at least 2 characters.');
      return;
    }

    try {
      setTaxonomyError(null);
      const created = await createTopicMutation.mutateAsync({
        subjectId: uploadForm.subjectId,
        grade: uploadForm.grade,
        name,
      });
      setUploadTopicId(created.id);
      setNewTopicName('');
      setTaxonomyMessage(`Created topic: ${created.name}`);
    } catch (error) {
      setTaxonomyError(toErrorMessage(error, 'Failed to create topic.'));
    }
  }, [createTopicMutation, newTopicName, setUploadTopicId, uploadForm.grade, uploadForm.subjectId]);

  const subjectOptions = useMemo(() => subjects.map((s) => ({ label: s.name, value: s.id })), [subjects]);
  const topicOptions = useMemo(() => topics.map((t) => ({ label: t.name, value: t.id })), [topics]);
  const pipelineFilterOptions = useMemo<ReadonlyArray<PipelineFilterOption>>(
    () => PIPELINE_FILTER_OPTIONS,
    [],
  );
  const ingestFeedback = {
    isError: ingestMutation.isError,
    isSuccess: ingestMutation.isSuccess,
    errorMessage: ingestMutation.error?.message,
  };
  const retryFeedback = {
    isError: retryMutation.isError,
    isSuccess: retryMutation.isSuccess,
    message: retryMutation.data?.message,
    errorMessage: retryMutation.error?.message,
  };

  return {
    uploadForm,
    selectedFile,
    derivedSubtopics,
    isUploading,
    isRetrying,
    isDeleting,
    lastDocId,
    totalDocs,
    totalChunks,
    completedInView,
    storageUsedGb,
    storageLimitGb,
    activeQueue,
    docsData,
    isDocsPending,
    isDocsError,
    documentFilters,
    pagination,
    subjectOptions,
    topicOptions,
    gradeOptions: GRADE_OPTIONS,
    contentTypeOptions: CONTENT_TYPE_OPTIONS,
    pipelineFilterOptions,
    newSubjectName,
    newTopicName,
    taxonomyError,
    taxonomyMessage,
    isCreatingSubject: createSubjectMutation.isPending,
    isCreatingTopic: createTopicMutation.isPending,
    ingestFeedback,
    retryFeedback,
    selectedDocumentId,
    selectedDocument: selectedDocument.data ?? null,
    isDocumentDetailPending: selectedDocument.isPending,
    retryingDocumentId: retryMutation.variables?.documentId ?? null,
    deletingDocumentId: deleteMutation.variables ?? null,
    handleFileSelect,
    handleClear,
    handleIngest,
    handlePipelineRetry,
    handleRetryDocument,
    handleDeleteDocument,
    handleSelectDocument,
    handleGradeChange,
    handleSubjectChange,
    handleTopicChange,
    handleContentTypeChange,
    handleTitleChange,
    handleSkipQaChange,
    handleQueueStatusFilterChange,
    handleNewSubjectNameChange,
    handleNewTopicNameChange,
    handleCreateSubject,
    handleCreateTopic,
    goToNextPage,
    goToPreviousPage,
  };
}
