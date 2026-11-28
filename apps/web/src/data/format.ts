/** Fraction (0..1) to percent string. 0.9578 -> "95.8%". Use paperPct for values already on a 0..100 scale. */
export function pct(x: number | null | undefined, dp = 1): string {
  if (x == null || Number.isNaN(x)) return '–';
  return `${(x * 100).toFixed(dp)}%`;
}

/** A value already on the 0..100 scale (the paper tables). 72.89 -> "72.9%". */
export function paperPct(x: number | null | undefined, dp = 1): string {
  if (x == null || Number.isNaN(x)) return '–';
  return `${x.toFixed(dp)}%`;
}

/** Milliseconds with sensible precision: 735 ms, 95.0 ms, 3.05 ms. */
export function ms(x: number | null | undefined): string {
  if (x == null || Number.isNaN(x)) return '–';
  if (x >= 100) return `${x.toFixed(0)} ms`;
  if (x >= 10) return `${x.toFixed(1)} ms`;
  return `${x.toFixed(2)} ms`;
}

function trim(s: string): string {
  if (!s.includes('.')) return s;
  let end = s.length;
  while (end > 0 && s[end - 1] === '0') end--;
  if (s[end - 1] === '.') end--;
  return s.slice(0, end);
}

/** Parameter count from millions: 1.72 -> "1.72M", 494.03 -> "494M", 8000 -> "8B", 0 -> "0". */
export function params(m: number | null | undefined): string {
  if (m == null || Number.isNaN(m)) return '–';
  if (m === 0) return '0';
  if (m >= 1000) return `${trim((m / 1000).toFixed(2))}B`;
  if (m >= 100) return `${Math.round(m)}M`;
  return `${trim(m.toFixed(2))}M`;
}

/** Ratio of a to b, two significant figures once large: 494.03 / 1.72 -> "≈290×", 8000 / 1.72 -> "≈4,700×". */
export function times(a: number, b: number): string {
  if (!b || !Number.isFinite(a / b)) return '–';
  const r = a / b;
  let shown: string;
  if (r >= 100) {
    const mag = Math.pow(10, Math.floor(Math.log10(r)) - 1);
    shown = (Math.round(r / mag) * mag).toLocaleString('en-US');
  } else if (r >= 10) {
    shown = String(Math.round(r));
  } else {
    shown = trim(r.toFixed(1));
  }
  return `≈${shown}×`;
}

export const int = (n: number): string => n.toLocaleString('en-US');

export function usd(n: number, compact = false): string {
  if (compact) {
    if (Math.abs(n) >= 1_000_000) return `$${trim((n / 1_000_000).toFixed(1))}M`;
    if (Math.abs(n) >= 1_000) return `$${trim((n / 1_000).toFixed(1))}K`;
  }
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: n < 10 ? 2 : 0 });
}
