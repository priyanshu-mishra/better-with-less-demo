/** Display registry for models. Numbers (params, accuracy, latency) always come from eval rows or paper rows. */

export type ModelColor = 'writer' | 'translator' | 'matcher' | 'llm' | 'extension' | 'baseline';
export type ModelPattern = 'solid' | 'outline' | 'hatch';

export interface ModelInfo {
  id: string;
  /** "The Writer" */
  name: string;
  /** "the writer", lowercase for direct labels */
  short: string;
  /** "decoder-only" */
  family: string;
  color: ModelColor;
  /** pictogram name from design/pictograms */
  pictogram: string;
  pattern: ModelPattern;
  /** true when the model only exists in the paper tables (never run by us) */
  paperOnly?: boolean;
}

/** Full class strings so Tailwind keeps them. */
export const COLOR_CLASSES: Record<ModelColor, { field: string; ink: string; edge: string; var: string }> = {
  writer: { field: 'bg-writer', ink: 'text-writer-ink', edge: 'border-writer-ink', var: 'writer' },
  translator: { field: 'bg-translator', ink: 'text-translator-ink', edge: 'border-translator-ink', var: 'translator' },
  matcher: { field: 'bg-matcher', ink: 'text-matcher-ink', edge: 'border-matcher-ink', var: 'matcher' },
  llm: { field: 'bg-llm', ink: 'text-llm-ink', edge: 'border-llm-ink', var: 'llm' },
  extension: { field: 'bg-extension', ink: 'text-ink', edge: 'border-ink', var: 'extension' },
  baseline: { field: 'bg-baseline', ink: 'text-baseline-ink', edge: 'border-baseline-ink', var: 'baseline' },
};

export const MODELS: Record<string, ModelInfo> = {
  prop_decoder: { id: 'prop_decoder', name: 'The Writer', short: 'the writer', family: 'decoder-only', color: 'writer', pictogram: 'writer', pattern: 'solid' },
  prop_encdec: { id: 'prop_encdec', name: 'The Translator', short: 'the translator', family: 'encoder-decoder', color: 'translator', pictogram: 'translator', pattern: 'solid' },
  prop_encoder: { id: 'prop_encoder', name: 'The Matcher', short: 'the matcher', family: 'encoder-only', color: 'matcher', pictogram: 'matcher', pattern: 'solid' },
  bm25_cross_encoder: { id: 'bm25_cross_encoder', name: 'BM25 → tiny cross-encoder', short: 'bm25 → cross-encoder', family: 'retrieve + rerank', color: 'extension', pictogram: 'rerank', pattern: 'solid' },
  esd: { id: 'esd', name: 'ESD (string distance)', short: 'esd', family: 'baseline', color: 'baseline', pictogram: 'esd', pattern: 'solid' },
  rulebased: { id: 'rulebased', name: 'Rules', short: 'rules', family: 'baseline', color: 'baseline', pictogram: 'rules', pattern: 'solid' },
  small_llm_zeroshot: { id: 'small_llm_zeroshot', name: 'Qwen2.5-0.5B · zero-shot', short: 'qwen2.5-0.5b zero-shot', family: 'general LLM', color: 'llm', pictogram: 'llm', pattern: 'outline' },
  small_llm_fewshot: { id: 'small_llm_fewshot', name: 'Qwen2.5-0.5B · few-shot', short: 'qwen2.5-0.5b few-shot', family: 'general LLM', color: 'llm', pictogram: 'llm', pattern: 'hatch' },
  small_llm_lora: { id: 'small_llm_lora', name: 'Qwen2.5-0.5B · LoRA', short: 'qwen2.5-0.5b lora', family: 'general LLM', color: 'llm', pictogram: 'llm', pattern: 'solid' },
  // Paper-only rows (paper_data table_2_speed_cost ids). Drawn in llm colour with a PAPER tag by the caller.
  llama3_ft: { id: 'llama3_ft', name: 'Llama-3 8B', short: 'llama-3 8b', family: 'decoder-only LLM', color: 'llm', pictogram: 'llm', pattern: 'solid', paperOnly: true },
  flan_t5_ft: { id: 'flan_t5_ft', name: 'Flan-T5 220M', short: 'flan-t5 220m', family: 'encoder-decoder LLM', color: 'llm', pictogram: 'llm', pattern: 'solid', paperOnly: true },
  sbert_ootb: { id: 'sbert_ootb', name: 'SBERT 22.7M', short: 'sbert 22.7m', family: 'encoder-only LLM', color: 'llm', pictogram: 'llm', pattern: 'solid', paperOnly: true },
};

/** The six models our replication trains and compares, in showdown order. */
export const REPLICATION_MODEL_IDS = ['prop_decoder', 'prop_encdec', 'prop_encoder', 'esd', 'rulebased', 'bm25_cross_encoder'] as const;
/** The three Qwen variants. */
export const SMALL_LLM_IDS = ['small_llm_zeroshot', 'small_llm_fewshot', 'small_llm_lora'] as const;
/** The three specialists (The Writer, The Translator, The Matcher). */
export const SPECIALIST_IDS = ['prop_decoder', 'prop_encdec', 'prop_encoder'] as const;

/** Never throws; unknown ids render as a baseline-coloured generic model. */
export function modelInfo(id: string, fallbackName?: string): ModelInfo {
  return (
    MODELS[id] ?? {
      id,
      name: fallbackName ?? id,
      short: (fallbackName ?? id).toLowerCase(),
      family: '',
      color: id.startsWith('small_llm') || id.includes('llm') ? 'llm' : 'baseline',
      pictogram: 'storefront',
      pattern: 'solid',
    }
  );
}
