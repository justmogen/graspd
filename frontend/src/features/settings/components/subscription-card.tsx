/**
 * SubscriptionCard — Displays the active plan and a Manage Billing action.
 * Sits in the 4-column slot beside the ProfileCard on medium+ screens.
 */

import { Crown } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export function SubscriptionCard() {
  return (
    <Card
      className={cn(
        'flex flex-col justify-between rounded-[24px] md:col-span-4 border-primary/30 bg-linear-to-br from-primary/20 via-primary/10 to-primary/5 shadow-glow shadow-primary/10'
      )}
    >
      <CardHeader className="p-5 sm:p-6 lg:p-8 pb-0!">
        <div className="mb-3 flex items-center justify-between">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 ring-1 ring-primary/20 shadow-glow">
            <Crown size={18} className="text-primary" />
          </span>
          <span className="text-[10px] font-bold uppercase tracking-widest text-muted">
            Active Plan
          </span>
        </div>
        <CardTitle className="text-xl font-bold font-display">Pro</CardTitle>
        <CardDescription className="text-sm">Unlimited AI tutoring &amp; focus sessions.</CardDescription>
      </CardHeader>
      <CardContent className="p-5 sm:p-6 lg:p-8 pt-0!">
        <Button variant="outline" className="w-full mt-6 text-primary border-primary/50 hover:bg-primary/10 transition-colors">
          Manage Billing
        </Button>
      </CardContent>
    </Card>
  );
}
