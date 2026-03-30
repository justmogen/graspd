import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useState } from 'react';
import api from '@/lib/api-client';
import mpesaLogo from '@/assets/icons8-mpesa-color/icons8-mpesa-96.svg';
import { useUserStore } from '@/stores/user-store';

interface PaymentModalProps {
  open: boolean;
  onClose: () => void;
}

export function PaymentModal({ open, onClose }: PaymentModalProps) {
  const [phone, setPhone] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [status, setStatus] = useState<'idle' | 'processing' | 'success' | 'failed'>('idle');
  const [error, setError] = useState<string | null>(null);
  // Removed unused initResponse
  const firstName = useUserStore((s) => s.firstName);
  const lastName = useUserStore((s) => s.lastName);

  if (!open) return null;
  const handlePay = async (): Promise<void> => {
    try {
      setLoading(true);
      setStatus('processing');
      setError(null);

      const safeFirstName = firstName ?? 'User';
      const safeLastName = lastName ?? 'Graspd';

      await api.post('/billing/initiate', {
        method: 'mpesa',
        phone,
        amount: 5,
        plan: 'pro',
        firstName: safeFirstName,
        lastName: safeLastName,
      });

      // STK sent
      setStatus('processing');

      // Start polling payment status
      void pollStatus();
    } catch (err) {
      setStatus('failed');
      // Show detailed error info if available
      if (err && typeof err === 'object' && err !== null) {
        let details = '';
        if ('message' in err && typeof err.message === 'string') details += err.message;
        if ('status' in err)
          details += ` (status: ${(err as { status?: string | number }).status})`;
        if ('code' in err) details += ` [code: ${(err as { code?: string | number }).code}]`;
        if ('body' in err)
          details += ` | body: ${JSON.stringify((err as { body?: unknown }).body)}`;
        setError(details);
      } else {
        setError('Payment failed. Try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const pollStatus = (): void => {
    const interval = setInterval(async () => {
      const res = await fetch(`/api/billing/status?phone=${phone}`);
      if (!res.ok) {
        setStatus('failed');
        clearInterval(interval);
        return;
      }
      let data: unknown;
      try {
        data = await res.json();
      } catch {
        setStatus('failed');
        clearInterval(interval);
        return;
      }

      if (typeof data === 'object' && data !== null && 'status' in data) {
        const status = (data as { status?: string }).status;
        if (status === 'COMPLETE') {
          setStatus('success');
          clearInterval(interval);
        }
        if (status === 'FAILED') {
          setStatus('failed');
          clearInterval(interval);
        }
      }
    }, 3000);
  };

  return (
    <Dialog open={open} onOpenChange={(val) => !val && onClose()}>
      <DialogContent className="sm:max-w-xs outline-none">
        <DialogHeader className="flex flex-col items-center justify-center space-y-3 pb-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#ECFDF5] shadow-sm ring-1 ring-[#059669]/10">
            <img src={mpesaLogo} alt="M-Pesa" className="h-10 w-10 object-contain" />
          </div>
          <DialogTitle className="text-xl font-bold tracking-tight text-foreground font-display">Pay with M-Pesa</DialogTitle>
          <DialogDescription className="text-center text-sm text-muted">
            Enter your Safaricom number to receive a prompt.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {!['success', 'processing'].includes(status) && (
            <div className="space-y-2">
              <label htmlFor="phone" className="text-xs font-semibold text-foreground uppercase tracking-wider">
                Phone Number
              </label>
              <Input
                id="phone"
                type="tel"
                placeholder="2547XXXXXXXX"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-12 border-border bg-sunken text-lg tracking-wider focus-visible:border-[#059669] focus-visible:ring-[#059669]/20"
                disabled={loading}
              />
            </div>
          )}

          {status === 'processing' && (
            <div className="flex flex-col items-center justify-center space-y-4 rounded-xl border border-[#059669]/20 bg-[#ECFDF5]/50 py-6 text-center shadow-sm">
              <span className="material-symbols-outlined animate-spin text-3xl text-[#059669]">
                progress_activity
              </span>
              <div>
                <p className="text-sm font-semibold text-[#059669]">Check your phone</p>
                <p className="mt-1 text-xs text-muted">Enter your M-Pesa PIN to complete payment</p>
              </div>
            </div>
          )}

          {status === 'success' && (
            <div className="flex flex-col items-center justify-center space-y-3 rounded-xl border border-border bg-sunken py-6 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                <span className="material-symbols-outlined text-2xl text-primary">verified</span>
              </div>
              <div>
                <p className="font-bold text-foreground">Payment Successful!</p>
                <p className="mt-1 text-sm text-muted text-balance px-4">
                  Welcome aboard. You are now subscribed to the <span className="font-semibold text-primary">Pro</span> plan.
                </p>
              </div>
            </div>
          )}

          {status === 'failed' && (
            <div className="flex items-start gap-3 rounded-xl bg-error/10 p-4 text-sm text-error ring-1 ring-error/20">
              <span className="material-symbols-outlined shrink-0">error</span>
              <p className="leading-snug">{error ? error : 'Payment failed. Please check your balance and try again.'}</p>
            </div>
          )}
        </div>

        <div className="mt-4 flex flex-col gap-2">
          {!['success'].includes(status) && (
            <Button
              onClick={() => void handlePay()}
              disabled={loading || phone.length < 10 || status === 'processing'}
              className="h-12 w-full flex items-center justify-center gap-2 bg-[#059669] text-white hover:bg-[#047857] shadow-lg shadow-[#059669]/20 font-bold transition-all disabled:opacity-50"
            >
              {loading ? (
                <>
                  <span className="material-symbols-outlined animate-spin text-[20px]">sync</span>
                  Processing...
                </>
              ) : status === 'processing' ? (
                'Waiting for PIN...'
              ) : (
                'Pay KES 1,500'
              )}
            </Button>
          )}

          <Button
            variant="outline"
            onClick={onClose}
            className="h-12 w-full font-medium"
            disabled={status === 'processing' && !error} // Prevent closing mid-stk push unless failed/success/idle
          >
            {status === 'success' ? 'Back to App' : 'Cancel'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
