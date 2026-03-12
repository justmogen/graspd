import { createFileRoute } from '@tanstack/react-router';
import { requireProfile } from '@/lib/auth-guard';
import DashboardPage from '@/features/dashboard';

export const Route = createFileRoute('/dashboard/')({
  beforeLoad: requireProfile,
  component: DashboardPage,
});
