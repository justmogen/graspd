import { create } from 'zustand';

import type {
  ContentType,
  ListDocumentsParams,
  PipelineStep,
  Subject,
  Topic,
  UploadMetadata,
} from '../types/upload-contracts';

interface UploadDashboardState {
  uploadForm: {
    grade: number;
    subjectId: string | null;
    topicId: string | null;
    contentType: ContentType;
    title: string;
    skipQa: boolean;
  };

  documentFilters: {
    grade?: number;
    subjectId?: string;
    topicId?: string;
    contentType?: ContentType;
    pipelineStep?: PipelineStep;
    limit: number;
    cursor?: string;
  };

  pagination: {
    currentCursor: string | null;
    nextCursor: string | null;
    history: string[];
  };

  setUploadGrade: (grade: number) => void;
  setUploadSubjectId: (subjectId: string | null) => void;
  setUploadTopicId: (topicId: string | null) => void;
  setUploadContentType: (contentType: ContentType) => void;
  setUploadTitle: (title: string) => void;
  setUploadSkipQa: (skipQa: boolean) => void;
  applySubjectDefault: (subjects: Subject[]) => void;
  applyTopicDefault: (topics: Topic[]) => void;
  toUploadMetadata: () => UploadMetadata | null;

  setDocumentFilters: (patch: Partial<UploadDashboardState['documentFilters']>) => void;
  resetDocumentFilters: () => void;
  toDocumentListParams: () => ListDocumentsParams;

  setNextCursor: (cursor: string | null) => void;
  goToNextPage: () => void;
  goToPreviousPage: () => void;
  resetPagination: () => void;
}

const DEFAULT_CONTENT_TYPE: ContentType = 'notes';

export const useUploadDashboardStore = create<UploadDashboardState>((set, get) => ({
  uploadForm: {
    grade: 7,
    subjectId: null,
    topicId: null,
    contentType: DEFAULT_CONTENT_TYPE,
    title: '',
    skipQa: false,
  },

  documentFilters: {
    limit: 50,
  },

  pagination: {
    currentCursor: null,
    nextCursor: null,
    history: [],
  },

  setUploadGrade: (grade) =>
    set((state) => ({
      uploadForm: {
        ...state.uploadForm,
        grade,
        topicId: null,
      },
    })),

  setUploadSubjectId: (subjectId) =>
    set((state) => ({
      uploadForm: {
        ...state.uploadForm,
        subjectId,
        topicId: null,
      },
    })),

  setUploadTopicId: (topicId) =>
    set((state) => ({
      uploadForm: {
        ...state.uploadForm,
        topicId,
      },
    })),

  setUploadContentType: (contentType) =>
    set((state) => ({
      uploadForm: {
        ...state.uploadForm,
        contentType,
      },
    })),

  setUploadTitle: (title) =>
    set((state) => ({
      uploadForm: {
        ...state.uploadForm,
        title,
      },
    })),

  setUploadSkipQa: (skipQa) =>
    set((state) => ({
      uploadForm: {
        ...state.uploadForm,
        skipQa,
      },
    })),

  applySubjectDefault: (subjects) => {
    const current = get().uploadForm.subjectId;
    if (current) return;
    const firstActive = subjects.find((s) => s.isActive) ?? subjects[0];
    if (!firstActive) return;
    set((state) => ({
      uploadForm: {
        ...state.uploadForm,
        subjectId: firstActive.id,
      },
    }));
  },

  applyTopicDefault: (topics) => {
    const current = get().uploadForm.topicId;
    if (current) return;
    const firstActive = topics.find((t) => t.isActive) ?? topics[0];
    if (!firstActive) return;
    set((state) => ({
      uploadForm: {
        ...state.uploadForm,
        topicId: firstActive.id,
      },
    }));
  },

  toUploadMetadata: () => {
    const { uploadForm } = get();
    if (!uploadForm.subjectId || !uploadForm.topicId) return null;

    return {
      grade: uploadForm.grade,
      subjectId: uploadForm.subjectId,
      topicId: uploadForm.topicId,
      contentType: uploadForm.contentType,
      title: uploadForm.title.trim() || undefined,
      skipQa: uploadForm.skipQa,
    };
  },

  setDocumentFilters: (patch) =>
    set((state) => ({
      documentFilters: {
        ...state.documentFilters,
        ...patch,
      },
      pagination: {
        currentCursor: null,
        nextCursor: null,
        history: [],
      },
    })),

  resetDocumentFilters: () =>
    set({
      documentFilters: { limit: 50 },
      pagination: {
        currentCursor: null,
        nextCursor: null,
        history: [],
      },
    }),

  toDocumentListParams: () => {
    const { documentFilters, pagination } = get();
    return {
      ...documentFilters,
      cursor: pagination.currentCursor ?? undefined,
    };
  },

  setNextCursor: (cursor) =>
    set((state) => ({
      pagination: {
        ...state.pagination,
        nextCursor: cursor,
      },
    })),

  goToNextPage: () =>
    set((state) => {
      const { currentCursor, nextCursor, history } = state.pagination;
      if (!nextCursor) return state;

      return {
        pagination: {
          currentCursor: nextCursor,
          nextCursor: null,
          history: currentCursor ? [...history, currentCursor] : history,
        },
      };
    }),

  goToPreviousPage: () =>
    set((state) => {
      if (state.pagination.history.length === 0) {
        return {
          pagination: {
            currentCursor: null,
            nextCursor: null,
            history: [],
          },
        };
      }

      const history = [...state.pagination.history];
      const previousCursor = history.pop() ?? null;

      return {
        pagination: {
          currentCursor: previousCursor,
          nextCursor: null,
          history,
        },
      };
    }),

  resetPagination: () =>
    set({
      pagination: {
        currentCursor: null,
        nextCursor: null,
        history: [],
      },
    }),
}));
