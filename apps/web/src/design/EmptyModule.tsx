import type { CSSProperties } from 'react';

/** Absent data holds its slot as a dashed module and says what is missing and why. Never a spinner. */
export function EmptyModule({
  label,
  reason,
  w,
  h,
  className = '',
}: {
  label: string;
  reason?: string;
  w?: number | string;
  h?: number | string;
  className?: string;
}) {
  const style: CSSProperties = { width: w, height: h };
  return (
    <div
      role="group"
      aria-label={reason ? `${label}: ${reason}` : label}
      style={style}
      className={`flex min-h-[96px] flex-col items-start justify-center gap-[4px] border-2 border-dashed border-muted p-m2 text-muted ${className}`}
    >
      <span className="label">{label}</span>
      {reason && <span className="text-body">{reason}</span>}
    </div>
  );
}
