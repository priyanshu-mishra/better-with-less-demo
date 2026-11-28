import type { ReactNode } from 'react';
import { ProvenanceTag } from '@/design';
import type { Prov } from '@/types';


/** A ruled band on the drenched field: data sits directly on the blue, set off by a 2 px white rule, never boxed. */
export function Panel({
  title,
  tags = [],
  children,
  className = '',
}: {
  title?: ReactNode;
  tags?: Prov[];
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`flex min-h-0 min-w-0 flex-col gap-m2 border-t-2 border-ink pt-m2 text-ink ${className}`}>
      {(title || tags.length > 0) && (
        <header className="flex flex-wrap items-center justify-between gap-x-m2 gap-y-m1">
          {title && <h3 className="label text-ink">{title}</h3>}
          <span className="flex flex-wrap items-center gap-m1">
            {tags.map((t) => (
              <ProvenanceTag key={t} prov={t} />
            ))}
          </span>
        </header>
      )}
      {children}
    </section>
  );
}
