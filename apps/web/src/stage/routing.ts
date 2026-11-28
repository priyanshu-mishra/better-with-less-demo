import { SCENES } from '@/scenes/registry';

export interface Route {
  /** valid scene id, or undefined */
  sceneIndex?: number;
  step?: number;
  /** a dev route such as #/__pictograms */
  dev?: string;
}

/** `#/<sceneId>/<step>` -> route. Unknown ids are ignored, never thrown on. */
export function parseHash(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (!parts.length) return {};
  if (parts[0].startsWith('__')) return { dev: parts[0].slice(2) };
  const sceneIndex = SCENES.findIndex((s) => s.id === parts[0]);
  if (sceneIndex < 0) return {};
  const n = parts[1] !== undefined ? Number.parseInt(parts[1], 10) : NaN;
  const steps = SCENES[sceneIndex].steps;
  const step = Number.isFinite(n) ? Math.max(0, Math.min(steps - 1, n)) : undefined;
  return { sceneIndex, step };
}

/** Presenter links carry the step; reader links carry only the scene. */
export function formatHash(sceneIndex: number, step: number, withStep: boolean): string {
  const id = SCENES[sceneIndex]?.id ?? SCENES[0].id;
  return withStep ? `#/${id}/${step}` : `#/${id}`;
}
