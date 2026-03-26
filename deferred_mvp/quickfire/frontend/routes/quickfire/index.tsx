import { createFileRoute } from '@tanstack/react-router';

import QuickfirePage from '@/features/quickfire';
import { requireProfile } from '@/lib/auth-guard';

export const Route = createFileRoute('/quickfire/')({
  beforeLoad: requireProfile,
  component: QuickfirePage,
});
