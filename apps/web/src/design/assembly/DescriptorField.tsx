import { forwardRef, type CSSProperties } from 'react';
import { modelInfo } from '@/data/models';
import { Pictogram } from '../pictograms';
import { useWidth } from '../charts/scales';
import { rampInk } from '../charts/ramp';
import type { DescriptorCell } from './cells';

export { cellsFromAttention, cellsFromNoiseTags, alignTokens, normalizeToken, type CellState, type DescriptorCell, type NoiseTags } from './cells';

export const MAX_CELLS = 22;
const ZIP_CELLS = 5;

const SIZES = {
  hero: { cw: 42, ch: 80, font: 64, bar: 8 },
  md: { cw: 40, ch: 56, font: 40, bar: 6 },
  sm: { cw: 24, ch: 36, font: 24, bar: 4 },
} as const;

export interface DescriptorFieldProps {
  /** verbatim descriptor, exactly as printed */
  text: string;
  zip?: string;
  /** per-character state; length should match `text` (extra entries are ignored, missing ones are idle) */
  cells?: DescriptorCell[];
  size: 'hero' | 'md' | 'sm';
  /** registry id: the stem fill takes this model's colour. Default writer. */
  model?: string;
  /** show the ink underline bar (the one ramp) for cells that carry an intensity. Default true. */
  showIntensity?: boolean;
  /** pad to 22 empty cells so the field keeps its width (default true) */
  padToWidth?: boolean;
  className?: string;
  style?: CSSProperties;
}

const MONO = '"Martian Mono Variable", "Martian Mono", ui-monospace, "SF Mono", Menlo, monospace';

