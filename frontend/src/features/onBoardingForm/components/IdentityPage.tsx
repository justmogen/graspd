// Collects first/last name and school name, validates and advances the store step.

import { ArrowRight, Info } from 'lucide-react';

import { useOnboarding } from '../store/useOnboardingStore';
import { SchoolAutocomplete } from './ui/schoolAutoComplete';
import { TextField } from './ui/textField';
import { Button } from '@/components/ui/button';

export function IdentityPage() {
  const identity = useOnboarding((s) => s.identity);
  const setIdentity = useOnboarding((s) => s.setIdentity);
  const setStep = useOnboarding((s) => s.setStep);

  const isValid = identity.firstName.trim().length > 0 && identity.schoolName.trim().length > 0;

  return (
    <div className="flex flex-col gap-8">
      {/* Title section — centered, no gradient */}
      <div className="text-center">
        <h1 className="mb-3 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
          Welcome to Graspd
        </h1>
        <p className="mx-auto max-w-2xl text-base leading-relaxed text-muted">
          Let&apos;s personalise your experience. Tell us a little about yourself and your school.
        </p>
      </div>

      {/* Form — centered column */}
      <div className="mx-auto flex w-full max-w-xl flex-col gap-5">
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-2">
          <TextField
            label="First Name"
            placeholder="Alex"
            autoComplete="given-name"
            value={identity.firstName}
            onChange={(e) => setIdentity({ firstName: e.target.value })}
          />
          <TextField
            label="Last Name"
            optional
            placeholder="Thompson"
            autoComplete="family-name"
            value={identity.lastName}
            onChange={(e) => setIdentity({ lastName: e.target.value })}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="school-search-input" className="text-sm font-semibold text-foreground">
            School Name
          </label>
          <SchoolAutocomplete
            value={identity.schoolName}
            onChange={(v) => setIdentity({ schoolName: v })}
          />
          <p className="px-1 text-xs text-faint">
            Start typing to search, or enter your school&apos;s full name if it isn&apos;t in the
            list.
          </p>
        </div>
      </div>

      {/* Info disclaimer */}
      <div className="mx-auto flex w-full max-w-xl items-start gap-3 rounded-xl border border-primary/15 bg-primary-muted px-5 py-4">
        <Info size={16} className="mt-0.5 shrink-0 text-primary" />
        <p className="text-sm leading-relaxed text-muted">
          Your information helps us match your curriculum and personalise AI&#8209;generated
          content. You can update these details later in Settings.
        </p>
      </div>

      {/* CTA */}
      <div className="mx-auto w-full max-w-xl">
        <Button
          type="button"
          variant="primary"
          disabled={!isValid}
          onClick={() => setStep('grade')}
          className="h-12 w-full items-center justify-center gap-2 text-sm font-semibold"
        >
          Continue
          <ArrowRight size={16} />
        </Button>
      </div>
    </div>
  );
}
