// Removed Link from react-router-dom; use <a> for navigation
import { motion } from 'framer-motion';
import { NavBar } from '../nav-bar';
import { CircleCheck } from 'lucide-react';
import { AnimatedBorderButton } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PlanAnimation } from './PlanAnimation';
import { useState } from 'react';
import { UpdatePaymentModal } from './update-payment-modal';
import { PaymentModal } from './payment-modal';
import clsx, { type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

type SectionProps = { children: React.ReactNode; className?: string; id?: string };
type ContainerProps = { children: React.ReactNode; className?: string; id?: string };

const Section = ({ children, className, id }: SectionProps) => (
  <section className={cn('py-8 md:py-12', className)} id={id}>
    {children}
  </section>
);

const Container = ({ children, className, id }: ContainerProps) => (
  <div className={cn('mx-auto max-w-5xl p-6 sm:p-8', className)} id={id}>
    {children}
  </div>
);

interface PricingCardProps {
  title: string;
  price: string;
  description?: string;
  features: string[];
  cta: string;
  href?: string;
  featured?: boolean;
  free?: boolean;
}

const pricingData: PricingCardProps[] = [
  {
    title: 'Starter',
    price: 'Free',
    description: 'Get started with all the basics. Perfect for individuals and students.',
    features: [
      'Unlimited chats',
      'Access to core features',
      'Community support',
      'No credit card required',
    ],
    cta: 'Start for Free',
    free: true,
    featured: false,
  },
  {
    title: 'Pro',
    price: 'KES 1,500/mo',
    description: 'Unlock advanced features for power users and professionals.',
    features: [
      'Everything in Starter',
      'Priority support',
      'Early access to new features',
      'Advanced analytics',
      'Custom integrations',
    ],
    cta: 'Upgrade to Pro',
    href: 'https://buy.stripe.com/8wM4iQ0wQ0wQ0wQ0wQ',
    featured: true,
  },
];

export default function Pricing() {
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [mpesaOpen, setMpesaOpen] = useState(false);
  return (
    <>
      <NavBar />
      <Section>
        <Container className="flex flex-col items-center gap-4 text-center">
          <h2 className="my-0 text-4xl font-extrabold">Choose Your Plan</h2>
          <p className="text-lg opacity-80 md:text-2xl max-w-2xl mx-auto">
            Whether you’re just getting started or need more power, we have a plan for you.
          </p>
          <div className="not-prose mt-8 grid grid-cols-1 gap-8 md:grid-cols-2 w-full">
            {pricingData.map((plan, i) => (
              <PlanAnimation key={plan.title} delay={i * 0.15}>
                <PricingCard plan={plan} onUpgradeClick={() => setPaymentOpen(true)} />
              </PlanAnimation>
            ))}
          </div>
          <UpdatePaymentModal
            open={paymentOpen}
            onClose={() => setPaymentOpen(false)}
            onMpesa={() => setMpesaOpen(true)}
          />
          <PaymentModal open={mpesaOpen} onClose={() => setMpesaOpen(false)} />
        </Container>
      </Section>
    </>
  );
}

function PricingCard({
  plan,
  onUpgradeClick,
}: {
  plan: PricingCardProps;
  onUpgradeClick?: () => void;
}) {
  return (
    <div
      className={cn(
        'flex flex-col min-h-110 p-8 text-left transition-transform',
        'rounded-2xl border shadow-xl hover:scale-[1.03] hover:shadow-glow',
        plan.featured
          ? 'glass-card border-2 border-primary/60 bg-linear-to-br from-primary/10 via-surface to-accent/5 animate-[pulse_2.5s_ease-in-out_infinite] shadow-[0_0_0_2px_var(--color-primary),0_8px_32px_rgba(100,103,242,0.10),0_2px_8px_rgba(19,18,43,0.06)]'
          : 'glass-panel border border-border bg-surface/80',
      )}
      aria-label={`${plan.title} plan`}
    >
      <div className="text-center mb-4">
        <div className="inline-flex items-center gap-2 justify-center">
          <Badge variant={plan.featured ? 'default' : 'secondary'}>{plan.title}</Badge>
          {plan.featured && (
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary animate-pulse shadow-glow">
              Most popular
            </span>
          )}
        </div>
        <h4
          className={cn(
            'mb-2 mt-4 text-4xl font-extrabold gradient-text font-display',
            plan.free ? 'text-accent' : 'text-primary',
          )}
        >
          {plan.price}
        </h4>
        {plan.description && (
          <p className="text-base opacity-80 font-medium mb-2 text-muted max-w-xs mx-auto">
            {plan.description}
          </p>
        )}
      </div>

      <ul className="space-y-3 mb-8">
        {plan.features.map((feature, i) => (
          <li key={feature}>
            <motion.div
              className="flex items-center text-sm gap-2 text-foreground/90"
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 + i * 0.07, duration: 0.4 }}
              viewport={{ once: true }}
            >
              <CircleCheck
                className={cn('h-4 w-4 shrink-0', plan.featured ? 'text-primary' : 'text-accent')}
                aria-hidden
              />
              <span>{feature}</span>
            </motion.div>
          </li>
        ))}
      </ul>

      <div className="mt-auto pt-2">
        {plan.free ? (
          <a href="/dashboard">
            <AnimatedBorderButton
              size="lg"
              className="w-full bg-surface text-primary font-bold shadow-soft hover:shadow-glow"
              variant="secondary"
            >
              {plan.cta}
            </AnimatedBorderButton>
          </a>
        ) : (
          <AnimatedBorderButton
            size="lg"
            className="w-full font-bold shadow-glow"
            variant="primary"
            onClick={onUpgradeClick}
          >
            {plan.cta}
          </AnimatedBorderButton>
        )}
      </div>
    </div>
  );
}
