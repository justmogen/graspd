/**
 * Fetches CBC strand-level metadata from the backend for the currently
 * active strand in the tutoring session.
 *
 * Data includes: Core Competencies, Values, PCIs, Suggested Assessment Rubric.
 * This is the real curriculum content that replaces the LearningPathSidebar demo.
 *
 * Only fires when a strand is actually selected (strandLabel !== null).
 * Results are cached for 10 min — strand content is static curriculum data.
 */

import { useQuery } from '@tanstack/react-query';

import api from '@/lib/api-client';

// Inline type to avoid Pylance cross-feature resolution issues
interface StrandSection {
  heading: string | null;
  content: string;
}

export interface StrandContextResult {
  strand: string;
  grade: number;
  subject: string;
  sections: StrandSection[];
}

export const strandContextKeys = {
  context: (grade: number, subject: string, strand: string) =>
    ['rag', 'strand-context', grade, subject, strand] as const,
};

export function useStrandContext(grade: number, subject: string, strandLabel: string | null) {
  return useQuery({
    queryKey: strandContextKeys.context(grade, subject, strandLabel ?? ''),
    queryFn: async (): Promise<StrandContextResult> => {
      const { data } = await api.get<StrandContextResult>('/rag/strand-context', {
        params: { grade, subject, strand: strandLabel! },
      });
      return data;
    },
    // Only fetch when a strand is selected — subject-level sessions skip this
    enabled: !!subject && !!strandLabel,
    // Curriculum data is static — cache for 10 minutes
    staleTime: 10 * 60 * 1000,
    // Don't refetch on window focus for static content
    refetchOnWindowFocus: false,
  });
}
