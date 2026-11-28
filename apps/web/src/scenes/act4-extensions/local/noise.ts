import { alignTokens, cellsFromNoiseTags, type CellState, type DescriptorCell } from '@/design/assembly';
import type { Attention, Preset, Table1Example } from '@/types';

type Kind = 'stem' | 'noise' | 'hash' | 'idle';

/** Hand labels for the four slide-3 quiz receipts (the traces carry no noise tags for them).
 *  Segments must concatenate to the raw descriptor, otherwise they are ignored. */
const QUIZ_LABELS: Record<string, Array<[string, Kind]>> = {
  quiz_wmt: [['WMT', 'stem'], [' * ', 'idle'], ['NBR3341', 'noise'], [' ', 'idle'], ['AR', 'noise']],
  quiz_blmgrb: [['GOOGLE', 'noise'], [' * ', 'idle'], ['BLMGRB', 'stem'], [' ', 'idle'], ['71X', 'hash']],
  quiz_nflx: [['AUTO DBT', 'noise'], [' ', 'idle'], ['NFLX', 'stem'], [' * ', 'idle'], ['8Q7N', 'hash']],
  quiz_swvc: [['SWVC EXP', 'stem'], [' ', 'idle'], ['991', 'noise'], [' ', 'idle'], ['TX', 'noise']],
};

export type LabelSource = 'paper table 1' | 'hand-labelled' | 'none';

/** Per-character stem / noise / hash labels. Paper Table 1 noise tags when the receipt is one of its examples,
 *  our hand labels for the quiz receipts, otherwise nothing is labelled. */
export function labelCells(preset: Preset, table1: Table1Example[] | undefined): { cells: DescriptorCell[]; source: LabelSource } {
  const text = preset.raw_text;
  const t1 = table1?.find((e) => e.raw_text === text);
  if (t1) {
    return {
      cells: cellsFromNoiseTags(text, { aggregator: t1.noise_tags.aggregator, stem: t1.noise_tags.stem, receipt_hash: t1.noise_tags.receipt_hash }),
      source: 'paper table 1',
    };
  }
  const segs = QUIZ_LABELS[preset.id];
  if (segs && segs.map((s) => s[0]).join('') === text) {
    const cells: DescriptorCell[] = [];
    for (const [t, kind] of segs) for (const ch of t) cells.push({ state: (ch === ' ' ? 'idle' : kind) as CellState });
    return { cells, source: 'hand-labelled' };
  }
  return { cells: Array.from(text, () => ({ state: 'idle' as CellState })), source: 'none' };
}

export type Matrix = number[][];

/** Source-token class from the character labels it covers (majority, spaces ignored). null = unlabelled. */
export function tokenClasses(text: string, attention: Attention, cells: DescriptorCell[]): Array<'stem' | 'noise' | 'hash' | null> {
  const spans = alignTokens(text, attention.src_tokens);
  return spans.map((sp) => {
    if (!sp) return null;
    const n = { stem: 0, noise: 0, hash: 0 };
    for (let i = sp.start; i < sp.end; i++) {
      const s = cells[i]?.state;
      if (s === 'stem' || s === 'noise' || s === 'hash') n[s] += 1;
    }
    const best = (Object.entries(n) as Array<['stem' | 'noise' | 'hash', number]>).sort((a, b) => b[1] - a[1])[0];
    return best[1] > 0 ? best[0] : null;
  });
}

/** Mean attention over the chosen generated rows (all of them when `gen` is null) per source token. */
export function sourceMass(matrix: Matrix, gen: number | null, nSrc: number): number[] {
  const rows = gen == null ? matrix : [matrix[gen]].filter(Boolean);
  const w = new Array<number>(nSrc).fill(0);
  for (const r of rows) for (let s = 0; s < nSrc; s++) w[s] += (r[s] ?? 0) / Math.max(1, rows.length);
  return w;
}

export interface Shares {
  stem: number;
  noise: number;
  hash: number;
  /** fraction of all attention that landed on tokens we could label (punctuation and unplaced pieces are left out) */
  covered: number;
}

export function classShares(mass: number[], classes: Array<'stem' | 'noise' | 'hash' | null>): Shares {
  let stem = 0;
  let noise = 0;
  let hash = 0;
  let all = 0;
  mass.forEach((v, i) => {
    all += v;
    const c = classes[i];
    if (c === 'stem') stem += v;
    else if (c === 'noise') noise += v;
    else if (c === 'hash') hash += v;
  });
  const lab = stem + noise + hash;
  return { stem: lab ? stem / lab : 0, noise: lab ? noise / lab : 0, hash: lab ? hash / lab : 0, covered: all ? lab / all : 0 };
}

/** Per-character attention intensity 0..1 from a source-token mass vector. */
export function charIntensity(text: string, attention: Attention, mass: number[]): number[] {
  const spans = alignTokens(text, attention.src_tokens);
  const out = new Array<number>(text.length).fill(0);
  spans.forEach((sp, s) => {
    if (!sp) return;
    for (let i = sp.start; i < sp.end; i++) out[i] = Math.max(out[i], mass[s] ?? 0);
  });
  const mx = Math.max(1e-9, ...out);
  return out.map((v) => v / mx);
}

/** The labelled text of one class, in receipt order ("BLMGRB"). */
export function classText(text: string, cells: DescriptorCell[], state: CellState): string {
  let out = '';
  let prev = false;
  for (let i = 0; i < text.length; i++) {
    const on = cells[i]?.state === state;
    if (on) out += text[i];
    else if (prev && text[i] === ' ' && cells[i + 1]?.state === state) out += ' ';
    prev = on;
  }
  return out.trim();
}
