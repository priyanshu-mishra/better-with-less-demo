import { useEffect, useRef, useState, type RefObject, type CSSProperties } from 'react';
import { scaleLinear, scaleLog, type ScaleLinear, type ScaleLogarithmic } from 'd3-scale';
import { ticks as d3ticks } from 'd3-array';

export { scaleLinear, scaleLog };
export type NumScale = ScaleLinear<number, number> | ScaleLogarithmic<number, number>;

/** Linear scale clamped to its domain. */
export const linear = (domain: [number, number], range: [number, number]) => scaleLinear().domain(domain).range(range).clamp(true);
/** Log scale clamped to its domain (domain values must be > 0). */
export const logScale = (domain: [number, number], range: [number, number]) => scaleLog().domain(domain).range(range).clamp(true);

/** Powers of ten inside a log domain: 0.01, 0.1, 1, 10 ... */
export function decadeTicks(domain: [number, number]): number[] {
  const out: number[] = [];
  const lo = Math.ceil(Math.log10(domain[0]) - 1e-9);
  const hi = Math.floor(Math.log10(domain[1]) + 1e-9);
  for (let e = lo; e <= hi; e++) out.push(Number((10 ** e).toPrecision(12)));
  return out;
}

export const linearTicks = (domain: [number, number], count = 5) => d3ticks(domain[0], domain[1], count);

/** Compact tick label: 1000 -> "1,000", 0.01 -> "0.01", 1e6 -> "1M" (when `si`). */
export function tickLabel(v: number, si = false): string {
  if (si) {
    if (v >= 1e9) return `${v / 1e9}B`;
    if (v >= 1e6) return `${v / 1e6}M`;
    if (v >= 1e3) return `${v / 1e3}K`;
  }
  if (v >= 1000) return v.toLocaleString('en-US');
  return String(Number(v.toPrecision(6)));
}

/** Container layout width (offsetWidth: unaffected by the presenter stage's scale transform), tracked with ResizeObserver. Falls back to `initial` before the first measure. */
export function useWidth<T extends HTMLElement>(initial = 640): [RefObject<T>, number] {
  const ref = useRef<T>(null);
  const [w, setW] = useState(initial);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setW(Math.max(160, Math.round(el.offsetWidth)));
    read();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

/** Visually hidden, still read by assistive tech. */
export const SR_ONLY: CSSProperties = {
  display: 'block', position: 'absolute', width: 1, height: 1, padding: 0, margin: -1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap', border: 0,
};

/** Shared label typography for SVG text: label type, narrow caps. */
export const LABEL_STYLE: CSSProperties = {
  fontFamily: 'var(--font-sans, "Archivo Variable", Archivo, Arial, sans-serif)',
  fontSize: 'var(--t-label, 14px)',
  fontWeight: 600,
  letterSpacing: '0.04em',
  fontVariationSettings: '"wdth" 75',
  textTransform: 'uppercase',
  fontVariantNumeric: 'tabular-nums',
};

export const VALUE_STYLE: CSSProperties = {
  fontFamily: 'var(--font-sans, "Archivo Variable", Archivo, Arial, sans-serif)',
  fontSize: 'calc(var(--t-label, 14px) * 1.3)',
  fontWeight: 600,
  fontVariantNumeric: 'tabular-nums',
  letterSpacing: '-0.01em',
};

/** Numeric size of `--t-label` for layout maths (we cannot read a CSS var in SVG geometry). Presenter 18, reader 14. */
export function readLabelPx(el: Element | null): number {
  try {
    if (!el) return 14;
    const v = getComputedStyle(el).getPropertyValue('--t-label').trim();
    const n = parseFloat(v);
    return Number.isFinite(n) && v.endsWith('px') ? n : 14;
  } catch {
    return 14;
  }
}
