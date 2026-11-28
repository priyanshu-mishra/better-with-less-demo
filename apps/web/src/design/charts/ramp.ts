/**
 * The One Ramp Rule: every continuous quantity is drawn on one navy ramp.
 * 8 steps, 12% to 100% ink (fill density), or 1 to 8 px (stroke weight). No second hue.
 */
export const RAMP_STEPS = 8;
const MIN_INK = 0.12;

const clamp01 = (t: number) => (Number.isFinite(t) ? Math.min(1, Math.max(0, t)) : 0);

/** 0..1 -> step index 0..7 */
export function rampStep(t: number): number {
  return Math.min(RAMP_STEPS - 1, Math.floor(clamp01(t) * RAMP_STEPS));
}

/** Ink opacity of step i: 0.12 .. 1.0 */
export function rampInkAt(step: number): number {
  return MIN_INK + (step * (1 - MIN_INK)) / (RAMP_STEPS - 1);
}

/** 0..1 -> one of eight ink opacities (0.12 .. 1). */
export function rampInk(t: number): number {
  return rampInkAt(rampStep(t));
}

/** 0..1 -> stroke width 1..8 px in eight steps. */
export function rampWeight(t: number): number {
  return rampStep(t) + 1;
}

/** CSS colour for a ramp value, reading the live `--ink` so it follows theme and field. */
export function rampColor(t: number): string {
  return `rgb(var(--ink) / ${rampInk(t).toFixed(3)})`;
}

/** Text colour that stays legible on the cell `rampColor(t)` paints. */
export function rampOnColor(t: number): string {
  return rampStep(t) >= 4 ? 'rgb(var(--paper))' : 'rgb(var(--ink))';
}
