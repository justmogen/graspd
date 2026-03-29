import { Button } from '@/components/ui/button';
import { GlassCard } from '@/components/ui/glass-card';
import { useState } from 'react';
import api from '@/lib/api-client';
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
    <div className="fixed inset-0 flex items-center justify-center bg-black/50">
      <GlassCard className="w-full max-w-xs p-6">
        <h2 className="text-xl font-bold mb-4">Pay with M-Pesa</h2>

        <input
          type="tel"
          placeholder="2547XXXXXXXX"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="w-full h-12 px-4 border rounded-lg mb-4"
        />

        {status === 'processing' && (
          <div className="mb-2">
            <p className="text-sm text-primary mb-2">Check your phone 📲 and enter M-Pesa PIN</p>
          </div>
        )}

        {status === 'success' && (
          <p className="text-green-500">
            Payment successful 🎉
            <br />
            You are now using the <b>Pro</b> plan!
          </p>
        )}

        {status === 'failed' && (
          <p className="text-red-500">Payment failed. {error ? error : 'Try again.'}</p>
        )}

        <Button
          onClick={() => {
            void handlePay();
          }}
          disabled={loading || phone.length < 10}
          className="w-full"
        >
          {loading ? 'Processing...' : 'Pay KES 5'}
        </Button>

        <Button
          variant="ghost"
          onClick={onClose}
          className="w-full mt-2 border border-gray-300 text-gray-700 hover:bg-gray-100 hover:text-black transition-colors"
        >
          Cancel
        </Button>
      </GlassCard>
    </div>
  );
}
