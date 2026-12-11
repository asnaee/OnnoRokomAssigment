import type { ReactNode } from 'react';

interface BadgeProps {
  type?: 'yellow' | 'green' | 'red' | 'gray';
  children: ReactNode;
}

export function Badge({ type = 'yellow', children }: BadgeProps) {
  return <span className={`cat-badge cat-badge-${type}`}>{children}</span>;
}
