import { isCorrect, presetModel, quizPresets, getPreset } from '@/data';
import type { Preset, TraceModel } from '@/types';

export const norm = (s: string | null | undefined): string => (s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');

export type PathId = 'production' | 'trie' | 'rescore';

export interface WriterPath {
  id: PathId;
  label: string;
  blurb: string;
  /** what the Writer actually emitted, verbatim (the catalogue name for rescoring) */
  generated: string | null;
  /** the directory entry it resolved to */
  matched: string | null;
  ok: boolean;
  /** false when the trace for this path is missing */
  present: boolean;
  /** rescoring only: the whole-name probability of the winner */
  prob?: number;
  /** generated string is not itself a catalogue name (the BM25 step snapped it) */
  snapped: boolean;
}

export const PATH_COPY: Record<PathId, { label: string; blurb: string }> = {
  production: { label: 'production', blurb: 'greedy decoding, then a bm25 snap to the catalogue' },
  trie: { label: 'zip-trie', blurb: 'decoding may only spell names that exist in this zip' },
  rescore: { label: 'zip rescoring', blurb: 'every name in the zip scored by the writer; the best one wins' },
};

/** The Writer's three decoding paths on one preset. Correctness only through isCorrect. */
export function writerPaths(p: Preset): WriterPath[] {
  const base = presetModel(p.id, 'prop_decoder', 'base');
  const trie = presetModel(p.id, 'prop_decoder', 'trie');
  const top = p.trie_rescore?.[0];
  const fromTrace = (id: PathId, t: TraceModel | undefined): WriterPath => ({
    id,
    ...PATH_COPY[id],
    generated: t ? t.predicted_name : null,
    matched: t ? t.matched_merchant_name : null,
    ok: isCorrect(t, p),
    present: !!t,
    snapped: !!t && !!t.matched_merchant_name && norm(t.predicted_name) !== norm(t.matched_merchant_name),
  });
  const rescoreTrace: TraceModel | undefined = top
    ? {
        id: 'rescore',
        name: 'rescore',
        predicted_name: top.name,
        matched_merchant_id: '',
        matched_merchant_name: top.name,
        latency_ms: 0,
        confidence: top.prob,
        similarity: 0,
        passed_gate: true,
      }
    : undefined;
  return [
    fromTrace('production', base),
    fromTrace('trie', trie),
    { ...fromTrace('rescore', rescoreTrace), prob: top?.prob },
  ];
}

export interface QuizOption {
  name: string;
  isAnswer: boolean;
}

/** Four choices for the room vote: the ground truth plus the three most probable other names in the ZIP catalogue
 *  (the Writer's own rescoring list), in alphabetical order so the right answer is not always A. */
export function quizOptions(p: Preset): QuizOption[] {
  const truth = p.ground_truth_name;
  const others = (p.trie_rescore ?? []).map((c) => c.name).filter((n) => norm(n) !== norm(truth));
  const pool = [truth, ...others.slice(0, 3)];
  return pool
    .map((name) => ({ name, isAnswer: norm(name) === norm(truth) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function quizPresetList(): Preset[] {
  return quizPresets() ?? [];
}

export { getPreset };
