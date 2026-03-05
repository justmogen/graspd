import { createFileRoute } from '@tanstack/react-router';
import TutoringPage from '@/features/tutoring';

export const Route = createFileRoute('/tutoring/')({
  component: TutoringPage,
});
