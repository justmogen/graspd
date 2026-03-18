/**
 * delete-account-modal.tsx — Three-gate permanent account deletion flow.
 *
 * Gate 1  Danger Zone section with a "Delete Account" trigger button.
 * Gate 2  Modal lists exactly what will be lost (sessions, history, progress).
 * Gate 3  User must:
 *           a) type "DELETE MY ACCOUNT" verbatim, then request an OTP
 *           b) enter the 6-digit code emailed to their address
 */

import { useState } from 'react';
import { cn } from '@/lib/cn';
import { supabase } from '@/lib/supabaseClient';
import { useDeleteAccount, useProfile } from '../hooks/useProfile';

type Gate = 'closed' | 'warning' | 'confirm';

const CONFIRM_PHRASE = 'DELETE MY ACCOUNT';

const LOSSES = [
  {
    icon: 'history_edu',
    label: 'All session history',
    sub: 'Every tutoring conversation you have had',
  },
  {
    icon: 'analytics',
    label: 'Progress & analytics',
    sub: 'Your learning journey and performance data',
  },
  { icon: 'school', label: 'Academic profile', sub: 'Grade, curriculum, goals and preferences' },
  { icon: 'account_circle', label: 'Your account', sub: 'Cannot be recovered after deletion' },
];

export function DangerZone() {
  const [gate, setGate] = useState<Gate>('closed');
  const [phrase, setPhrase] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [otpError, setOtpError] = useState<string | null>(null);
  const deleteMutation = useDeleteAccount();
  const { data: profile } = useProfile();

  const close = () => {
    setGate('closed');
    setPhrase('');
    setOtp('');
    setOtpSent(false);
    setOtpError(null);
  };

  const handleSendOtp = async () => {
    if (!profile?.email) return;
    setSendingOtp(true);
    setOtpError(null);
    const { error } = await supabase.auth.signInWithOtp({
      email: profile.email,
      options: { shouldCreateUser: false },
    });
    setSendingOtp(false);
    if (error) {
      setOtpError(error.message);
    } else {
      setOtpSent(true);
    }
  };

  const handleDelete = async () => {
    if (!profile?.email || phrase !== CONFIRM_PHRASE || otp.length !== 6) return;
    setOtpError(null);
    const { error: verifyError } = await supabase.auth.verifyOtp({
      email: profile.email,
      token: otp,
      type: 'email',
    });
    if (verifyError) {
      setOtpError('Invalid or expired code. Please try again.');
      return;
    }
    await deleteMutation.mutateAsync();
    // onSuccess in the hook handles sign-out + redirect
  };

  return (
    <>
      {/* ── Section card ── */}
      <div className="rounded-2xl border border-border bg-surface">
        <div className="flex items-start gap-3 border-b border-border px-4 py-4 sm:px-6 sm:py-5">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-error-muted">
            <span className="material-symbols-outlined text-[20px] text-error">warning</span>
          </div>
          <div>
            <h2 className="text-sm font-bold text-foreground">Danger Zone</h2>
            <p className="mt-0.5 text-xs text-muted">Irreversible actions for your account</p>
          </div>
        </div>
        <div className="px-4 py-4 sm:px-6 sm:py-5">
          <div className="flex flex-col gap-3 rounded-xl border border-error/20 bg-error-muted/40 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-foreground">Delete Account</p>
              <p className="mt-0.5 text-xs text-muted">
                Permanently remove your account and all associated data.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setGate('warning')}
              className="flex h-9 shrink-0 items-center justify-center gap-2 rounded-xl border border-error/30 bg-error/10 px-4 text-sm font-semibold text-error transition-all hover:bg-error/20 active:scale-[0.97]"
            >
              <span className="material-symbols-outlined text-base">delete_forever</span>
              Delete Account
            </button>
          </div>
        </div>
      </div>

      {/* ── Modal overlay ── */}
      {gate !== 'closed' && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-dialog-title"
        >
          <button
            type="button"
            aria-label="Close dialog"
            className="absolute inset-0 cursor-default bg-background/80 backdrop-blur-sm"
            onClick={() => {
              if (!deleteMutation.isPending) close();
            }}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-2xl">
            {gate === 'warning' ? (
              <WarningGate onContinue={() => setGate('confirm')} onCancel={close} />
            ) : (
              <ConfirmGate
                phrase={phrase}
                onChange={setPhrase}
                otp={otp}
                onOtpChange={setOtp}
                otpSent={otpSent}
                onSendOtp={() => void handleSendOtp()}
                sendingOtp={sendingOtp}
                email={profile?.email ?? ''}
                onDelete={() => void handleDelete()}
                onCancel={close}
                isPending={deleteMutation.isPending}
                error={otpError ?? deleteMutation.error?.message ?? null}
              />
            )}
          </div>
        </div>
      )}
    </>
  );
}

// ─── Gate 2: Warning ─────────────────────────────────────────────────────────

