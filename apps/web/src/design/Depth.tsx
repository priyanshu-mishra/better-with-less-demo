import type { ReactNode } from 'react';
import { useScene } from '@/stage/SceneContext';

export const PlainOnly = ({ children }: { children: ReactNode }) => (useScene().depth === 'plain' ? <>{children}</> : null);
export const PhdOnly = ({ children }: { children: ReactNode }) => (useScene().depth === 'phd' ? <>{children}</> : null);

/** Expands inline below the figure when depth is phd. Never a modal. */
export function PhdPanel({ children, title = 'phd math & systems', className = '' }: { children: ReactNode; title?: string; className?: string }) {
  const { depth } = useScene();
  if (depth !== 'phd') return null;
  return (
    <aside aria-label={title} className={`border-t-2 border-ink pt-m2 text-body ${className}`}>
      <p className="label mb-m1 text-muted">{title}</p>
      {children}
    </aside>
  );
}
