import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/cn';
import mpesaLogo from '@/assets/icons8-mpesa-color/icons8-mpesa-96.svg';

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
    <Dialog open={open} onOpenChange={(val) => !val && onClose()}>
      <DialogContent className="sm:max-w-md outline-none">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-foreground text-center font-display">
            Update Payment Method
          </DialogTitle>
          <DialogDescription className="sr-only">Form to update payment methods.</DialogDescription>
        </DialogHeader>
        <div className="flex gap-3 mb-6 p-1 bg-sunken rounded-xl border border-border">
          <button
            onClick={() => setMethod('card')}
            type="button"
            className={cn(
              'flex flex-1 items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition-all',
              method === 'card'
                ? 'bg-background text-foreground shadow-sm ring-1 ring-border'
                : 'text-muted hover:text-foreground'
            )}
          >
            <span className="material-symbols-outlined text-[18px]">credit_card</span>
            Credit Card
          </button>
          <button
            onClick={() => {
              if (onMpesa) {
                onClose();
                onMpesa();
              }
            }}
            type="button"
            className={cn(
              'flex flex-1 items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition-all hover:text-foreground',
              method === 'mpesa' ? 'bg-background text-foreground shadow-sm ring-1 ring-border' : 'text-muted'
            )}
          >
            <img src={mpesaLogo} alt="M-Pesa" className="h-5 w-5 object-contain" />
            M-Pesa
          </button>
        </div>
        {method === 'card' && (
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              onPay?.({ cardNumber, expiry, cvv, cardName });
            }}
          >
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-foreground">Card Number</label>
                <Input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9 ]*"
                  maxLength={19}
                  placeholder="0000 0000 0000 0000"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  required
                  className="h-12 bg-sunken border-border transition-all focus-visible:ring-primary/30 font-mono tracking-widest text-lg"
                />
              </div>

              <div className="flex gap-4">
                <div className="flex-1 space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-foreground">Expiry</label>
                  <Input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9/]*"
                    maxLength={5}
                    placeholder="MM/YY"
                    value={expiry}
                    onChange={(e) => setExpiry(e.target.value)}
                    required
                    className="h-12 bg-sunken border-border transition-all focus-visible:ring-primary/30 font-mono tracking-widest text-lg text-center"
                  />
                </div>
                <div className="flex-1 space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-foreground">CVV</label>
                  <Input
                    type="password"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={4}
                    placeholder="•••"
                    value={cvv}
                    onChange={(e) => setCvv(e.target.value)}
                    required
                    className="h-12 bg-sunken border-border transition-all focus-visible:ring-primary/30 font-mono tracking-widest text-lg text-center"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-foreground">Name on Card</label>
                <Input
                  type="text"
                  placeholder="John Doe"
                  value={cardName}
                  onChange={(e) => setCardName(e.target.value)}
                  required
                  className="h-12 bg-sunken border-border transition-all focus-visible:ring-primary/30 tracking-wide text-base"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-4">
              <Button type="button" variant="outline" className="flex-1 h-12" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" className="flex-1 h-12 shadow-glow font-bold">
                Save Method
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