function WarningGate({ onContinue, onCancel }: { onContinue: () => void; onCancel: () => void }) {
  return (
    <>
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-error-muted">
          <span className="material-symbols-outlined text-xl text-error">dangerous</span>
        </div>
        <div>
          <h3 id="delete-dialog-title" className="text-base font-bold text-foreground">
            Before you continue
          </h3>
          <p className="text-xs text-muted">This action cannot be undone</p>
        </div>
      </div>

      <p className="mb-4 text-sm text-muted">Deleting your account will permanently erase:</p>

      <ul className="mb-6 flex flex-col gap-2">
        {LOSSES.map(({ icon, label, sub }) => (
          <li
            key={label}
            className="flex items-center gap-3 rounded-xl border border-border bg-sunken/40 px-4 py-3"
          >
            <span className="material-symbols-outlined shrink-0 text-base text-error">{icon}</span>
            <div>
              <p className="text-sm font-semibold text-foreground">{label}</p>
              <p className="text-xs text-muted">{sub}</p>
            </div>
          </li>
        ))}
      </ul>

      <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onCancel}
          className="h-10 rounded-xl border border-border px-5 text-sm font-medium text-muted transition-colors hover:bg-raised hover:text-foreground"
        >
          Keep my account
        </button>
        <button
          type="button"
          onClick={onContinue}
          className="flex h-10 items-center justify-center gap-2 rounded-xl bg-error px-5 text-sm font-semibold text-inverse transition-all hover:opacity-90 active:scale-[0.97]"
        >
          I understand, continue
          <span className="material-symbols-outlined text-sm">arrow_forward</span>
        </button>
      </div>
    </>
  );
}

// ─── Gate 3: Confirm phrase + OTP ────────────────────────────────────────────

function ConfirmGate({
  phrase,
  onChange,
  otp,
  onOtpChange,
  otpSent,
  onSendOtp,
  sendingOtp,
  email,
  onDelete,
  onCancel,
  isPending,
  error,
}: {
  phrase: string;
  onChange: (v: string) => void;
  otp: string;
  onOtpChange: (v: string) => void;
  otpSent: boolean;
  onSendOtp: () => void;
  sendingOtp: boolean;
  email: string;
  onDelete: () => void;
  onCancel: () => void;
  isPending: boolean;
  error: string | null;
}) {
  const phraseMatches = phrase === CONFIRM_PHRASE;
  const otpReady = otp.length === 6;
  const canDelete = phraseMatches && otpSent && otpReady && !isPending;

  return (
    <>
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-error-muted">
          <span className="material-symbols-outlined text-xl text-error">delete_forever</span>
        </div>
        <div>
          <h3 id="delete-dialog-title" className="text-base font-bold text-foreground">
            Final confirmation
          </h3>
          <p className="text-xs text-muted">This is permanent and cannot be reversed</p>
        </div>
      </div>

      {/* Step 1: type the phrase */}
      <p className="mb-2 text-sm text-muted">
        Step 1 — Type <span className="font-mono font-bold text-error">{CONFIRM_PHRASE}</span>{' '}
        exactly:
      </p>
      <input
        type="text"
        value={phrase}
        onChange={(e) => onChange(e.target.value)}
        placeholder={CONFIRM_PHRASE}
        disabled={isPending || otpSent}
        autoComplete="off"
        className={cn(
          'mb-4 h-10 w-full rounded-xl border bg-background px-4 font-mono text-sm text-foreground',
          'placeholder:text-faint transition-colors focus:outline-none focus:ring-2',
          otpSent
            ? 'cursor-not-allowed opacity-60 border-border'
            : phraseMatches
              ? 'border-error/50 focus:ring-error/20'
              : 'border-border focus:ring-primary/30',
        )}
      />

      {/* Step 2: request OTP or enter it */}
      {!otpSent ? (
        <button
          type="button"
          onClick={onSendOtp}
          disabled={!phraseMatches || sendingOtp || isPending}
          className={cn(
            'mb-4 flex h-10 w-full items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition-all',
            phraseMatches && !sendingOtp
              ? 'border-error/30 bg-error/10 text-error hover:bg-error/20 active:scale-[0.97]'
              : 'cursor-not-allowed border-border bg-raised text-faint opacity-60',
          )}
        >
          {sendingOtp ? (
            <>
              <span className="material-symbols-outlined animate-spin text-base">
                progress_activity
              </span>
              Sending code…
            </>
          ) : (
            <>
              <span className="material-symbols-outlined text-base">mail</span>
              Send verification code
            </>
          )}
        </button>
      ) : (
        <div className="mb-4">
          <p className="mb-2 text-sm text-muted">
            Step 2 — Enter the 6-digit code sent to{' '}
            <span className="font-semibold text-foreground break-all">{email}</span>:
          </p>
          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={6}
            value={otp}
            onChange={(e) => onOtpChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="000000"
            disabled={isPending}
            autoComplete="one-time-code"
            className={cn(
              'h-12 w-full rounded-xl border bg-background px-4 text-center font-mono text-xl tracking-[0.5em] text-foreground',
              'placeholder:text-faint transition-colors focus:outline-none focus:ring-2',
              otpReady
                ? 'border-error/50 focus:ring-error/20'
                : 'border-border focus:ring-primary/30',
            )}
          />
          <button
            type="button"
            onClick={onSendOtp}
            disabled={sendingOtp || isPending}
            className="mt-1.5 text-xs text-muted underline-offset-2 hover:text-foreground hover:underline disabled:pointer-events-none"
          >
            Resend code
          </button>
        </div>
      )}

      {error && <p className="mb-3 text-xs text-error">{error}</p>}

      <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onCancel}
          disabled={isPending}
          className="h-10 rounded-xl border border-border px-5 text-sm font-medium text-muted transition-colors hover:bg-raised hover:text-foreground disabled:opacity-60"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onDelete}
          disabled={!canDelete}
          className={cn(
            'flex h-10 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold text-inverse',
            'transition-all active:scale-[0.97]',
            canDelete ? 'bg-error hover:opacity-90' : 'cursor-not-allowed bg-error/40',
          )}
        >
          {isPending ? (
            <>
              <span className="material-symbols-outlined animate-spin text-base">
                progress_activity
              </span>
              Deleting…
            </>
          ) : (
            <>
              <span className="material-symbols-outlined text-base">delete_forever</span>
              Delete permanently
            </>
          )}
        </button>
      </div>
    </>
  );
}
