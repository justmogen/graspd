import { createFileRoute } from '@tanstack/react-router';
import Pricing from '@/components/shared/billing/pricing-section';

export const Route = createFileRoute('/billing')({
  component: () => <Pricing />,
});
