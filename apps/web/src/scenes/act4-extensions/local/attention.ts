import { QUIZ } from '@/data';
import { alignTokens, cellsFromAttention, cellsFromNoiseTags, type NoiseTags } from '@/design/assembly';
import type { Attention, PaperData, Preset } from '@/types';

/** Short labels for the preset pickers across Act 4a (keeps Segmented compact on stage and mobile). */
const SHORT_LABELS: Record<string, string> = {
  quiz_wmt: 'Q1 WMT',
  quiz_blmgrb: 'Q2 BLMGRB',
  quiz_nflx: 'Q3 NFLX',
  quiz_swvc: 'Q4 SWVC',
  ex_panera: 'Panera',
  ex_swa: 'SW Air',
  ex_hsn: 'HSN',
  ex_msft: 'Microsoft',
  ex_famexp: 'Fam Exp',
  ex_googl: 'Google Ads',
  ex_bluebottle: 'Blue Bottle',
  ex_traderjoes: 'Trader Joes',
};

const FEATURED_ORDER = ['quiz_blmgrb', 'quiz_wmt', 'quiz_nflx', 'quiz_swvc', 'ex_panera', 'ex_swa'] as const;

export function shortPresetLabel(p: Preset): string {
  return SHORT_LABELS[p.id] ?? p.ground_truth_name;
}

/** Pick up to 6 featured presets (all 4 quiz receipts + 2 paper examples) that satisfy `pred`. */
export function featuredPresets(all: Preset[], pred: (p: Preset) => boolean): Preset[] {
  const byId = new Map(all.filter(pred).map((p) => [p.id, p]));
  const picked: Preset[] = [];
  for (const id of FEATURED_ORDER) {
    const p = byId.get(id);
    if (p) picked.push(p);
  }
  if (picked.length > 0) return picked;
  return all.filter(pred).slice(0, 6);
}

/** Deck-verbatim raw text when this preset is one of the 4 slide-3 quiz items. */
export function displayRawText(p: Preset): string {
  const q = QUIZ.find((item) => item.presetId === p.id);
  return q ? q.raw : p.raw_text;
}

/** Readable BPE piece: strips Ġ/▁/## markers and keeps literal spaces visible as `␣`. */
export function showToken(tok: string): string {
  if (tok === 'Ġ' || tok === '▁' || tok === '␣' || tok === ' ') return '␣';
  return tok.replace(/^[Ġ▁]+/, '').replace(/^##/, '').replace(/␣/g, ' ');
}

/** Structural stem / noise spans for the four quiz receipts (paper examples come from paper_data.table_1_examples). */
const QUIZ_NOISE_TAGS: Record<string, NoiseTags> = {
  quiz_wmt: { aggregator: null, stem: 'WMT', receipt_hash: 'NBR3341 AR' },
  quiz_blmgrb: { aggregator: 'GOOGLE *', stem: 'BLMGRB', receipt_hash: '71X' },
  quiz_nflx: { aggregator: 'AUTO DBT', stem: 'NFLX', receipt_hash: '8Q7N' },
  quiz_swvc: { aggregator: null, stem: 'SWVC', receipt_hash: 'EXP 991 TX' },
};

export function noiseTagsForPreset(preset: Preset, paper: PaperData): NoiseTags | undefined {
  if (QUIZ_NOISE_TAGS[preset.id]) return QUIZ_NOISE_TAGS[preset.id];
  const ex = paper.table_1_examples.find((e) => e.id === preset.id);
  return ex?.noise_tags;
}

export interface StemBreakdown {
  stemShare: number;
  noiseShare: number;
  stemLabel: string;
  noiseLabel: string;
  mostlyStem: boolean;
  /** true when structural stem/noise spans were known (vs median-intensity fallback) */
  structural: boolean;
}

/**
 * Compute share of attention mass landing on merchant-stem tokens vs noise/other tokens.
 * Uses the active matrix (layer_avg, a specific layer, or a specific head) over all generated tokens or one selected token.
 */
export function computeStemBreakdown(
  rawText: string,
  attention: Attention,
  matrix: number[][],
  tags: NoiseTags | undefined,
  genIndex?: number | null,
): StemBreakdown {
  const src = attention.src_tokens ?? [];
  const spans = alignTokens(rawText, src);
  const rows = genIndex != null && matrix[genIndex] ? [matrix[genIndex]] : matrix;

  // Per-source-token average weight across the active rows
  const srcWeight = new Array<number>(src.length).fill(0);
  for (const row of rows) {
    for (let s = 0; s < src.length; s++) {
      srcWeight[s] += (row[s] ?? 0) / Math.max(1, rows.length);
    }
  }

  // Character-level classification: structural noise_tags when available, else cellsFromAttention fallback
  const charCells = tags
    ? cellsFromNoiseTags(rawText, tags)
    : cellsFromAttention(rawText, { ...attention, layer_avg: matrix }, genIndex != null ? { gen: genIndex } : undefined);

  let stemMass = 0;
  let totalMass = 0;

  for (let s = 0; s < src.length; s++) {
    const w = srcWeight[s];
    totalMass += w;
    const sp = spans[s];
    if (!sp) continue;
    // A source token counts as stem if any of its aligned characters is marked 'stem'
    let isStem = false;
    for (let i = sp.start; i < sp.end; i++) {
      if (charCells[i]?.state === 'stem') {
        isStem = true;
        break;
      }
    }
    if (isStem) stemMass += w;
  }

  const stemShare = totalMass > 0 ? stemMass / totalMass : 0;
  const noiseShare = Math.max(0, 1 - stemShare);
  const noiseParts = [tags?.aggregator, tags?.receipt_hash].filter(Boolean) as string[];

  return {
    stemShare,
    noiseShare,
    stemLabel: tags?.stem ?? 'the stem characters',
    noiseLabel: noiseParts.length > 0 ? noiseParts.join(' · ') : 'noise and separators',
    mostlyStem: stemShare >= 0.65,
    structural: !!tags,
  };
}