/** Up to 22 cells, one per character, 2 px ink rules between, state shown by mark as well as colour. */
export const DescriptorField = forwardRef<HTMLDivElement, DescriptorFieldProps>(function DescriptorField(
  { text, zip, cells, size, model = 'prop_decoder', showIntensity = true, padToWidth = true, className, style },
  ref,
) {
  const [wrap, W] = useWidth<HTMLDivElement>(900);
  const base = SIZES[size];
  const color = modelInfo(model).color;
  const chars = Array.from(text);
  const shown = chars.slice(0, MAX_CELLS);
  const overflow = chars.length - shown.length;
  const slots = padToWidth ? MAX_CELLS : shown.length;
  /* narrow containers: the ZIP wraps under the receipt instead of squeezing 28 cells into a phone */
  const stacked = !!zip && W < 560;
  const zipCols = zip && !stacked ? ZIP_CELLS + 1 : 0;
  const gap = zip && !stacked ? Math.round(base.cw * 0.5) : 0;
  const capW = overflow > 0 ? Math.round(base.cw * 0.9) : 0;
  /* stacked: the field wraps to two equal rows so each cell stays a legible module on a phone */
  const perRow = stacked ? Math.ceil(slots / 2) : slots;
  const fit = Math.floor((W - gap - capW - 8) / (perRow + zipCols));
  const cw = Math.max(14, Math.min(stacked ? 32 : base.cw, fit));
  const k = cw / base.cw;
  const ch = Math.round(base.ch * k);
  const font = Math.max(14, Math.round(base.font * k));
  const bar = Math.max(3, Math.round(base.bar * k));
  /** text on a model field: navy on the light fields, white on electric blue, in both themes */
  const onFieldVar = color === 'llm' ? '--white' : '--navy';
  const onField = `rgb(var(${onFieldVar}))`;
  const hatchBg = 'repeating-linear-gradient(45deg, rgb(var(--baseline)) 0 2px, transparent 2px 7px)';

  const cellStyle = (state: string, last: boolean, row2 = false): CSSProperties => ({
    position: 'relative',
    width: cw,
    height: ch,
    boxSizing: 'border-box',
    display: 'grid',
    placeItems: 'center',
    borderRight: last ? 0 : '2px solid rgb(var(--ink))',
    borderTop: stacked && row2 ? '2px solid rgb(var(--ink))' : 0,
    fontFamily: MONO,
    fontVariationSettings: '"wdth" 87.5',
    fontWeight: 500,
    fontSize: font,
    lineHeight: 1,
    fontVariantNumeric: 'tabular-nums',
    color: state === 'stem' ? onField : state === 'noise' ? 'rgb(var(--ink-muted))' : 'rgb(var(--ink))',
    background: state === 'stem' ? `rgb(var(--${color}))` : state === 'noise' ? hatchBg : 'transparent',
  });

  const renderCell = (i: number, ch_: string | undefined, c: DescriptorCell | undefined, last: boolean) => {
    // (cell index i, character, state, last-in-row)
    const state = c?.state ?? 'idle';
    const isSpace = ch_ === ' ';
    const barOn = showIntensity && c?.intensity != null && c.intensity > 0 && !isSpace;
    return (
      <div key={i} data-cell={i} data-state={isSpace ? 'idle' : state} style={cellStyle(isSpace ? 'idle' : state, last, stacked && i < 100 && i >= perRow)}>
        {ch_ === undefined ? null : isSpace ? (
          <span aria-hidden="true" style={{ width: Math.max(4, Math.round(8 * k)), height: Math.max(4, Math.round(8 * k)), borderRadius: '50%', background: 'rgb(var(--ink-muted))' }} />
        ) : (
          <span
            style={
              state === 'hash'
                ? { textDecoration: 'underline dotted', textDecorationThickness: Math.max(2, Math.round(4 * k)), textUnderlineOffset: Math.round(8 * k) }
                : undefined
            }
          >
            {ch_}
          </span>
        )}
        {barOn && <span aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: bar, background: `rgb(var(${state === 'stem' ? onFieldVar : '--ink'}) / ${rampInk(c!.intensity!)})` }} />}
      </div>
    );
  };

  return (
    <div ref={wrap} className={className} style={{ width: '100%', ...style }}>
      <div ref={ref} style={{ display: 'flex', flexWrap: stacked ? 'wrap' : 'nowrap', alignItems: 'flex-end', gap: stacked ? 8 : gap }}>
        <div role="group" aria-label={`descriptor: ${text}`} style={{ display: stacked ? 'grid' : 'flex', gridTemplateColumns: stacked ? `repeat(${perRow}, ${cw}px)` : undefined, border: '2px solid rgb(var(--ink))', background: 'rgb(var(--paper))' }} data-descriptor data-stacked={stacked || undefined}>
          {Array.from({ length: slots }, (_, i) => renderCell(i, shown[i], cells?.[i], stacked ? i % perRow === perRow - 1 : i === slots - 1 && overflow === 0))}
          {overflow > 0 && (
            <div
              aria-label={`truncated at ${MAX_CELLS} characters, ${overflow} more`}
              role="img"
              style={{ width: stacked ? undefined : capW, gridColumn: stacked ? '1 / -1' : undefined, height: ch, borderLeft: stacked ? 0 : '2px solid rgb(var(--ink))', borderTop: stacked ? '2px solid rgb(var(--ink))' : 0, display: 'grid', placeItems: 'center', background: hatchBg, position: 'relative' }}
            >
              <svg width={Math.round(capW * 0.5)} height={Math.round(capW * 0.5)} viewBox="0 0 8 8" aria-hidden="true">
                <path d="M1 7 L7 1" stroke="rgb(var(--ink))" strokeWidth={1.5} strokeLinecap="round" />
              </svg>
            </div>
          )}
        </div>
        {zip && (
          <div role="group" aria-label={`zip code ${zip}`} style={{ display: 'flex', border: '2px solid rgb(var(--ink))', background: 'rgb(var(--paper))' }} data-zip>
            <div style={{ ...cellStyle('idle', false), width: cw }}>
              <Pictogram name="zip" size={Math.max(24, Math.round(cw * 0.72))} decorative />
            </div>
            {Array.from({ length: ZIP_CELLS }, (_, i) => renderCell(100 + i, zip[i], undefined, i === ZIP_CELLS - 1))}
          </div>
        )}
      </div>
      {overflow > 0 && (
        <div style={{ marginTop: 8, fontSize: 'var(--t-label, 14px)', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', fontVariationSettings: '"wdth" 75', color: 'rgb(var(--ink-muted))' }}>
          truncated at {MAX_CELLS}, {overflow} more not shown
        </div>
      )}
    </div>
  );
});
