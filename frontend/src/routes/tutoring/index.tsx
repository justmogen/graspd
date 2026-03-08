//The route needs to declare that it accepts `sessionId` and `subject` as search params so TanStack Router knows about them.

import { createFileRoute } from '@tanstack/react-router';
import TutoringPage from '@/features/tutoring';
import { z } from 'zod';

// Declare the search params this route accepts
const searchParamsSchema = z.object({
  sessionId: z.string().uuid().optional(),
  subject: z.string().optional(),
});

export const Route = createFileRoute('/tutoring/')({
  validateSearch: searchParamsSchema,
  component: TutoringPage,
});
