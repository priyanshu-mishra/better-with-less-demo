import type { PaperData, TraceBundle } from '@/types';

export interface Loaded {
  traces: TraceBundle;
  paper: PaperData;
}

let promise: Promise<Loaded> | null = null;
let current: Loaded | undefined;

/** Each JSON ships as its own hashed chunk (dynamic import), so the shell paints first. */
export function loadBundle(): Promise<Loaded> {
  if (!promise) {
    promise = Promise.all([
      import('@shared/precomputed_traces.json'),
      import('@shared/paper_data.json'),
    ]).then(([t, p]) => {
      current = {
        traces: t.default as unknown as TraceBundle,
        paper: p.default as unknown as PaperData,
      };
      return current;
    });
    promise.catch(() => {
      promise = null; // allow a retry
    });
  }
  return promise;
}

/** Synchronous accessor used by the selectors. Undefined until `loadBundle` has resolved. */
export function getLoaded(): Loaded | undefined {
  return current;
}
