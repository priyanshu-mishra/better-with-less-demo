import type { ComponentType } from 'react';

export interface GlyphProps {
  name: string;
  size?: 24 | 32 | 48 | 96 | 280 | number;
  title?: string;
  /** boolean, or 0..1 draw progress (F2's Pictogram contract) */
  draw?: boolean | number;
  className?: string;
}

/* F1 renders pictograms through this indirection so it builds before and after F2 lands design/pictograms.
   When design/pictograms/index.ts(x) exports `Pictogram`, it is used; otherwise a dashed square stands in.
   Integration may replace this with a direct import from '@/design/pictograms'. */
const found = import.meta.glob<Record<string, unknown>>('./pictograms/index.ts*', { eager: true });
const first = Object.values(found)[0];
const Real = first?.Pictogram as ComponentType<GlyphProps> | undefined;

export function Glyph(props: GlyphProps) {
  if (Real) return <Real {...props} />;
  const { size = 48, title, className } = props;
  return (
    <svg
      viewBox="0 0 96 96"
      width={size}
      height={size}
      className={className}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      <rect x="8" y="8" width="80" height="80" fill="none" stroke="currentColor" strokeWidth="8" strokeDasharray="12 12" />
    </svg>
  );
}
