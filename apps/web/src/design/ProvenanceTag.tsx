import type { ReactNode } from 'react';
import type { Prov } from '@/types';

export const PROV_LABEL: Record<Prov, string> = {
  paper: 'paper',
  live: 'live demo',
  extension: 'extension',
  synthetic: 'synthetic',
  pending: 'pending',
};

export const PROV_LEGEND: Record<Prov, string> = {
  paper: 'a number taken from the paper',
  live: 'measured by our own trained models',
  extension: 'something we added beyond the paper',
  synthetic: 'generated data: real bank descriptors are confidential',
  pending: 'not run yet',
};

/** The shape carries the meaning, not only the colour. */
const SHAPE: Record<Prov, string> = {
  paper: 'border-2 border-ink bg-paper text-ink',
  live: 'border-2 border-ink bg-ink text-paper',
  extension: 'border-2 border-ink bg-extension text-navy',
  synthetic: 'border-2 border-ink bg-paper text-ink',
  pending: 'border-2 border-dashed border-muted bg-paper text-muted',
};

export function ProvenanceTag({ prov, children, className = '' }: { prov: Prov; children?: ReactNode; className?: string }) {
  return (
    <span
      className={`label inline-flex shrink-0 items-center gap-[8px] px-[12px] py-[4px] leading-none ${SHAPE[prov]} ${className}`}
      data-prov={prov}
    >
      {prov === 'synthetic' && <span aria-hidden className="hatch inline-block h-[16px] w-[16px] border-2 border-ink" />}
      <span className="sr-only">provenance: </span>
      {children ?? PROV_LABEL[prov]}
    </span>
  );
}
