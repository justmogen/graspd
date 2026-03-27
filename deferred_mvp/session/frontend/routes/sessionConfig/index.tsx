import { createFileRoute } from '@tanstack/react-router';

import { Configurator } from '@/features/sessionConfigurator/components/configurator';
import { requireProfile } from '@/lib/auth-guard';

export const Route = createFileRoute('/sessionConfig/')({
  beforeLoad: requireProfile,
  component: Configurator,
});
