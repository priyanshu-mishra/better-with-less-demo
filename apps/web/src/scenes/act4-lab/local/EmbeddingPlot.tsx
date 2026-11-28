import { useMemo } from 'react';
import type { EmbeddingPoint } from '@/types';
import { linear } from '@/design/charts/scales';
import { useBox } from './useBox';

export interface EmbeddingPlotProps {
  points: EmbeddingPoint[];
  showReceipts: boolean;
  /** group id to highlight; null shows everything evenly */
  focus: string | null;
  selected: EmbeddingPoint | null;
  onSelect: (p: EmbeddingPoint | null) => void;
  xLabel: string;
  yLabel: string;
  present: boolean;
  summary: string;
}

const M = { l: 64, r: 24, t: 16, b: 48 };
const SQ = 14;

interface Rect { x0: number; y0: number; x1: number; y1: number }
const hit = (a: Rect, b: Rect) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;

/** The Matcher's space in two principal components. Anchors are ink squares; receipts are dots; a receipt whose nearest
 *  anchor is the wrong merchant gets a fail ring and a cross. Pure SVG: 198 points need nothing more. */
export function EmbeddingPlot({ points, showReceipts, focus, selected, onSelect, xLabel, yLabel, present, summary }: EmbeddingPlotProps) {
  const [ref, { w: W, h: H }] = useBox<HTMLDivElement>();
  const font = present ? 18 : 14;

  const { sx, sy } = useMemo(() => {
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    const px = (Math.max(...xs) - Math.min(...xs)) * 0.06 || 0.1;
    const py = (Math.max(...ys) - Math.min(...ys)) * 0.1 || 0.1;
    return {
      sx: linear([Math.min(...xs) - px, Math.max(...xs) + px], [M.l, Math.max(M.l + 80, W - M.r)]),
      sy: linear([Math.min(...ys) - py, Math.max(...ys) + py], [H - M.b, M.t]),
    };
  }, [points, W, H]);

  const anchors = points.filter((p) => p.kind === 'canonical');
  const receipts = points.filter((p) => p.kind === 'txn');
  const anchorById = new Map(anchors.map((a) => [a.merchant_id, a]));
  const dim = (g: string) => focus != null && g !== focus;

  /** greedy label placement: focus group first, then the rest. Each label tries right, left, above, below. */
  const labels = useMemo(() => {
    const placed: Rect[] = [];
    const squares: Rect[] = anchors.map((a) => ({ x0: sx(a.x) - SQ, y0: sy(a.y) - SQ, x1: sx(a.x) + SQ, y1: sy(a.y) + SQ }));
    const out: Array<{ id: string; x: number; y: number; anchor: 'start' | 'end' | 'middle'; text: string; leader?: { x: number; y: number } } | null> = [];
    const order = [...anchors].sort((a, b) => Number(b.group === focus) - Number(a.group === focus));
    for (const a of order) {
      if (focus != null && a.group !== focus) continue;
      const tw = a.label.length * font * 0.5;
      const cx = sx(a.x);
      const cy = sy(a.y);
      const cands = [
        { x: cx + SQ + 6, y: cy + font * 0.35, anchor: 'start' as const, r: { x0: cx + SQ + 4, y0: cy - font * 0.7, x1: cx + SQ + 8 + tw, y1: cy + font * 0.7 } },
        { x: cx - SQ - 6, y: cy + font * 0.35, anchor: 'end' as const, r: { x0: cx - SQ - 8 - tw, y0: cy - font * 0.7, x1: cx - SQ - 4, y1: cy + font * 0.7 } },
        { x: cx, y: cy - SQ - 8, anchor: 'middle' as const, r: { x0: cx - tw / 2, y0: cy - SQ - 8 - font, x1: cx + tw / 2, y1: cy - SQ - 4 } },
        { x: cx, y: cy + SQ + font + 4, anchor: 'middle' as const, r: { x0: cx - tw / 2, y0: cy + SQ + 4, x1: cx + tw / 2, y1: cy + SQ + font + 8 } },
      ];
      const D = SQ + 22;
      const diag = [
        { dx: D, dy: -D, anchor: 'start' as const }, { dx: D, dy: D, anchor: 'start' as const },
        { dx: -D, dy: -D, anchor: 'end' as const }, { dx: -D, dy: D, anchor: 'end' as const },
        { dx: D * 2, dy: 0, anchor: 'start' as const }, { dx: -D * 2, dy: 0, anchor: 'end' as const },
        { dx: 0, dy: -D * 1.6, anchor: 'middle' as const }, { dx: 0, dy: D * 1.6 + font, anchor: 'middle' as const },
        { dx: D * 1.6, dy: -D * 1.6, anchor: 'start' as const }, { dx: D * 1.6, dy: D * 1.6, anchor: 'start' as const }, { dx: -D * 1.6, dy: D * 1.6, anchor: 'end' as const }, { dx: -D * 1.6, dy: -D * 1.6, anchor: 'end' as const }, { dx: D * 3, dy: 0, anchor: 'start' as const }, { dx: -D * 3, dy: 0, anchor: 'end' as const },
      ].map((c) => {
        const lx = cx + c.dx;
        const ly = cy + c.dy;
        const x0 = c.anchor === 'start' ? lx : c.anchor === 'end' ? lx - tw : lx - tw / 2;
        return { x: lx + (c.anchor === 'start' ? 4 : c.anchor === 'end' ? -4 : 0), y: ly + font * 0.35, anchor: c.anchor, leader: { x: cx, y: cy }, r: { x0: x0 - 4, y0: ly - font * 0.7, x1: x0 + tw + 4, y1: ly + font * 0.7 } };
      });
      const ok = [...cands, ...diag].find(
        (c) =>
          c.r.x0 > M.l + 6 && c.r.x1 < W &&
          c.r.y0 > 0 && c.r.y1 < H - M.b + 4 &&
          !placed.some((p) => hit(p, c.r)) &&
          !squares.some((s, i) => anchors[i] !== a && hit(s, c.r)),
      );
      if (ok) {
        placed.push(ok.r);
        out.push({ id: a.merchant_id, x: ok.x, y: ok.y, anchor: ok.anchor, text: a.label, leader: 'leader' in ok ? (ok as { leader: { x: number; y: number } }).leader : undefined });
      }
    }
    return out;
  }, [anchors, sx, sy, focus, font, W, H]); // eslint-disable-line react-hooks/exhaustive-deps

  const pick = (ev: React.MouseEvent<SVGSVGElement>) => {
    const box = ev.currentTarget.getBoundingClientRect();
    const k = W / box.width;
    const mx = (ev.clientX - box.left) * k;
    const my = (ev.clientY - box.top) * k;
    let best: EmbeddingPoint | null = null;
    let bd = 14 * 14;
    for (const p of receipts) {
      const d = (sx(p.x) - mx) ** 2 + (sy(p.y) - my) ** 2;
      if (d < bd) { bd = d; best = p; }
    }
    onSelect(best);
  };

  const focusWrong = focus ? receipts.filter((p) => p.group === focus && p.correct === false) : [];

  return (
    <div ref={ref} className="h-full w-full" style={{ position: 'relative' }}>
      <svg role="img" aria-label={summary} viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{ display: 'block', overflow: 'visible', cursor: showReceipts ? 'crosshair' : undefined }} onClick={showReceipts ? pick : undefined}>
        {/* frame: two ink rules, no gridlines */}
        <line x1={M.l} x2={W - M.r} y1={H - M.b} y2={H - M.b} stroke="rgb(var(--ink))" strokeWidth={2} />
        <line x1={M.l} x2={M.l} y1={M.t} y2={H - M.b} stroke="rgb(var(--ink))" strokeWidth={2} />
        <text x={(M.l + W - M.r) / 2} y={H - 8} textAnchor="middle" fill="rgb(var(--ink-muted))" className="label" style={{ fontSize: font }}>{xLabel}</text>
        <text transform={`translate(16,${(M.t + H - M.b) / 2}) rotate(-90)`} textAnchor="middle" fill="rgb(var(--ink-muted))" className="label" style={{ fontSize: font }}>{yLabel}</text>

        {/* connecting lines for the focused group: dashed to the true anchor, solid to the anchor the receipt landed on */}
        {showReceipts && focus &&
          focusWrong.map((p, i) => {
            const own = anchorById.get(p.merchant_id);
            const landed = p.nearest_id ? anchorById.get(p.nearest_id) : undefined;
            return (
              <g key={`l${i}`} pointerEvents="none">
                {own && <line x1={sx(p.x)} y1={sy(p.y)} x2={sx(own.x)} y2={sy(own.y)} stroke="rgb(var(--ink))" strokeWidth={1.5} strokeDasharray="5 4" />}
                {landed && <line x1={sx(p.x)} y1={sy(p.y)} x2={sx(landed.x)} y2={sy(landed.y)} stroke="rgb(var(--fail-ink))" strokeWidth={2} />}
              </g>
            );
          })}

        {showReceipts &&
          receipts.map((p, i) => {
            const bad = p.correct === false;
            const x = sx(p.x);
            const y = sy(p.y);
            const isSel = selected === p;
            return (
              <g key={i} opacity={dim(p.group) ? 0.18 : 1}>
                {bad ? (
                  <>
                    <circle cx={x} cy={y} r={8} fill="rgb(var(--fail))" stroke="rgb(var(--ink))" strokeWidth={2} />
                    <path d={`M${x - 3.5} ${y - 3.5}L${x + 3.5} ${y + 3.5}M${x + 3.5} ${y - 3.5}L${x - 3.5} ${y + 3.5}`} stroke="rgb(var(--navy))" strokeWidth={2} strokeLinecap="round" />
                  </>
                ) : (
                  <circle cx={x} cy={y} r={5} fill="rgb(var(--matcher))" stroke="rgb(var(--ink))" strokeWidth={1.5} />
                )}
                {isSel && <circle cx={x} cy={y} r={14} fill="none" stroke="rgb(var(--ink))" strokeWidth={3} />}
              </g>
            );
          })}

        {anchors.map((a) => (
          <rect key={a.merchant_id} x={sx(a.x) - SQ / 2} y={sy(a.y) - SQ / 2} width={SQ} height={SQ} fill="rgb(var(--ink))" opacity={dim(a.group) ? 0.25 : 1} stroke="rgb(var(--paper))" strokeWidth={1.5} />
        ))}
        {labels.map((l) =>
          l?.leader ? (
            <line key={`ld${l.id}`} x1={l.leader.x} y1={l.leader.y} x2={l.x + (l.anchor === 'start' ? -4 : l.anchor === 'end' ? 4 : 0)} y2={l.y - font * 0.35} stroke="rgb(var(--ink))" strokeWidth={1.5} />
          ) : null,
        )}
        {labels.map((l) =>
          l ? (
            <text key={l.id} x={l.x} y={l.y} textAnchor={l.anchor} fill="rgb(var(--ink))" style={{ fontSize: font, fontWeight: 600, fontVariationSettings: '"wdth" 90', paintOrder: 'stroke', stroke: 'rgb(var(--paper) / 0.0)' }}>
              {l.text}
            </text>
          ) : null,
        )}
      </svg>
    </div>
  );
}
