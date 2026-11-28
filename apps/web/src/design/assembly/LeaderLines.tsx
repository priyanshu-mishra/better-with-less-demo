import { useMemo } from 'react';
import { rampWeight } from '../charts/ramp';

export interface LeaderLink {
  id: string;
  /** anchor under a descriptor cell span (px, in the svg's own coordinate space); `w` is the span width */
  from: { x: number; y: number; w?: number };
  /** anchor above an output token; `w` is the token width */
  to: { x: number; y: number; w?: number };
  /** 0..1, on the one ramp: stroke weight 1..8 px */
  weight: number;
}

export interface LeaderLinesProps {
  links: LeaderLink[];
  width: number;
  height: number;
  /** 0..1 draw progress of the whole set (links draw in order, staggered) */
  progress?: number;
  /** 45 degree corner size in px (default 12) */
  chamfer?: number;
  /** scales the ramp's 1..8 px weights (hero 1, md 0.75, sm 0.5) */
  weightScale?: number;
}

/** Route one link on the grid: down, 45 degrees, along a lane, 45 degrees, down. Only 0, 45 and 90 degree runs. */
export function routeLink(from: { x: number; y: number }, to: { x: number; y: number }, laneY: number, chamfer = 12): string {
  const dx = to.x - from.x;
  if (Math.abs(dx) < 0.5) return `M${from.x} ${from.y} V${to.y}`;
  const dir = Math.sign(dx);
  const c = Math.max(2, Math.min(chamfer, Math.abs(dx) / 2, Math.abs(laneY - from.y), Math.abs(to.y - laneY)));
  return [
    `M${from.x} ${from.y}`,
    `V${laneY - c}`,
    `L${from.x + dir * c} ${laneY}`,
    `H${to.x - dir * c}`,
    `L${to.x} ${laneY + c}`,
    `V${to.y}`,
  ].join(' ');
}

/** Spread items that share an anchor across the anchor's width so no two verticals coincide. */
function spread<T>(items: T[], key: (t: T) => number, width: (t: T) => number, apply: (t: T, x: number) => void, minGap: number) {
  const groups = new Map<number, T[]>();
  for (const it of items) {
    const k = Math.round(key(it));
    groups.set(k, [...(groups.get(k) ?? []), it]);
  }
  groups.forEach((g, k) => {
    const n = g.length;
    const w = Math.max(...g.map(width), 0);
    const gap = n > 1 ? Math.max(minGap, Math.min(10, (w * 0.7) / (n - 1))) : 0;
    g.forEach((it, i) => apply(it, k + (i - (n - 1) / 2) * gap));
  });
}

/**
 * Attention leader lines. Every link owns one lane (its own horizontal track), one drop at the source and one drop at its token,
 * so no two lines share a segment and each one ends on its own token. Weight follows the ramp.
 */
export function LeaderLines({ links, width, height, progress = 1, chamfer = 12, weightScale = 1 }: LeaderLinesProps) {
  const routed = useMemo(() => {
    type R = { l: LeaderLink; sx: number; tx: number; lane: number };
    const rs: R[] = links.map((l) => ({ l, sx: l.from.x, tx: l.to.x, lane: 0 }));
    const gap = Math.max(4, Math.round(8 * weightScale) + 1);
    spread(rs, (r) => r.l.from.x, (r) => r.l.from.w ?? 16, (r, x) => (r.sx = x), gap);
    spread(rs, (r) => r.l.to.x, (r) => r.l.to.w ?? 24, (r, x) => (r.tx = x), gap);
    // keep every vertical on its own x: nudge any pair closer than one stroke apart
    const used: number[] = [];
    const claim = (x: number) => {
      let v = x;
      for (let i = 0; i < 40 && used.some((u) => Math.abs(u - v) < gap); i++) v = x + (i % 2 ? -1 : 1) * Math.ceil((i + 1) / 2) * gap;
      used.push(v);
      return v;
    };
    rs.forEach((r) => (r.sx = claim(r.sx)));
    rs.forEach((r) => (r.tx = claim(r.tx)));
    // lanes: links running right sit on top, largest target first, so a drop never cuts a lane below it; links running left follow, smallest target first
    const right = rs.filter((r) => r.tx - r.sx >= 0.5).sort((a, b) => b.tx - a.tx);
    const left = rs.filter((r) => r.tx - r.sx <= -0.5).sort((a, b) => a.tx - b.tx);
    const laned = [...right, ...left];
    const top = Math.min(...links.map((l) => l.from.y), height) + chamfer + 2;
    const bottom = Math.max(top + 8, Math.max(...links.map((l) => l.to.y), 0) - chamfer - 2);
    const step = laned.length > 1 ? (bottom - top) / (laned.length - 1) : 0;
    laned.forEach((r, i) => (r.lane = laned.length > 1 ? top + i * step : (top + bottom) / 2));
    return rs.map((r) => ({ l: r.l, d: routeLink({ x: r.sx, y: r.l.from.y }, { x: r.tx, y: r.l.to.y }, r.lane, chamfer) }));
  }, [links, height, chamfer, weightScale]);

  const n = Math.max(1, routed.length);
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" style={{ display: 'block', overflow: 'visible' }}>
      {routed.map(({ l, d }, i) => {
        const start = (i / n) * 0.6;
        const local = Math.min(1, Math.max(0, (progress - start) / 0.4));
        return (
          <path
            key={l.id}
            d={d}
            pathLength={1}
            fill="none"
            stroke="rgb(var(--ink))"
            strokeWidth={Math.max(1, rampWeight(l.weight) * weightScale)}
            strokeLinecap="butt"
            strokeLinejoin="miter"
            strokeDasharray={1}
            strokeDashoffset={1 - local}
            data-weight={l.weight.toFixed(3)}
          />
        );
      })}
    </svg>
  );
}
