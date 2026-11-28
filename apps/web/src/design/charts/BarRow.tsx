import { type ReactNode, useEffect, useRef, useState } from 'react';
import { usePaint } from './fields';
import { linear, SR_ONLY, useWidth, tickLabel } from './scales';
import { Axis } from './Axis';

export interface BarDatum {
  id?: string;
  label: string;
  value: number;
  /** printed value, e.g. "95.8%". Defaults to the number. */
  valueLabel?: string;
  /** registry id: field colour, pattern and the written name come from here */
  modelId?: string;
  /** override the field colour var (e.g. "writer") */
  color?: string;
  pattern?: 'solid' | 'outline' | 'hatch';
  /** small trailing node after the value, e.g. a ProvenanceTag */
  tag?: ReactNode;
  /** draw the bar as an empty dashed module (data pending), with `pendingLabel` as the value text */
  pending?: boolean;
  pendingLabel?: string;
}

export interface BarRowProps extends BarDatum {
  /** bar domain; value maps onto [min, max] across the bar track */
  min?: number;
  max: number;
  /** px */
  labelWidth?: number;
  valueWidth?: number;
  height?: number;
  emphasis?: boolean;
}

/** One horizontal bar: label, field + 2 px edge, direct value. The pattern encodes the model variant, never colour alone. */
export function BarRow({ label, value, valueLabel, modelId, color, pattern, tag, pending, pendingLabel, min = 0, max, labelWidth = 200, valueWidth = 96, height = 40, emphasis }: BarRowProps) {
  const track = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(300);
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const read = () => setW(Math.max(40, Math.round(el.offsetWidth)));
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const { paint, defs } = usePaint(modelId, { color, pattern });
  const sx = linear([min, max], [0, Math.max(0, w - 4)]);
  const bw = pending ? Math.max(0, w - 4) : Math.max(0, sx(value));

  return (
    <div
      style={{ display: 'grid', gridTemplateColumns: `${labelWidth}px minmax(0,1fr) ${valueWidth}px`, alignItems: 'center', columnGap: 16, minHeight: height }}
      data-chart-row
    >
      <div style={{ fontSize: 'var(--t-label, 14px)', lineHeight: 1.25, fontWeight: 600, color: 'rgb(var(--ink))', letterSpacing: '0.02em' }}>{label}</div>
      <div ref={track} style={{ height: height - 8 }}>
        <svg width="100%" height={height - 8} aria-hidden="true" style={{ display: 'block', overflow: 'visible' }}>
          <defs>{defs}</defs>
          {pending ? (
            <rect x={1} y={1} width={Math.max(0, w - 2)} height={height - 10} fill="none" stroke="rgb(var(--ink-muted))" strokeWidth={2} strokeDasharray="8 6" />
          ) : (
            <rect x={1} y={1} width={Math.max(2, bw)} height={height - 10} fill={paint.fill} stroke={paint.stroke} strokeWidth={paint.strokeWidth} />
          )}
          {emphasis && !pending ? <rect x={1} y={height - 12} width={Math.max(2, bw)} height={4} fill="rgb(var(--ink))" /> : null}
        </svg>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontVariantNumeric: 'tabular-nums' }}>
        <span style={{ fontSize: 'calc(var(--t-label, 14px) * 1.4)', fontWeight: 600, letterSpacing: '-0.01em', color: pending ? 'rgb(var(--ink-muted))' : 'rgb(var(--ink))', lineHeight: 1, whiteSpace: 'nowrap' }}>
          {pending ? pendingLabel ?? 'pending' : valueLabel ?? tickLabel(value)}
        </span>
        {tag}
      </div>
    </div>
  );
}

export interface BarChartProps {
  rows: BarDatum[];
  /** shared domain max; defaults to the largest value */
  max?: number;
  min?: number;
  /** axis tick values under the bars, e.g. [0, 25, 50, 75, 100] */
  ticks?: number[];
  tickFormat?: (v: number) => string;
  axisLabel?: string;
  labelWidth?: number;
  valueWidth?: number;
  rowHeight?: number;
  /** one-sentence description for assistive tech (and the data table caption) */
  summary: string;
}

/** A stack of BarRows on one shared scale, with an optional axis. Includes a visually hidden data table. */
export function BarChart({ rows, max, min = 0, ticks, tickFormat, axisLabel, labelWidth = 200, valueWidth = 96, rowHeight = 40, summary }: BarChartProps) {
  const m = max ?? Math.max(...rows.filter((r) => !r.pending).map((r) => r.value), 1);
  const [ref, w] = useWidth<HTMLDivElement>(600);
  const trackW = Math.max(40, w - labelWidth - valueWidth - 32);
  const sx = linear([min, m], [0, trackW - 4]);
  return (
    <div style={{ position: 'relative' }}>
      <div role="img" aria-label={summary}>
        {rows.map((r, i) => (
          <BarRow key={r.id ?? `${r.label}-${i}`} {...r} min={min} max={m} labelWidth={labelWidth} valueWidth={valueWidth} height={rowHeight} />
        ))}
        {ticks ? (
          <div ref={ref} style={{ display: 'grid', gridTemplateColumns: `${labelWidth}px minmax(0,1fr) ${valueWidth}px`, columnGap: 16 }}>
            <span />
            <svg width="100%" height={axisLabel ? 56 : 32} aria-hidden="true" style={{ overflow: 'visible' }}>
              <Axis scale={sx} ticks={ticks} format={tickFormat} label={axisLabel} x={1} y={2} />
            </svg>
          </div>
        ) : (
          <div ref={ref} />
        )}
      </div>
      <table style={SR_ONLY}>
        <caption>{summary}</caption>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <th scope="row">{r.label}</th>
              <td>{r.pending ? r.pendingLabel ?? 'pending' : r.valueLabel ?? r.value}</td>
              {r.pattern ? <td>{r.pattern}</td> : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
