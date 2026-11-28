import {
  getEval,
  isCorrect,
  llmMeta,
  paperRows,
  quizPresets,
  tally,
  QUIZ,
  presetModel,
  type Variant,
} from '@/data';
import type { EvalModel, LlmMeta, Preset, Table2Model, TraceModel } from '@/types';

export const LLM_IDS = ['small_llm_zeroshot', 'small_llm_fewshot', 'small_llm_lora'] as const;

export interface ShowdownData {
  writer?: EvalModel;
  translator?: EvalModel;
  zero?: EvalModel;
  few?: EvalModel;
  lora?: EvalModel;
  meta?: LlmMeta;
  llama?: Table2Model;
  paperWriter?: Table2Model;
  presets?: Preset[];
  /** sample size per split, parsed from llm_meta.note ("n=300 per split") */
  n?: number;
}

export function showdownData(): ShowdownData {
  const meta = llmMeta();
  const n = meta?.note.match(/n\s*=\s*(\d+)/)?.[1];
  const rows = paperRows();
  return {
    writer: getEval('prop_decoder'),
    translator: getEval('prop_encdec'),
    zero: getEval('small_llm_zeroshot'),
    few: getEval('small_llm_fewshot'),
    lora: getEval('small_llm_lora'),
    meta,
    llama: rows?.find((r) => r.id === 'llama3_ft'),
    paperWriter: rows?.find((r) => r.id === 'prop_decoder'),
    presets: quizPresets(),
    n: n ? Number(n) : undefined,
  };
}

/** Binomial standard error of an accuracy p over n rows. */
export const se = (p: number, n: number): number => Math.sqrt((p * (1 - p)) / n);

export interface ReceiptCell {
  modelId: string;
  trace?: TraceModel;
  ok: boolean;
}

export function receiptCells(preset: Preset, ids: readonly string[], variant: Variant = 'base'): ReceiptCell[] {
  return ids.map((id) => {
    const trace = presetModel(preset.id, id, variant);
    return { modelId: id, trace, ok: isCorrect(trace, preset) };
  });
}

/** Facts highlighted on the per-receipt step. Each is true in the data or it is absent. */
export function receiptFacts(presets: Preset[] | undefined) {
  const q = (n: number) => {
    const item = QUIZ.find((x) => x.q === n);
    const preset = presets?.find((p) => p.id === item?.presetId);
    return { item, preset };
  };
  const q2 = q(2);
  const q3 = q(3);
  const writer2 = q2.preset ? presetModel(q2.preset.id, 'prop_decoder') : undefined;
  const lora2 = q2.preset ? presetModel(q2.preset.id, 'small_llm_lora') : undefined;
  const q2holds = !!(q2.preset && isCorrect(writer2, q2.preset) && lora2 && !isCorrect(lora2, q2.preset));
  const llm3 = q3.preset ? LLM_IDS.map((id) => presetModel(q3.preset!.id, id)) : [];
  const q3holds = !!(q3.preset && llm3.length === 3 && llm3.every((t) => t && !isCorrect(t, q3.preset)));
  const writer3 = q3.preset ? presetModel(q3.preset.id, 'prop_decoder') : undefined;
  return { q2, q3, writer2, lora2, q2holds, q3holds, writer3, writer3ok: isCorrect(writer3, q3.preset) };
}

export { tally };
