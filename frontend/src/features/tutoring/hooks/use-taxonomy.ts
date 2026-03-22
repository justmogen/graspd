import { useQuery } from '@tanstack/react-query';

import * as ragApi from '@/features/rag/api/rag.api';
import { ragKeys } from './use-topics';

export function useTaxonomy(grade: number) {
  return useQuery({
    queryKey: ragKeys.taxonomy(grade),
    queryFn: () => ragApi.getTaxonomy(grade),
    staleTime: 30_000,
    enabled: !!grade,
  });
}
