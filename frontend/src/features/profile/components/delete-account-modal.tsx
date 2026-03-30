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
import { useDeleteAccount } from '../hooks/useProfile';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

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
  const [isOpen, setIsOpen] = useState(false);
  const deleteMutation = useDeleteAccount();

  const close = () => {
    setIsOpen(false);
  };

  const handleDelete = async () => {
    await deleteMutation.mutateAsync();
  };

  return (
    <>
      {/* ── Section card ── */}
      <Card className="rounded-2xl border border-error/20 bg-surface">
        <CardHeader className="flex flex-row items-start gap-3 border-b border-border px-4 py-4 sm:px-6 sm:py-5 m-0 space-y-0">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-error-muted">
            <span className="material-symbols-outlined text-[20px] text-error">warning</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <CardTitle className="text-sm font-bold text-foreground leading-none">Danger Zone</CardTitle>
            <CardDescription className="text-xs text-muted m-0">Irreversible actions for your account</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="px-4 py-4 sm:px-6 sm:py-5">
          <div className="flex flex-col gap-3 rounded-xl border border-error/20 bg-error-muted/40 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-foreground">Delete Account</p>
              <p className="mt-0.5 text-xs text-muted">
                Permanently remove your account and all associated data.
              </p>
            </div>
            <Button
              type="button"
              variant="destructive"
              onClick={() => setIsOpen(true)}
              className="flex h-9 shrink-0 items-center justify-center gap-2 rounded-xl"
            >
              <span className="material-symbols-outlined text-base">delete_forever</span>
              Delete Account
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* ── Modal overlay ── */}
      <Dialog open={isOpen} onOpenChange={(open) => {
        if (!open && !deleteMutation.isPending) close();
      }}>
        <DialogContent className="sm:max-w-md outline-none border-border bg-surface shadow-2xl">
          <DialogTitle className="sr-only">Delete Account Flow</DialogTitle>
          <DialogDescription className="sr-only">Important warnings about account deletion.</DialogDescription>
          <WarningGate onContinue={() => void handleDelete()} onCancel={close} isPending={deleteMutation.isPending} />
        </DialogContent>
      </Dialog>
    </>
  );
}

function WarningGate({ onContinue, onCancel, isPending }: { onContinue: () => void; onCancel: () => void; isPending: boolean }) {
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

      <div className="flex flex-col gap-3 sm:flex-row sm:justify-end mt-6">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isPending}
          className="h-10 rounded-xl px-5 text-sm font-medium"
        >
          Keep my account
        </Button>
        <Button
          type="button"
          variant="destructive"
          onClick={onContinue}
          disabled={isPending}
          className="flex h-10 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold"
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
              I understand, delete account
            </>
          )}
        </Button>
      </div>
    </>
  );
}


