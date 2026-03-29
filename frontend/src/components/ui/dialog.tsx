import type { ReactNode, HTMLAttributes } from 'react';

export interface DialogProps {
  open: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: ReactNode;
  className?: string;
}

export function Dialog({ open, onOpenChange, children, className = '' }: DialogProps) {
  // Reference onOpenChange to avoid unused-parameter errors in strict builds.
  void onOpenChange;
  return (
    <div aria-hidden={!open} className={className}>
      {children}
    </div>
  );
}

export function DialogOverlay({
  children,
  className = '',
}: {
  children?: ReactNode;
  className?: string;
}) {
  return <div className={className}>{children}</div>;
}

export function DialogContent({
  children,
  className = '',
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...props} className={className}>
      {children}
    </div>
  );
}

export default Dialog;
