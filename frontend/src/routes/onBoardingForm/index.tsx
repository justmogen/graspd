import { createFileRoute, type FileRoutesByPath } from '@tanstack/react-router';
import { OnboardingForm } from '@/features/onBoardingForm/components/onBoardingForm';

export const Route = createFileRoute('/onBoardingForm/' as keyof FileRoutesByPath)({
  component: OnboardingForm,
});
