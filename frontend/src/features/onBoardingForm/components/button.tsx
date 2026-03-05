//reusable button component for the onboarding form

import type { ReactNode } from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: 'primary' | 'secondary';
}

export const Button = ({
  children,
  variant = 'primary',
  className = '',
  ...props
}: ButtonProps) => {
  const baseStyles =
    'w-full font-extrabold py-4 rounded-md shadow-soft transition-all active:scale-[0.98] flex items-center justify-center gap-2 text-lg cursor-pointer';
  const variants = {
    primary: 'bg-primary hover:bg-primary-hover text-inverse shadow-glow',
    secondary:
      'bg-surface text-muted border border-border hover:border-primary-hover',
  };

  return (
    <button className={`${baseStyles} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
};