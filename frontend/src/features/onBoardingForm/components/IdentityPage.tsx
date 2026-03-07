//collects first/last name and school name from the user, validating that first name and school are non‑empty. Uses the shared TextField and SchoolAutocomplete components and advances the store step when the user hits Continue.

import { ArrowRight, User } from 'lucide-react';
import { useOnboardingStore } from '../store/useOnboardingStore';
import { SchoolAutocomplete } from './ui/schoolAutoComplete';
import { TextField } from './ui/textField';

export function IdentityPage() {
  const identity = useOnboardingStore((s) => s.identity);
  const setIdentity = useOnboardingStore((s) => s.setIdentity);
  const setStep = useOnboardingStore((s) => s.setStep);

  const isValid = identity.firstName.trim().length > 0 && identity.schoolName.trim().length > 0;

  return (
    <div className="flex flex-col gap-7">
      {/* Heading */}
      <div>
        <h1 className="gradient-text mb-2 text-3xl font-black tracking-tight">Welcome to Graspd</h1>
        <p className="text-base leading-relaxed text-muted">
          Let&apos;s personalise your experience. Tell us a little about yourself and your school.
        </p>
      </div>

      {/* Form */}
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField
            label="First Name"
            placeholder="Alex"
            autoComplete="given-name"
            value={identity.firstName}
            onChange={(e) => setIdentity({ firstName: e.target.value })}
            leadingIcon={<User size={16} />}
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

      {/* CTA */}
      <button
        type="button"
        disabled={!isValid}
        onClick={() => setStep('grade')}
        className="animated-border-btn-primary flex h-12 w-full items-center justify-center gap-2 text-sm font-semibold"
      >
        Continue
        <ArrowRight size={16} />
      </button>
    </div>
  );
}
