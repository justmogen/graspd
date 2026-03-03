import { createFileRoute, type FileRoutesByPath } from '@tanstack/react-router' 
import { SessionConfiguratorProvider } from '@/features/sessionConfigurator/components/sessionConfigContext'
import { Configurator } from '@/features/sessionConfigurator/components/configurator'

export const Route = createFileRoute('/session-config/' as keyof FileRoutesByPath)({
  component: SessionConfigLayout,
})

function SessionConfigLayout() {
  return (
    <SessionConfiguratorProvider>
      <Configurator />
    </SessionConfiguratorProvider>
  )
}