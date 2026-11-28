import type { ReactNode } from 'react';

/** A key cap followed by its action word, e.g. [→] next. */
export function KeyHint({ k, children, className = '' }: { k: string; children?: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-m1 whitespace-nowrap ${className}`}>
      <kbd className="label inline-grid min-h-[32px] min-w-[32px] place-items-center border-2 border-ink px-[8px] font-sans leading-none">{k}</kbd>
      {children && <span className="text-label wdth-75 font-semibold">{children}</span>}
    </span>
  );
}
