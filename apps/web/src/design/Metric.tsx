import type { ReactNode } from 'react';
import type { Prov } from '@/types';
import { ProvenanceTag } from './ProvenanceTag';

/** A measured number, its unit, a plain label and its provenance. Never presented without a tag. */
export function Metric({
  value,
  unit,
  prov,
  label,
  large = false,
  className = '',
}: {
  value: ReactNode;
  unit?: string;
  prov: Prov;
  label: string;
  large?: boolean;
  className?: string;
}) {
  return (
    <div className={`flex min-w-0 flex-col gap-m1 ${className}`}>
      <div className="flex items-baseline gap-m1">
        <span className={large ? 'figure-lg' : 'figure'}>{value}</span>
        {unit && <span className="text-heading text-ink">{unit}</span>}
      </div>
      <div className="flex flex-wrap items-center gap-m1">
        <span className="label text-muted">{label}</span>
        <ProvenanceTag prov={prov} />
      </div>
    </div>
  );
}
