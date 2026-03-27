import { createFileRoute } from '@tanstack/react-router';
import { UploadDashboard } from '@/features/uploadDashboard/components/uploadDashboard';
import { requireAdminProfile } from '@/lib/auth-guard';

export const Route = createFileRoute('/uploadDashboard/')({
  beforeLoad: requireAdminProfile,
  component: RouteComponent,
});

function RouteComponent() {
  return <UploadDashboard />;
}
