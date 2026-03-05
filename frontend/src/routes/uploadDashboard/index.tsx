import { createFileRoute } from '@tanstack/react-router'
import { UploadDashboard } from '@/features/uploadDashboard/components/uploadDashboard'

export const Route = createFileRoute('/uploadDashboard/')({
  component: RouteComponent,
})

function RouteComponent() {
  return <UploadDashboard />
}
