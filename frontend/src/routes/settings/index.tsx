import { createFileRoute } from '@tanstack/react-router';

import { SettingsPage } from '@/features/settings';
import { requireProfile } from '@/lib/auth-guard';

export const Route = createFileRoute('/settings/')({
  beforeLoad: requireProfile,
  component: SettingsPage,
});
