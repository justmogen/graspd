import { useState } from 'react';

import type { FormEvent } from 'react';

import Button from '../ui/button';
import Checkbox from '../ui/checkbox';
import Divider from '../ui/divider';
import GoogleIcon from '../ui/google-icon';
import { PasswordInput, TextInput } from '../ui/input';

/* ────────────────────────────────────────────────────────────────────────── */
/*  Types                                                                    */
/* ────────────────────────────────────────────────────────────────────────── */

export interface RegisterPayload {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  acceptedTerms: boolean;
  marketingOptIn: boolean;
}

interface RegisterFormProps {
  onSubmit: (data: RegisterPayload) => void;
  onGoogleSignUp: () => void;
  loading?: boolean;
}

/* ────────────────────────────────────────────────────────────────────────── */
/*  Helpers                                                                  */
/* ────────────────────────────────────────────────────────────────────────── */

type StrengthLevel = 0 | 1 | 2 | 3 | 4;

/** Returns a 0-4 strength score and human-readable label for the given password. */
function evaluateStrength(pw: string): { level: StrengthLevel; label: string } {
  let score = 0;
  if (pw.length >= 8)          score += 1;
  if (/[A-Z]/.test(pw))        score += 1;
  if (/\d/.test(pw))           score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;

  const labels: Record<StrengthLevel, string> = {
    0: '',
    1: 'Weak',
    2: 'Fair',
    3: 'Strong',
    4: 'Very strong',
  };

  const level = Math.min(score, 4) as StrengthLevel;
  return { level, label: labels[level] };
}

/* ────────────────────────────────────────────────────────────────────────── */
/*  Component                                                                */
/* ────────────────────────────────────────────────────────────────────────── */

export default function RegisterForm({
  onSubmit,
  onGoogleSignUp,
  loading = false,
}: RegisterFormProps) {
  const [firstName, setFirstName]       = useState('');
  const [lastName, setLastName]         = useState('');
  const [email, setEmail]               = useState('');
  const [password, setPassword]         = useState('');
  const [acceptedTerms, setAcceptedTerms]   = useState(false);
  const [marketingOptIn, setMarketingOptIn] = useState(false);

  const strength = evaluateStrength(password);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit({ firstName, lastName, email, password, acceptedTerms, marketingOptIn });
  };

  return (
    <form onSubmit={handleSubmit} className="relative space-y-5 overflow-hidden">
      {/* Decorative background glows */}
      <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-primary/10 blur-3xl" aria-hidden />
      <div className="pointer-events-none absolute -bottom-10 -left-10 h-28 w-28 rounded-full bg-accent-blue/10 blur-2xl" aria-hidden />

      {/* ── Full name ────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-4">
        <TextInput
          id="first-name"
          label="First Name"
          placeholder="Ada"
          autoComplete="given-name"
          required
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
        />
        <TextInput
          id="last-name"
          label="Last Name"
          placeholder="Lovelace"
          autoComplete="family-name"
          required
          value={lastName}
          onChange={(e) => setLastName(e.target.value)}
        />
      </div>

      {/* ── Email ────────────────────────────────────────────────── */}
      <TextInput
        id="register-email"
        label="Email Address"
        type="email"
        placeholder="name@example.com"
        autoComplete="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        icon={<span className="material-symbols-outlined text-[20px]">mail</span>}
      />

      {/* ── Password + strength meter ─────────────────────────────── */}
      <PasswordInput
        id="register-password"
        label="Password"
        placeholder="Create a strong password"
        autoComplete="new-password"
        required
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        icon={<span className="material-symbols-outlined text-[20px]">lock</span>}
        strengthLevel={password.length > 0 ? strength.level : undefined}
        strengthLabel={strength.label}
      />

      {/* ── Agreements ───────────────────────────────────────────── */}
      <Checkbox
        id="terms"
        checked={acceptedTerms}
        required
        onChange={(e) => setAcceptedTerms(e.currentTarget.checked)}
        label={
          <>
            I agree to the{' '}
            <a href="/terms" className="font-semibold text-primary hover:underline">
              Terms of Service
            </a>{' '}
            and{' '}
            <a href="/privacy" className="font-semibold text-primary hover:underline">
              Privacy Policy
            </a>
            .
          </>
        }
      />

      

      {/* ── Submit ───────────────────────────────────────────────── */}
      <Button
        type="submit"
        loading={loading}
        trailingIcon={
          <span className="material-symbols-outlined text-lg transition-transform group-hover:translate-x-0.5">
            arrow_forward
          </span>
        }
      >
        Create Account
      </Button>

      {/* ── OAuth ────────────────────────────────────────────────── */}
      <Divider label="Or continue with" />

      <Button type="button" variant="outline" onClick={onGoogleSignUp}>
        <GoogleIcon />
        Google
      </Button>
    </form>
  );
}
