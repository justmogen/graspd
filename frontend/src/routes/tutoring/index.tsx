import { createFileRoute } from '@tanstack/react-router';
import TutoringPage from '@/features/tutoring';

interface TutoringSearch {
  sessionId?: string;
  subject?: string;
}

export const Route = createFileRoute('/tutoring/')({
  validateSearch: (raw: Record<string, unknown>): TutoringSearch => ({
    sessionId: typeof raw['sessionId'] === 'string' ? raw['sessionId'] : undefined,
    subject: typeof raw['subject'] === 'string' ? raw['subject'] : undefined,
  }),
  component: TutoringPage,
});
