import { useMemo } from 'react';
import { ms as fmtMs } from '@/data/format';
import { modelInfo } from '@/data/models';
import { Axis } from './Axis';
import { fieldVar } from './fields';
import { LABEL_STYLE, SR_ONLY, logScale, tickLabel, useWidth } from './scales';

export interface RulerMark {
  id: string;
  label: string;
  /** milliseconds */
  value: number;
  valueLabel?: string;
  modelId?: string;
  color?: string;
  pattern?: 'solid' | 'outline' | 'hatch';
}

export interface LogRulerProps {
  marks: RulerMark[];
  /** default [0.01, 1000] ms */
  domain?: [number, number];
  /** the latency budget; default 100 ms. null hides it */
  sla?: number | null;
  slaLabel?: string;
  summary: string;
  /** label type size in px, for collision maths (presenter 18, reader 14) */
  labelPx?: number;
}

const SQ = 18;
const GAP = 3;

const HALO = { paintOrder: 'stroke', stroke: 'rgb(var(--paper))', strokeWidth: 7, strokeLinejoin: 'round' } as const;

/** A latency ruler on a log axis. Models sit as squares on the baseline (stacked when they crowd), labelled directly. The SLA is a fail-coloured tick with its written name. */
export function LogRuler({ marks, domain = [0.01, 1000], sla = 100, slaLabel, summary, labelPx = 16 }: LogRulerProps) {
  const [ref, W] = useWidth<HTMLDivElement>(720);
  const pad = 28;
  const sx = useMemo(() => logScale(domain, [pad, Math.max(pad + 120, W - pad)]), [domain[0], domain[1], W]); // eslint-disable-line react-hooks/exhaustive-deps

  const laid = useMemo(() => {
    const items = marks
      .map((m) => ({ m, x: sx(Math.max(domain[0], m.value)), text: `${m.label} ${m.valueLabel ?? fmtMs(m.value)}` }))
      .sort((a, b) => a.x - b.x);
    // squares stack upward when they crowd
    const lvlEnd: number[] = [];
    const withLevel = items.map((it) => {
      let lvl = 0;
      while ((lvlEnd[lvl] ?? -Infinity) > it.x - SQ / 2) lvl++;
      lvlEnd[lvl] = it.x + SQ / 2 + 2;
      return { ...it, lvl };
    });
    // labels pack into rows
    const rowEnd: number[] = [];
    return withLevel.map((it) => {
      const w = it.text.length * labelPx * 0.56 + 12;
      const x0 = Math.min(Math.max(it.x - w / 2, 0), Math.max(0, W - w));
      let row = 0;
      while ((rowEnd[row] ?? -Infinity) + 8 > x0) row++;
      rowEnd[row] = x0 + w;
      return { ...it, row, x0, w };
    });
  }, [marks, sx, W, labelPx, domain]);
  const rows = Math.max(1, ...laid.map((l) => l.row + 1));
  const levels = Math.max(1, ...laid.map((l) => l.lvl + 1));
  const ROW = labelPx * 1.9;
  const stack = levels * (SQ + GAP);
  const base = rows * ROW + stack + 28;
  const H = base + 64;
  const slaX = sla ? sx(sla) : null;

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <svg role="img" aria-label={summary} width="100%" height={H} viewBox={`0 0 ${W} ${H}`} style={{ display: 'block', overflow: 'visible' }}>
        {slaX != null && (
          <g>
            <line x1={slaX} x2={slaX} y1={6} y2={base + 10} stroke="rgb(var(--fail))" strokeWidth={4} />
            <text x={slaX + 10} y={16} fill="rgb(var(--fail-ink))" style={{ ...LABEL_STYLE, fontSize: labelPx, ...HALO }}>{slaLabel ?? `${tickLabel(sla!)} ms budget`}</text>
          </g>
        )}
        {laid.map(({ m, x, row, x0, w, lvl }) => {
          const info = m.modelId ? modelInfo(m.modelId) : undefined;
          const color = m.color ?? info?.color ?? 'baseline';
          const pattern = m.pattern ?? info?.pattern ?? 'solid';
          const sqTop = base - SQ - lvl * (SQ + GAP);
          const ly = base - stack - 14 - row * ROW;
          const clamped = m.value < domain[0];
          return (
            <g key={m.id}>
              <line x1={x} x2={x} y1={ly + 6} y2={base} stroke="rgb(var(--ink))" strokeWidth={2} />
              <rect
                x={x - SQ / 2}
                y={sqTop}
                width={SQ}
                height={SQ}
                fill={pattern === 'outline' ? 'rgb(var(--paper))' : fieldVar(color)}
                stroke="rgb(var(--ink))"
                strokeWidth={2}
              />
              {pattern === 'hatch' && <path d={`M${x - SQ / 2} ${sqTop + SQ} L${x + SQ / 2} ${sqTop}`} stroke="rgb(var(--ink))" strokeWidth={2} />}
              {clamped && <path d={`M${x - SQ / 2 - 8} ${sqTop + SQ / 2} l-6 -5 m6 5 l-6 5`} stroke="rgb(var(--ink))" strokeWidth={2} fill="none" />}
              <text x={x0 + w / 2} y={ly} textAnchor="middle" fill="rgb(var(--ink))" style={{ ...LABEL_STYLE, fontSize: labelPx, textTransform: 'none', letterSpacing: '0.01em', fontVariationSettings: '"wdth" 100', ...HALO }}>
                {m.label} <tspan style={{ fontWeight: 400, fontVariantNumeric: 'tabular-nums' }}>{m.valueLabel ?? fmtMs(m.value)}</tspan>
              </text>
            </g>
          );
        })}
        <Axis scale={sx} x={0} y={base} label="latency, ms" format={(v) => tickLabel(v)} />
      </svg>
      <table style={SR_ONLY}>
        <caption>{summary}</caption>
        <tbody>
          {marks.map((m) => (
            <tr key={m.id}>
              <th scope="row">{m.label}</th>
              <td>{m.valueLabel ?? fmtMs(m.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
