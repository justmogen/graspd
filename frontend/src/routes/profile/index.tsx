import { createFileRoute } from '@tanstack/react-router';

import { ProfilePage } from '@/features/profile';
import { requireProfile } from '@/lib/auth-guard';

export const Route = createFileRoute('/profile/')({
  beforeLoad: requireProfile,
  component: ProfilePage,
});
