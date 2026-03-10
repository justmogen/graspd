import { createFileRoute } from '@tanstack/react-router';
import TutoringPage from '@/features/tutoring';

interface TutoringSearch {
  sessionId?: string;
  subject?: string;
  mode?: string;
}

import { requireProfile } from '@/lib/auth-guard';

export const Route = createFileRoute('/tutoring/')({
  beforeLoad: requireProfile,
  validateSearch: (raw: Record<string, unknown>): TutoringSearch => ({
    sessionId: typeof raw['sessionId'] === 'string' ? raw['sessionId'] : undefined,
    subject: typeof raw['subject'] === 'string' ? raw['subject'] : undefined,
    mode: typeof raw['mode'] === 'string' ? raw['mode'] : undefined,
  }),
  component: TutoringPage,
});
