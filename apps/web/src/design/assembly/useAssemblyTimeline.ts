import { useEffect, useMemo, useRef, useState } from 'react';

/** Phases of the Assembly, in ms from the start. Compute phases scale with the real latency; the rest are fixed settle times. */
export interface AssemblyPlan {
  total: number;
  /** real latency x 8, capped at 1200 ms: the model's own compute, drawn as noise, stem, leaders and tokens */
  computeMs: number;
  noise: [number, number];
  stem: [number, number];
  leaders: [number, number];
  tokens: Array<[number, number]>;
  directory: [number, number];
  picto: [number, number];
  mark: [number, number];
}

export const DIRECTORY_MS = 160;
export const MARK_MS = 120;
export const MAX_COMPUTE_MS = 1200;
export const LATENCY_FACTOR = 8;

/** Pictogram draw-on takes 120 ms per path with a 40 ms stagger. */
export const pictoMs = (paths: number) => Math.max(120, paths * 160 - 40);

export function buildPlan(opts: { latencyMs: number; tokenCount: number; pictoPaths: number }): AssemblyPlan {
  const lat = Number.isFinite(opts.latencyMs) ? Math.max(0, opts.latencyMs) : 0;
  const D = Math.min(MAX_COMPUTE_MS, lat * LATENCY_FACTOR);
  const n = Math.max(1, opts.tokenCount);
  const t0 = 0.3 * D;
  const per = (D - t0) / n;
  const tokens: Array<[number, number]> = Array.from({ length: n }, (_, i) => [t0 + i * per, t0 + (i + 1) * per]);
  const dir: [number, number] = [D, D + DIRECTORY_MS];
  const pic: [number, number] = [dir[1], dir[1] + pictoMs(opts.pictoPaths)];
  const mark: [number, number] = [pic[1], pic[1] + MARK_MS];
  return {
    total: mark[1],
    computeMs: D,
    noise: [0, 0.12 * D],
    stem: [0.12 * D, 0.25 * D],
    leaders: [0.25 * D, 0.55 * D],
    tokens,
    directory: dir,
    picto: pic,
    mark,
  };
}

/** progress of `t` through [a, b], 0..1 (1 when the window is empty and t has reached it) */
export const within = (t: number, [a, b]: [number, number]): number => (b <= a ? (t >= a ? 1 : 0) : Math.min(1, Math.max(0, (t - a) / (b - a))));

export interface TimelineOpts {
  plan: AssemblyPlan;
  /** start playing from zero whenever this turns true (or `resetKey` changes) */
  play: boolean;
  /** external scrub 0..1 of the whole timeline. Overrides `play`. */
  progress?: number;
  reduced: boolean;
  /** state shown when not playing and not scrubbed. Default 'end'. */
  rest?: 'start' | 'end';
  resetKey?: string;
  onDone?: () => void;
}

/** Elapsed ms along the plan. Reduced motion jumps to the end state. */
export function useAssemblyTimeline({ plan, play, progress, reduced, rest = 'end', resetKey, onDone }: TimelineOpts): number {
  const [t, setT] = useState(() => (play && !reduced ? 0 : rest === 'end' ? plan.total : 0));
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  const totalRef = useRef(plan.total);
  totalRef.current = plan.total;

  useEffect(() => {
    if (progress != null) return;
    if (reduced) {
      setT(totalRef.current);
      if (play) doneRef.current?.();
      return;
    }
    if (!play) {
      setT(rest === 'end' ? totalRef.current : 0);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    setT(0);
    const tick = (now: number) => {
      const e = Math.min(totalRef.current, now - t0);
      setT(e);
      if (e < totalRef.current) raf = requestAnimationFrame(tick);
      else doneRef.current?.();
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [play, reduced, rest, resetKey, progress == null]); // eslint-disable-line react-hooks/exhaustive-deps

  return useMemo(() => {
    if (progress != null) return reduced ? plan.total : Math.min(1, Math.max(0, progress)) * plan.total;
    return t;
  }, [progress, reduced, plan.total, t]);
}
