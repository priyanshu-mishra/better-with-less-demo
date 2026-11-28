import { useMemo } from 'react';
import { modelInfo } from '@/data/models';
import { Axis } from './Axis';
import { fieldVar, HatchDef } from './fields';
import { LABEL_STYLE, VALUE_STYLE, SR_ONLY, linear, logScale, tickLabel, useWidth } from './scales';

export interface DumbbellRow {
  id: string;
  label: string;
  /** the two ends, in data units (e.g. parameters in millions) */
  a: number;
  b: number;
  aLabel?: string;
  bLabel?: string;
  /** registry ids, for the end-marker colour. */
  aModel?: string;
  bModel?: string;
  /** printed in the middle of the connecting rule, e.g. "≈4,700×" */
  gapLabel?: string;
}

export interface DumbbellProps {
  rows: DumbbellRow[];
  /** log scale (default true): parameters span six orders of magnitude */
  log?: boolean;
  domain?: [number, number];
  axisLabel?: string;
  /** SI tick labels (K, M, B) for a million-based axis */
  si?: boolean;
  labelWidth?: number;
  rowHeight?: number;
  summary: string;
}

const R = 11;

/** Two ends joined by a 2 px ink rule. Ends are circles: the field of their model, ringed in ink. Log x by default. */
export function Dumbbell({ rows, log = true, domain, axisLabel, si, labelWidth = 220, rowHeight = 72, summary }: DumbbellProps) {
  const [ref, W] = useWidth<HTMLDivElement>(720);
  const all = rows.flatMap((r) => [r.a, r.b]).filter((v) => v > 0);
  const dom: [number, number] = domain ?? (log ? [10 ** Math.floor(Math.log10(Math.min(...all))), 10 ** Math.ceil(Math.log10(Math.max(...all)))] : [0, Math.max(...all)]);
  const left = labelWidth;
  const right = 40;
  const sx = useMemo(() => (log ? logScale(dom, [left, Math.max(left + 80, W - right)]) : linear(dom, [left, Math.max(left + 80, W - right)])), [log, dom[0], dom[1], left, W]); // eslint-disable-line react-hooks/exhaustive-deps
  const H = rows.length * rowHeight + 72;
  const hatchColors = new Set<string>();
  const paintOf = (id?: string) => {
    const info = id ? modelInfo(id) : undefined;
    const color = info?.color ?? 'baseline';
    if (info?.pattern === 'hatch') hatchColors.add(color);
    return { color, pattern: info?.pattern ?? 'solid' };
  };

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <svg role="img" aria-label={summary} width="100%" height={H} viewBox={`0 0 ${W} ${H}`} style={{ display: 'block', overflow: 'visible' }}>
        <defs>
          {['writer', 'translator', 'matcher', 'llm', 'extension', 'baseline'].map((c) => (
            <HatchDef key={c} id={`dbh-${c}`} color={c} />
          ))}
        </defs>
        {rows.map((r, i) => {
          const cy = i * rowHeight + rowHeight / 2;
          const xa = sx(r.a);
          const xb = sx(r.b);
          const [x0, x1] = xa < xb ? [xa, xb] : [xb, xa];
          const pa = paintOf(r.aModel);
          const pb = paintOf(r.bModel);
          const dot = (x: number, p: { color: string; pattern: string }, lab: string | undefined, above: boolean) => (
            <g>
              <circle
                cx={x}
                cy={cy}
                r={R}
                fill={p.pattern === 'outline' ? 'rgb(var(--paper))' : p.pattern === 'hatch' ? `url(#dbh-${p.color})` : fieldVar(p.color)}
                stroke="rgb(var(--ink))"
                strokeWidth={2}
              />
              {lab ? (
                <text x={x} y={cy + (above ? -R - 10 : R + 24)} textAnchor="middle" fill="rgb(var(--ink))" style={VALUE_STYLE}>{lab}</text>
              ) : null}
            </g>
          );
          return (
            <g key={r.id}>
              <text x={0} y={cy} dy="0.35em" fill="rgb(var(--ink))" style={{ ...LABEL_STYLE, textTransform: 'none', letterSpacing: '0.01em', fontVariationSettings: '"wdth" 100' }}>{r.label}</text>
              <line x1={x0} x2={x1} y1={cy} y2={cy} stroke="rgb(var(--ink))" strokeWidth={2} />
              {r.gapLabel ? (
                x1 - x0 > r.gapLabel.length * 11 + 2 * R + 24 ? (
                  <text x={(x0 + x1) / 2} y={cy - 12} textAnchor="middle" fill="rgb(var(--ink))" style={LABEL_STYLE}>{r.gapLabel}</text>
                ) : (
                  <text x={x1 + R + 12} y={cy} dy="0.35em" fill="rgb(var(--ink))" style={LABEL_STYLE}>{r.gapLabel}</text>
                )
              ) : null}
              {dot(xa, pa, r.aLabel, xa <= xb)}
              {dot(xb, pb, r.bLabel, xa > xb)}
            </g>
          );
        })}
        <Axis scale={sx} x={0} y={rows.length * rowHeight + 8} label={axisLabel} format={(v) => tickLabel(v, si)} />
      </svg>
      <table style={SR_ONLY}>
        <caption>{summary}</caption>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <th scope="row">{r.label}</th>
              <td>{r.aLabel ?? r.a}</td>
              <td>{r.bLabel ?? r.b}</td>
              {r.gapLabel ? <td>{r.gapLabel}</td> : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
