import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { GlassCard } from '@/components/ui/glass-card';
import { cn } from '@/lib/cn';

interface CardFormData {
  cardNumber: string;
  expiry: string;
  cvv: string;
  cardName: string;
}

interface UpdatePaymentModalProps {
  open: boolean;
  onClose: () => void;
  onPay?: (data: CardFormData) => void;
  onMpesa?: () => void;
}

export function UpdatePaymentModal({ open, onClose, onPay, onMpesa }: UpdatePaymentModalProps) {
  const [method, setMethod] = useState<'card' | 'mpesa'>('card');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [cardName, setCardName] = useState('');

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-modal flex items-center justify-center bg-overlay/60 backdrop-blur-sm">
      <GlassCard className="w-full max-w-md p-8 relative animate-fade-in-up">
        <h3 className="text-xl font-bold text-foreground mb-6 text-center font-display">
          Update Payment Method
        </h3>
        <div className="flex gap-3 mb-6">
          <Button
            variant={method === 'card' ? 'primary' : 'secondary'}
            className={cn('flex-1', method === 'card' && 'shadow-glow')}
            onClick={() => setMethod('card')}
            type="button"
          >
            Card
          </Button>
          <Button
            variant="secondary"
            className="flex-1"
            onClick={() => {
              if (onMpesa) {
                onClose();
                onMpesa();
              }
            }}
            type="button"
          >
            M-Pesa
          </Button>
        </div>
        {method === 'card' && (
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              onPay?.({ cardNumber, expiry, cvv, cardName });
            }}
          >
            <input
              className="h-11 px-4 rounded-xl border border-border bg-sunken text-foreground placeholder:text-faint focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all font-medium"
              type="text"
              inputMode="numeric"
              pattern="[0-9 ]*"
              maxLength={19}
              placeholder="Card Number"
              value={cardNumber}
              onChange={(e) => setCardNumber(e.target.value)}
              required
            />
            <div className="flex gap-4">
              <input
                className="flex-1 h-11 px-4 w-7.5 rounded-xl border border-border bg-sunken text-foreground placeholder:text-faint focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all font-medium"
                type="text"
                inputMode="numeric"
                pattern="[0-9/]*"
                maxLength={5}
                placeholder="MM/YY"
                value={expiry}
                onChange={(e) => setExpiry(e.target.value)}
                required
              />
              <input
                className="flex-1 h-11 px-4 w-7.5 rounded-xl border border-border bg-sunken text-foreground placeholder:text-faint focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all font-medium"
                type="password"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={4}
                placeholder="CVV"
                value={cvv}
                onChange={(e) => setCvv(e.target.value)}
                required
              />
            </div>
            <input
              className="h-11 px-4 rounded-xl border border-border bg-sunken text-foreground placeholder:text-faint focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all font-medium"
              type="text"
              placeholder="Name on Card"
              value={cardName}
              onChange={(e) => setCardName(e.target.value)}
              required
            />
            <div className="flex gap-4 mt-2">
              <Button type="button" variant="secondary" className="flex-1" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" className="flex-1">
                Pay
              </Button>
            </div>
          </form>
        )}
      </GlassCard>
    </div>
  );
}
