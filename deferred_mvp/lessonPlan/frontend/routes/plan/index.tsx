import { createFileRoute } from '@tanstack/react-router';
import { requireProfile } from '@/lib/auth-guard';
import StudyPlannerPage from '@/features/lessonPlan';

export const Route = createFileRoute('/plan/')({
  beforeLoad: requireProfile,
  component: StudyPlannerPage,
});
