import { lazy, Suspense } from 'react';

const KatexInner = lazy(() => import('./KatexInner'));

/** KaTeX is loaded only when a formula is on screen. The raw TeX shows (in mono) while it loads. */
export function MathBlock({ tex, block = true, className = '' }: { tex: string; block?: boolean; className?: string }) {
  return (
    <div className={className}>
      <Suspense fallback={<code className="font-mono text-mono text-muted">{tex}</code>}>
        <KatexInner tex={tex} block={block} />
      </Suspense>
    </div>
  );
}
