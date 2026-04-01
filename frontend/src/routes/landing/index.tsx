import { createFileRoute } from '@tanstack/react-router';
import GraspdLanding from '@/features/landingPage/pages/GraspdLanding';

export const Route = createFileRoute('/landing/')({
  component: GraspdLanding,
});
