import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/')({
  beforeLoad: () => {
    // TODO: check auth state — redirect to /dashboard if already logged in
    // eslint-disable-next-line @typescript-eslint/only-throw-error
    throw redirect({ to: '/auth' });
  },
});
