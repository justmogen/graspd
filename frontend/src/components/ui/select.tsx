import type React from 'react';

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  children?: React.ReactNode;
}

/** Minimal Select placeholder used to satisfy imports during migration.
 * Replace with shadcn Select wrapper during migration.
 */
export function Select(props: SelectProps) {
  const { children, className, ...rest } = props;
  return (
    <select className={className ?? ''} {...rest}>
      {children}
    </select>
  );
}

export default Select;
