/**
 * Pictogram grid. 96-unit viewBox = 12 x 12 modules of 8 units.
 * Glyphs are authored in MODULE coordinates and scaled by `P()`.
 * Live area: centre-lines sit on modules 1..11 (the 8-unit stroke then reaches 0.5 module past them).
 */
export const VIEWBOX = 96;
export const MODULE = 8;
export const STROKE = 8;
export const INSET = 8;

/** Module point -> units. */
export const p = (x: number, y: number): [number, number] => [x * MODULE, y * MODULE];

/** Scale every numeric token of a module-coordinate path string to units.
 *  Arc flags and rotation (params 3, 4, 5 of `A`/`a`) are left untouched. */
export function P(src: string): string {
  const tokens = src.match(/[A-Za-z]|-?\d*\.?\d+/g) ?? [];
  const out: string[] = [];
  let cmd = '';
  let argIdx = 0;
  const arity: Record<string, number> = { M: 2, L: 2, H: 1, V: 1, A: 7, Z: 0, m: 2, l: 2, h: 1, v: 1, a: 7, z: 0 };
  for (const tk of tokens) {
    if (/[A-Za-z]/.test(tk)) {
      cmd = tk;
      argIdx = 0;
      out.push(tk);
      continue;
    }
    const n = Number(tk);
    const isArc = cmd === 'A' || cmd === 'a';
    const keep = isArc && [2, 3, 4].includes(argIdx % 7);
    out.push(String(keep ? n : n * MODULE));
    argIdx = (argIdx + 1) % Math.max(arity[cmd] || 1, 1);
  }
  return out.join(' ');
}

export interface GlyphPath {
  d: string;
  order: number;
  fill?: boolean;
  /** zero-length stroke: a round dot of one module */
  dot?: boolean;
}

export interface GlyphDef {
  name: string;
  intent: string;
  paths: GlyphPath[];
}

/** Compose helper used by every glyph file. Paths are given in module coordinates. */
export function glyph(
  name: string,
  intent: string,
  parts: Array<string | { d: string; fill?: boolean; dot?: boolean }>,
): GlyphDef {
  return {
    name,
    intent,
    paths: parts.map((part, i) => {
      const o = typeof part === 'string' ? { d: part } : part;
      return { d: P(o.d), order: i, fill: o.fill, dot: o.dot };
    }),
  };
}

/** A one-module dot (zero-length round-capped segment). */
export const dot = (x: number, y: number) => ({ d: `M${x} ${y} h0`, dot: true });

/* ---------- validation (dev gallery) ---------- */

export interface GlyphIssue {
  path: number;
  message: string;
}

/** Checks grammar rules that can be verified from `d`: integer module endpoints, 0/45/90 straight strokes. */
export function validateGlyph(g: GlyphDef): GlyphIssue[] {
  const issues: GlyphIssue[] = [];
  const filled = g.paths.filter((x) => x.fill).length;
  if (filled > 1) issues.push({ path: -1, message: `${filled} filled masses (max 1)` });
  g.paths.forEach((path, pi) => {
    const t = path.d.match(/[A-Za-z]|-?\d*\.?\d+/g) ?? [];
    let i = 0;
    let cx = 0;
    let cy = 0;
    let sx = 0;
    let sy = 0;
    const num = () => Number(t[i++]) / MODULE;
    const abs = (x: number) => Math.abs(x - Math.round(x)) < 1e-6;
    const line = (nx: number, ny: number) => {
      const dx = nx - cx;
      const dy = ny - cy;
      if (!(dx === 0 || dy === 0 || Math.abs(Math.abs(dx) - Math.abs(dy)) < 1e-6))
        issues.push({ path: pi, message: `off-angle stroke ${cx},${cy} -> ${nx},${ny}` });
      cx = nx;
      cy = ny;
    };
    let cmd = '';
    while (i < t.length) {
      if (/[A-Za-z]/.test(t[i])) cmd = t[i++];
      switch (cmd) {
        case 'M': {
          cx = sx = num();
          cy = sy = num();
          cmd = 'L';
          if (!abs(cx) || !abs(cy)) issues.push({ path: pi, message: `off-grid point ${cx},${cy}` });
          break;
        }
        case 'L': {
          const nx = num();
          const ny = num();
          if (!abs(nx) || !abs(ny)) issues.push({ path: pi, message: `off-grid point ${nx},${ny}` });
          line(nx, ny);
          break;
        }
        case 'H': line(num(), cy); break;
        case 'V': line(cx, num()); break;
        case 'h': { const d = num(); if (d !== 0) line(cx + d, cy); break; }
        case 'A': {
          const rx = num();
          num();
          i += 3;
          const nx = num();
          const ny = num();
          if (!abs(rx) || !abs(nx) || !abs(ny)) issues.push({ path: pi, message: `off-grid arc r${rx} -> ${nx},${ny}` });
          cx = nx;
          cy = ny;
          break;
        }
        case 'Z':
          cx = sx;
          cy = sy;
          i += 0;
          cmd = '';
          break;
        default:
          i++;
      }
    }
  });
  return issues;
}
