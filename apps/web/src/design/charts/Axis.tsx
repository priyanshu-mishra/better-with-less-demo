import { LABEL_STYLE, decadeTicks, linearTicks, tickLabel, type NumScale } from './scales';

export interface AxisProps {
  orient?: 'bottom' | 'left';
  scale: NumScale;
  /** explicit tick values; default: decades for a log scale, ~5 nice ticks otherwise */
  ticks?: number[];
  format?: (v: number) => string;
  /** axis title, set in label type */
  label?: string;
  /** length of optional 1 px muted gridlines at major ticks (px). Omit for none. */
  grid?: number;
  /** append "log scale" to the title (set automatically for log scales) */
  log?: boolean;
  x?: number;
  y?: number;
  /** pixels of space between the baseline and tick labels */
  labelOffset?: number;
}

const isLog = (s: NumScale) => typeof (s as unknown as { base?: unknown }).base === 'function';

/** Label type, a 2 px ink baseline, short ticks, no gridlines unless asked. */
export function Axis({ orient = 'bottom', scale, ticks, format, label, grid, log, x = 0, y = 0, labelOffset = 10 }: AxisProps) {
  const dom = scale.domain() as [number, number];
  const rng = scale.range() as [number, number];
  const lg = log ?? isLog(scale);
  const tv = ticks ?? (lg ? decadeTicks(dom) : linearTicks(dom, 5));
  const fmt = format ?? ((v: number) => tickLabel(v));
  const title = label ? (lg ? `${label} · log scale` : label) : lg ? 'log scale' : undefined;
  const ink = 'rgb(var(--ink))';

  if (orient === 'left') {
    return (
      <g transform={`translate(${x},${y})`}>
        <line x1={0} x2={0} y1={rng[0]} y2={rng[1]} stroke={ink} strokeWidth={2} />
        {tv.map((v) => {
          const py = scale(v);
          return (
            <g key={v} transform={`translate(0,${py})`}>
              {grid ? <line x1={0} x2={grid} stroke="rgb(var(--ink-muted) / 0.35)" strokeWidth={1} /> : null}
              <line x1={-6} x2={0} stroke={ink} strokeWidth={2} />
              <text x={-labelOffset - 6} dy="0.35em" textAnchor="end" fill={ink} style={LABEL_STYLE}>{fmt(v)}</text>
            </g>
          );
        })}
        {title ? (
          <text transform={`translate(${-labelOffset - 56},${(rng[0] + rng[1]) / 2}) rotate(-90)`} textAnchor="middle" fill="rgb(var(--ink-muted))" style={LABEL_STYLE}>{title}</text>
        ) : null}
      </g>
    );
  }

  return (
    <g transform={`translate(${x},${y})`}>
      <line x1={rng[0]} x2={rng[1]} y1={0} y2={0} stroke={ink} strokeWidth={2} />
      {tv.map((v) => {
        const px = scale(v);
        return (
          <g key={v} transform={`translate(${px},0)`}>
            {grid ? <line y1={0} y2={-grid} stroke="rgb(var(--ink-muted) / 0.35)" strokeWidth={1} /> : null}
            <line y1={0} y2={6} stroke={ink} strokeWidth={2} />
            <text y={labelOffset + 14} textAnchor="middle" fill={ink} style={LABEL_STYLE}>{fmt(v)}</text>
          </g>
        );
      })}
      {title ? (
        <text x={(rng[0] + rng[1]) / 2} y={labelOffset + 40} textAnchor="middle" fill="rgb(var(--ink-muted))" style={LABEL_STYLE}>{title}</text>
      ) : null}
    </g>
  );
}
