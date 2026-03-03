import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/')({
  beforeLoad: () => {
    // TODO: check auth state and redirect to /dashboard if logged in
    throw redirect({ to: '/auth' })
  },
})
