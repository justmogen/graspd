import { useEffect, useRef, useState } from 'react';

import { ArrowLeft, ShieldCheck } from 'lucide-react';

import emailImg from '@/assets/images/icons8-email-64.png';
import { GlassCard } from '@/components/ui/glass-card';
import { StatefulButton } from '@/components/ui/stateful-button';
import { supabase } from '@/lib/supabaseClient';

/* ─── Constants ─────────────────────────────────────────────────── */

const CODE_LENGTH = 6;
const RESEND_COOLDOWN = 30; // seconds

/* ─── Types ─────────────────────────────────────────────────────── */

interface VerifyCardProps {
  email: string;
  onBack: () => void;
  onVerified?: () => void;
}

/* ─── Component ─────────────────────────────────────────────────── */

export function VerifyCard({ email, onBack, onVerified }: VerifyCardProps) {
  const [code, setCode] = useState<string[]>(Array(CODE_LENGTH).fill(''));
  const [cooldown, setCooldown] = useState(0);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);

  /* Auto-focus first input on mount */
  useEffect(() => {
    inputsRef.current[0]?.focus();
  }, []);

  /* Resend cooldown ticker */
  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setInterval(() => setCooldown((n) => n - 1), 1000);
    return () => clearInterval(id);
  }, [cooldown]);

  /* ── OTP input handlers ── */

  const handleChange = (value: string, idx: number) => {
    if (!/^\d?$/.test(value)) return;
    setVerifyError(null);
    const next = [...code];
    next[idx] = value;
    setCode(next);
    if (value && idx < CODE_LENGTH - 1) {
      const nextIdx = idx + 1;
      inputsRef.current[nextIdx]?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'Backspace' && !code[idx] && idx > 0) {
      const prevIdx = idx - 1;
      inputsRef.current[prevIdx]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, CODE_LENGTH);
    const next = [...code];
    for (let i = 0; i < pasted.length; i++) next[i] = pasted[i];
    setCode(next);
    const target = Math.min(pasted.length, CODE_LENGTH - 1);
    inputsRef.current[target]?.focus();
  };

  /* ── Async actions ── */

  const handleVerify = async () => {
    setVerifyError(null);
    const otp = code.join('');

    const { error } = await supabase.auth.verifyOtp({
      email,
      token: otp,
      type: 'email',
    });

    if (error) {
      console.error('[auth] OTP verify failed:', error.message);
      setVerifyError(error.message);
      throw new Error(error.message);
    }

    // Small delay so the "Verified!" label is visible before parent navigates
    setTimeout(() => onVerified?.(), 900);
  };

  const handleResend = async () => {
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: true },
    });

    if (error) throw new Error(error.message);

    setCode(Array(CODE_LENGTH).fill(''));
    inputsRef.current[0]?.focus();
    setCooldown(RESEND_COOLDOWN);
  };

  const filled = code.every((c) => c !== '');
  const maskedEmail = email.replace(/(.{2}).+(@.+)/, '$1…$2');

  return (
    <GlassCard className="w-110 max-w-[calc(100vw-2rem)] p-10">
      {/* ── Back button ────────────────────────────────────────── */}
      <button
        onClick={onBack}
        type="button"
        className="animated-border-btn mb-8 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-muted"
      >
        <ArrowLeft size={14} />
        Back
      </button>

      {/* ── Header ─────────────────────────────────────────────── */}
      <div className="mb-10 flex flex-col items-center text-center">
        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 border border-primary/20">
          <img src={emailImg} alt="" aria-hidden className="h-9 w-9 object-contain" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Check your inbox</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          We sent a 6-digit code to
          <br />
          <span className="font-semibold text-foreground">{maskedEmail}</span>
        </p>
      </div>

      {/* ── OTP Inputs ─────────────────────────────────────────── */}
      <div className="mb-8 flex justify-center gap-3" onPaste={handlePaste}>
        {code.map((digit, idx) => (
          <input
            key={idx}
            ref={(el) => {
              inputsRef.current[idx] = el;
            }}
            type="text"
            inputMode="numeric"
            maxLength={1}
            value={digit}
            onChange={(e) => handleChange(e.target.value, idx)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            aria-label={`Digit ${idx + 1}`}
            data-filled={digit ? 'true' : 'false'}
            className="w-12 h-14 text-center text-xl font-bold rounded-md border-2 border-border bg-surface text-foreground outline-none transition-[border-color,box-shadow] duration-200 data-[filled=true]:border-primary/40 focus:border-border-focus focus:ring-[3px] focus:ring-primary-muted"
          />
        ))}
      </div>

      {/* ── Verify button ──────────────────────────────────────── */}
      <StatefulButton
        onClick={handleVerify}
        disabled={!filled}
        successLabel="Verified!"
        loadingLabel="Verifying…"
      >
        <ShieldCheck size={16} />
        Verify & Continue
      </StatefulButton>

      {verifyError && <p className="mt-3 text-center text-xs text-error">{verifyError}</p>}

      {/* ── Resend ─────────────────────────────────────────────── */}
      <div className="mt-6 flex items-center justify-center gap-2">
        <p className="text-center text-sm text-muted">Didn&apos;t receive it?</p>
        {cooldown > 0 ? (
          <span className="text-sm tabular-nums text-faint">Resend in {cooldown}s</span>
        ) : (
          <StatefulButton
            onClick={handleResend}
            variant="link"
            successLabel="Sent!"
            loadingLabel="Sending…"
          >
            Resend code
          </StatefulButton>
        )}
      </div>
    </GlassCard>
  );
}
