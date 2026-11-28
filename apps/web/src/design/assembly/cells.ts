import type { Attention } from '@/types';

export type CellState = 'noise' | 'stem' | 'hash' | 'idle';
export interface DescriptorCell {
  state: CellState;
  /** 0..1, drives the ink underline bar on the one ramp */
  intensity?: number;
}

const SPECIAL = /^(<s>|<\/s>|<pad>|<unk>|<bos>|<eos>|\[cls\]|\[sep\]|\[pad\]|\[unk\]|<\|.*\|>)$/i;

/** Tokenizer marker stripped: `▁`, `Ġ` and `##` prefixes; `␣` is a literal space. */
export function normalizeToken(tok: string): string {
  if (tok === '␣' || tok === 'Ġ' || tok === '▁') return ' ';
  if (SPECIAL.test(tok)) return '';
  let t = tok;
  while (t.startsWith('▁') || t.startsWith('Ġ')) t = t.slice(1);
  if (t.startsWith('##')) t = t.slice(2);
  return t.replace(/␣/g, ' ');
}

/** Greedy left-to-right placement of tokens onto character spans. Case-insensitive. `null` when a token cannot be placed. */
export function alignTokens(text: string, tokens: string[]): Array<{ start: number; end: number } | null> {
  const lower = text.toLowerCase();
  let cursor = 0;
  return tokens.map((tok) => {
    const t = normalizeToken(tok).toLowerCase();
    if (!t) return null;
    const idx = lower.indexOf(t, cursor);
    if (idx < 0) return null;
    const skipped = lower.slice(cursor, idx);
    // only whitespace (or at most two stray characters) may be skipped; otherwise the match is a coincidence
    if (skipped.trim() !== '' && skipped.length > 2) return null;
    cursor = idx + t.length;
    return { start: idx, end: idx + t.length };
  });
}

/** Attention row(s) averaged over the generated tokens (or one generated token) -> per-character intensity 0..1. */
export function charIntensityFromAttention(text: string, attention: Attention, opts?: { gen?: number }): number[] {
  const src = attention.src_tokens ?? [];
  const rows = attention.layer_avg ?? [];
  const spans = alignTokens(text, src);
  const w = new Array<number>(src.length).fill(0);
  const use = opts?.gen != null ? [rows[opts.gen]].filter(Boolean) : rows;
  for (const row of use) for (let s = 0; s < src.length; s++) w[s] += (row[s] ?? 0) / Math.max(1, use.length);
  const out = new Array<number>(text.length).fill(0);
  spans.forEach((sp, s) => {
    if (!sp) return;
    for (let i = sp.start; i < sp.end; i++) out[i] = Math.max(out[i], w[s]);
  });
  const mx = Math.max(1e-9, ...out);
  return out.map((v) => v / mx);
}

const median = (xs: number[]): number => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/**
 * Cell states from the attention src_tokens, mapped onto characters by greedy matching.
 * Each character carries an intensity; characters at or above the median intensity are `stem`, the rest `noise`.
 * Spaces and characters no token covers stay `idle`.
 */
export function cellsFromAttention(text: string, attention: Attention, opts?: { gen?: number }): DescriptorCell[] {
  const inten = charIntensityFromAttention(text, attention, opts);
  const spans = alignTokens(text, attention.src_tokens ?? []);
  const covered = new Array<boolean>(text.length).fill(false);
  spans.forEach((sp) => {
    if (sp) for (let i = sp.start; i < sp.end; i++) covered[i] = true;
  });
  const live = inten.filter((_, i) => covered[i] && text[i] !== ' ');
  const med = median(live);
  return Array.from(text, (ch, i): DescriptorCell => {
    if (ch === ' ' || !covered[i]) return { state: 'idle', intensity: ch === ' ' ? undefined : inten[i] };
    return { state: inten[i] >= med ? 'stem' : 'noise', intensity: inten[i] };
  });
}

export interface NoiseTags {
  aggregator?: string | null;
  stem?: string | null;
  receipt_hash?: string | null;
}

/** Cell states from `paper_data` noise tags: aggregator -> noise, stem -> stem, receipt hash -> hash. Everything else is idle. */
export function cellsFromNoiseTags(text: string, tags: NoiseTags): DescriptorCell[] {
  const cells: DescriptorCell[] = Array.from(text, () => ({ state: 'idle' as CellState }));
  const lower = text.toLowerCase();
  let cursor = 0;
  const mark = (part: string | null | undefined, state: CellState) => {
    if (!part) return;
    const i = lower.indexOf(part.toLowerCase(), cursor);
    if (i < 0) return;
    for (let k = i; k < i + part.length; k++) if (text[k] !== ' ') cells[k] = { state };
    cursor = i + part.length;
  };
  mark(tags.aggregator, 'noise');
  mark(tags.stem, 'stem');
  mark(tags.receipt_hash, 'hash');
  return cells;
}
