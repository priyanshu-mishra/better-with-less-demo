import type {
  BusinessMetrics,
  CrossEncoderExample,
  DatasetSplit,
  EmbeddingSpace,
  EvalModel,
  GateRow,
  LlmMeta,
  Preset,
  RescoringEval,
  StressTest,
  Table2Model,
  Table3Model,
  TraceModel,
} from '@/types';
import { getLoaded } from './load';
import { QUIZ } from './quiz';

/* Every selector returns undefined when its field is missing and never throws.
   The caller renders <EmptyModule> for undefined. */

const traces = () => getLoaded()?.traces;
const paper = () => getLoaded()?.paper;

export type Variant = 'base' | 'trie';

export function getEval(id: string): EvalModel | undefined {
  return traces()?.eval_metrics?.models.find((m) => m.id === id);
}

/** All eval rows. `filter` is a list of ids (kept in that order) or a predicate. */
export function evalRows(filter?: string[] | ((m: EvalModel) => boolean)): EvalModel[] | undefined {
  const rows = traces()?.eval_metrics?.models;
  if (!rows) return undefined;
  if (!filter) return rows;
  if (Array.isArray(filter)) return filter.map((id) => rows.find((m) => m.id === id)).filter((m): m is EvalModel => !!m);
  return rows.filter(filter);
}

export function getPreset(id: string): Preset | undefined {
  return traces()?.presets.find((p) => p.id === id);
}

export function presetModel(presetId: string, modelId: string, variant: Variant = 'base'): TraceModel | undefined {
  const p = getPreset(presetId);
  if (!p) return undefined;
  const list = variant === 'trie' ? p.models_trie : p.models;
  return list?.find((m) => m.id === modelId);
}

/** The four slide-3 quiz presets, in Q1 to Q4 order. Entries missing from the bundle are skipped. */
export function quizPresets(): Preset[] | undefined {
  if (!traces()) return undefined;
  return QUIZ.map((q) => getPreset(q.presetId)).filter((p): p is Preset => !!p);
}

export function paperRows(): Table2Model[] | undefined {
  return paper()?.table_2_speed_cost;
}
export function paperProprietary(): Table3Model[] | undefined {
  return paper()?.table_3_proprietary;
}
export function businessMetrics(): BusinessMetrics | undefined {
  return paper()?.table_4_business_metrics;
}
export function splits(): DatasetSplit[] | undefined {
  return paper()?.dataset_splits?.splits;
}
export function paperMeta() {
  return paper()?.meta;
}
export function stress(): StressTest | undefined {
  return traces()?.stress_test;
}
export function embedding(): EmbeddingSpace | undefined {
  return traces()?.embedding_space;
}
export function gateSweep(): GateRow[] | undefined {
  return traces()?.eval_metrics?.gate_sweep;
}
export function crossEncoderExample(presetId: string): CrossEncoderExample | undefined {
  return traces()?.cross_encoder_examples?.find((e) => e.preset_id === presetId);
}
export function rescoring(): RescoringEval | undefined {
  return traces()?.rescoring_eval;
}
export function llmMeta(): LlmMeta | undefined {
  return traces()?.llm_meta;
}

const norm = (s: string | null | undefined): string => (s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');

/** Right when the matched merchant id equals the ground-truth id; falls back to a normalised name match
 *  when either id is absent. An unmatched trace (null match) is wrong. */
export function isCorrect(trace: TraceModel | undefined, preset: Preset | undefined): boolean {
  if (!trace || !preset) return false;
  const mid = trace.matched_merchant_id;
  const gid = preset.ground_truth_id;
  if (mid && gid) return mid === gid;
  const mname = norm(trace.matched_merchant_name);
  if (!mname) return false;
  return mname === norm(preset.ground_truth_name);
}

/** Honest count of right answers over the presets that have a trace for this model. Never hand-count. */
export function tally(
  modelId: string,
  presets: Preset[] | undefined,
  variant: Variant = 'base',
): { right: number; total: number } {
  let right = 0;
  let total = 0;
  for (const p of presets ?? []) {
    const m = (variant === 'trie' ? p.models_trie : p.models)?.find((x) => x.id === modelId);
    if (!m) continue;
    total += 1;
    if (isCorrect(m, p)) right += 1;
  }
  return { right, total };
}
