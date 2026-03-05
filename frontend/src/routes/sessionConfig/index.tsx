import { createFileRoute, type FileRoutesByPath } from '@tanstack/react-router';
import { Configurator } from '@/features/sessionConfigurator/components/configurator';

export const Route = createFileRoute('/session-config/' as keyof FileRoutesByPath)({
  component: Configurator,
});
