import { createFileRoute } from '@tanstack/react-router';
import { UploadDashboard } from '@/features/uploadDashboard/components/uploadDashboard';
import { requireProfile } from '@/lib/auth-guard';

export const Route = createFileRoute('/uploadDashboard/')({
  beforeLoad: requireProfile,
  component: RouteComponent,
});

function RouteComponent() {
  return <UploadDashboard />;
}
