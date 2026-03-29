import type React from 'react';

export interface DialogProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: React.ReactNode;
}

export function Dialog({ children }: DialogProps) {
  return <div>{children}</div>;
}

export function DialogOverlay({ children }: { children?: React.ReactNode }) {
  return <div className="dialog-overlay">{children}</div>;
}

export function DialogContent({ children }: { children?: React.ReactNode }) {
  return <div className="dialog-content">{children}</div>;
}

export default Dialog;
