import { useEffect, useMemo, useRef } from 'react';
import { Axis } from './Axis';
import { fieldVar } from './fields';
import { LABEL_STYLE, SR_ONLY, linear, useWidth } from './scales';

export interface ScatterPoint {
  id: string;
  x: number;
  y: number;
  /** colour var name (writer, translator, matcher, llm, extension, baseline). Default: ink. */
  color?: string;
  /** fill = solid dot, ring = hollow dot. A shape difference so colour is never the only signal. */
  kind?: 'fill' | 'ring';
  label?: string;
}

export interface ScatterPlotProps {
  points: ScatterPoint[];
  xDomain: [number, number];
  yDomain: [number, number];
  xLabel?: string;
  yLabel?: string;
  height?: number;
  r?: number;
  selectedId?: string | null;
  onSelect?: (id: string | null) => void;
  /** switch to a canvas layer above this many points (default 500) */
  canvasAbove?: number;
  summary: string;
}

const M = { l: 72, r: 16, t: 12, b: 64 };

/** Plain scatter. Dots are circles (one of the few places circles are allowed). Above `canvasAbove` points the dots paint on a canvas; axes and the selection stay SVG. */
export function ScatterPlot({ points, xDomain, yDomain, xLabel, yLabel, height = 420, r = 5, selectedId, onSelect, canvasAbove = 500, summary }: ScatterPlotProps) {
  const [ref, W] = useWidth<HTMLDivElement>(640);
  const sx = useMemo(() => linear(xDomain, [M.l, Math.max(M.l + 80, W - M.r)]), [xDomain[0], xDomain[1], W]); // eslint-disable-line react-hooks/exhaustive-deps
  const sy = useMemo(() => linear(yDomain, [height - M.b, M.t]), [yDomain[0], yDomain[1], height]); // eslint-disable-line react-hooks/exhaustive-deps
  const useCanvas = points.length > canvasAbove;
  const cv = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!useCanvas) return;
    const c = cv.current;
    if (!c) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = Math.round(W * dpr);
    c.height = Math.round(height * dpr);
    const g = c.getContext('2d');
    if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, height);
    const cs = getComputedStyle(c);
    const chan = (n: string) => cs.getPropertyValue(n).trim().split(/\s+/).join(',');
    const ink = `rgb(${chan('--ink')})`;
    const paper = `rgb(${chan('--paper')})`;
    g.lineWidth = 1.5;
    for (const p of points) {
      const x = sx(p.x);
      const y = sy(p.y);
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      const col = p.color ? `rgb(${chan(`--${p.color}`)})` : ink;
      if (p.kind === 'ring') {
        g.fillStyle = paper;
        g.fill();
        g.strokeStyle = col === ink ? ink : ink;
        g.stroke();
      } else {
        g.fillStyle = col;
        g.fill();
        g.strokeStyle = ink;
        g.stroke();
      }
    }
  }, [useCanvas, points, W, height, sx, sy, r]);

  const pick = (ev: React.MouseEvent<Element>) => {
    if (!onSelect) return;
    const box = ev.currentTarget.getBoundingClientRect();
    const k = box.width ? (ev.currentTarget as HTMLElement).clientWidth / box.width || 1 : 1; // undo the stage's scale transform
    const mx = (ev.clientX - box.left) * k;
    const my = (ev.clientY - box.top) * k;
    let best: string | null = null;
    let bd = (r + 8) ** 2;
    for (const p of points) {
      const d = (sx(p.x) - mx) ** 2 + (sy(p.y) - my) ** 2;
      if (d < bd) {
        bd = d;
        best = p.id;
      }
    }
    onSelect(best);
  };

  const sel = selectedId ? points.find((p) => p.id === selectedId) : undefined;

  return (
    <div ref={ref} style={{ position: 'relative', height }}>
      {useCanvas && <canvas ref={cv} aria-hidden="true" style={{ position: 'absolute', inset: 0, width: W, height }} />}
      <svg
        role="img"
        aria-label={summary}
        width="100%"
        height={height}
        viewBox={`0 0 ${W} ${height}`}
        style={{ position: 'absolute', inset: 0, overflow: 'visible', cursor: onSelect ? 'crosshair' : undefined }}
        onClick={pick}
      >
        <Axis scale={sx} y={height - M.b} label={xLabel} />
        <Axis orient="left" scale={sy} x={M.l} label={yLabel} />
        {!useCanvas &&
          points.map((p) => (
            <circle
              key={p.id}
              cx={sx(p.x)}
              cy={sy(p.y)}
              r={r}
              fill={p.kind === 'ring' ? 'rgb(var(--paper))' : p.color ? fieldVar(p.color) : 'rgb(var(--ink))'}
              stroke="rgb(var(--ink))"
              strokeWidth={1.5}
            />
          ))}
        {sel && (
          <g>
            <line x1={M.l} x2={sx(sel.x)} y1={sy(sel.y)} y2={sy(sel.y)} stroke="rgb(var(--ink))" strokeWidth={2} />
            <line x1={sx(sel.x)} x2={sx(sel.x)} y1={sy(sel.y)} y2={height - M.b} stroke="rgb(var(--ink))" strokeWidth={2} />
            <circle cx={sx(sel.x)} cy={sy(sel.y)} r={r + 5} fill="none" stroke="rgb(var(--ink))" strokeWidth={3} />
            {sel.label ? (
              <text x={Math.min(W - 8, sx(sel.x) + r + 12)} y={sy(sel.y) - r - 10} fill="rgb(var(--ink))" style={LABEL_STYLE}>{sel.label}</text>
            ) : null}
          </g>
        )}
      </svg>
      <table style={SR_ONLY}>
        <caption>{summary}</caption>
        <tbody>
          {points.slice(0, 200).map((p) => (
            <tr key={p.id}>
              <th scope="row">{p.label ?? p.id}</th>
              <td>{p.x}</td>
              <td>{p.y}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
