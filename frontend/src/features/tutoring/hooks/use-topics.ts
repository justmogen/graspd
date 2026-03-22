// ─── Query Keys ───────────────────────────────────────────────────────────────
// Centralised here so any hook can invalidate related keys.

export const ragKeys = {
  all: ['rag'] as const,
  taxonomy: (grade: number) => ['rag', 'taxonomy', grade] as const,
  subjects: () => ['rag', 'subjects'] as const,
  topics: (grade: number, subjectId: string) => ['rag', 'topics', grade, subjectId] as const,
};
