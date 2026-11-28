import type { ComponentType } from 'react';

export type ChapterId = 'xray' | 'stress' | 'wins' | 'phd';
export type ViewId = ChapterId | 'deck';
export type AudienceDepth = 'novice' | 'phd';
export type EngineMode = 'auto' | 'offline';
export type ProvenanceType = 'paper' | 'demo' | 'extension';

/* ---------- Paper ground truth (shared/paper_data.json) ---------- */

export interface Table1Example {
  id: string;
  raw_text: string;
  zip_code: string;
  merchant_id: string;
  merchant_name: string;
  amount: string;
  category: string;
  merchant_type: string;
  address: string;
  phone: string;
  noise_tags: { aggregator: string | null; stem: string; receipt_hash: string };
  source: string;
}

export interface DatasetSplit {
  id: 'rulebased' | 'esd_rd' | 'esd_zs' | 'rawcleansed';
  label: string;
  traffic_pct: number;
  weight: number;
  train_txns: number;
  train_merchants: number;
  test_txns: number;
  seen_in_train: boolean;
  description: string;
}

export interface Table2Model {
  id: string;
  model: string;
  family: 'Decoder-Only' | 'Encoder-Decoder' | 'Encoder-Only';
  stream: 'Fine-tuned LLM' | 'OOTB LLM' | 'Proprietary';
  params_m: number;
  params_label: string;
  weighted_acc: number;
  ootb_acc: number | null;
  ft_delta: number | null;
  train_machine: string;
  infer_machine: string;
  train_hours_per_1m: number;
  train_cost_per_1m: number;
  infer_ms: number;
  infer_ms_table3?: number;
  infer_hours_per_1m: number;
  infer_cost_per_1m: number;
  meets_sla: boolean;
  discrepancy_note?: string;
}

export interface Table3Model {
  model: 'Decoder-Only' | 'Encoder-Decoder' | 'Encoder-Only';
  tokenizer: string;
  vocab_size: number;
  embedding_dim: number;
  layers: number;
  params_m: number;
  train_iters: number;
  train_hours: number;
  index_time_label: string;
  index_time_hours: number;
  reindex_on_update: boolean;
  infer_ms: number;
  acc_rule: number;
  acc_erd: number;
  acc_ezs: number;
  acc_raw: number;
  acc_wt: number;
}

/* ---------- Precomputed traces / live API (v2 data contract) ---------- */

export interface TopTok {
  token: string;
  prob: number;
  masked?: boolean;
}

export interface TraceStep {
  step: number;
  token: string;
  token_id?: number;
  prob: number;
  surprisal: number;
  top5: TopTok[];
  /** v2, Zip-Trie runs only: how many vocabulary tokens survived the mask. */
  allowed_count?: number;
  /** v2, Zip-Trie runs only: softmax *before* masking. */
  unconstrained_top5?: TopTok[];
}

export interface Candidate {
  merchant_id: string;
  canonical_name: string;
  zip_code: string;
  score: number;
}

export interface TraceModel {
  id: string;
  name: string;
  predicted_name: string;
  matched_merchant_id: string;
  matched_merchant_name: string;
  latency_ms: number;
  confidence: number;
  similarity: number;
  passed_gate: boolean;
  token_steps?: TraceStep[];
  top5_candidates?: Candidate[];
  candidate_scores?: RescoreCandidate[];
}

export interface Attention {
  src_tokens: string[];
  gen_tokens: string[];
  /** [layer][gen][src], head-averaged, rows sum to 1 over src. */
  layers: number[][][];
  /** [gen][src], mean over the last two layers. */
  layer_avg: number[][];
  /** [head][gen][src], final layer. */
  heads_last: number[][][];
}

/** [EXTENSION] One ZIP-catalog name scored by the Writer's whole-name length-normalised log-prob. */
export interface RescoreCandidate {
  name: string;
  avg_logprob: number;
  /** softmax over avg_logprob across the whole ZIP catalog */
  prob: number;
}

export interface RescoringMethodRow {
  id: 'greedy_snap' | 'greedy_trie' | 'rescore' | string;
  name: string;
  acc_rule: number;
  acc_erd: number;
  acc_ezs: number;
  acc_raw: number;
  weighted_acc: number;
  infer_ms_p50: number;
  infer_ms_p95: number;
}

export interface RescoringEval {
  meta?: { device?: string; rows_per_split?: number; n_total?: number; avg_catalog_size?: number; max_catalog_size?: number; difficulty?: string };
  methods: RescoringMethodRow[];
  flips?: { trie_wrong_rescore_right: number; trie_right_rescore_wrong: number; snap_wrong_rescore_right?: number; snap_right_rescore_wrong?: number };
}

export interface Preset {
  id: string;
  raw_text: string;
  zip_code: string;
  ground_truth_name: string;
  ground_truth_id: string;
  tokenization?: Record<string, string[]>;
  models: TraceModel[];
  models_trie?: TraceModel[];
  /** [EXTENSION] top-6 whole-name rescoring of the ZIP catalog (optional). */
  trie_rescore?: RescoreCandidate[];
  attention?: Attention;
}

export interface EvalModel {
  id: string;
  name: string;
  params_m: number;
  acc_rule: number;
  acc_erd: number;
  acc_ezs: number;
  acc_raw: number;
  weighted_acc: number;
  infer_ms_p50: number;
  infer_ms_p95: number;
  index_time_s: number;
  /* v3 (all optional, additive) */
  family?: 'llm' | string;
  base_model?: string;
  acc_raw_exact?: number;
  train_s?: number;
  bm25_recall_at5?: number;
  bm25_recall_at5_by_split?: Record<string, number>;
}
/** v2 name, kept so older code keeps compiling. */
export type EvalModelRow = EvalModel;

/** v3: the small general LLM (Qwen2.5-0.5B) comparison. */
export interface LlmMeta {
  base_model: string;
  params_m: number;
  variants: { id: string; label: string; description: string }[];
  prompt_example: string;
  prompt_example_chat_template?: string;
  note: string;
}

export interface GateRow {
  tau_conf: number;
  tau_sim: number;
  coverage: number;
  selective_precision: number;
  false_enrichment_rate: number;
}

export interface StressResult {
  prediction: string;
  correct: boolean;
  confidence: number;
  latency_ms?: number;
}

export interface StressLevel {
  level: number;
  raw_text: string;
  results: Record<string, StressResult>;
}

export interface StressMerchant {
  merchant_id: string;
  canonical_name: string;
  zip_code: string;
  levels: StressLevel[];
}

export interface StressTest {
  levels: Array<{ level: number; label: string }>;
  merchants: StressMerchant[];
}

export interface EmbeddingPoint {
  x: number;
  y: number;
  kind: 'canonical' | 'txn';
  merchant_id: string;
  label: string;
  raw_text?: string;
  split?: string;
  nearest_id?: string;
  nearest_label?: string;
  correct?: boolean;
  group: string;
}

export interface EmbeddingSpace {
  method: string;
  explained_variance?: number[];
  points: EmbeddingPoint[];
  groups: Array<{ id: string; label: string }>;
}

export interface CrossEncoderExample {
  preset_id: string;
  bm25_top5: Array<{ merchant_id: string; merchant_name: string; bm25_score: number; ce_score: number }>;
  winner_id: string;
}

export interface TraceBundle {
  meta: {
    generated_by?: string;
    device?: string;
    mode?: string;
    catalog_size?: number;
    seed?: number;
    difficulty?: string;
    schema_version?: number; // 3 in v3 bundles
  };
  eval_metrics?: { models: EvalModel[]; gate_sweep?: GateRow[] };
  presets: Preset[];
  stress_test?: StressTest;
  embedding_space?: EmbeddingSpace;
  cross_encoder_examples?: CrossEncoderExample[];
  /** [EXTENSION] greedy vs rescoring evaluation on the 4 test splits (optional). */
  rescoring_eval?: RescoringEval;
  /** v3: small general LLM description. */
  llm_meta?: LlmMeta;
}

export interface EngineHealth {
  online: boolean;
  device?: string;
  models_loaded?: string[];
  catalog_size?: number;
  latency_ms?: number;
}

/** One normalised arena run (live API or static snapshot). */
export interface ArenaRun {
  source: 'live' | 'static';
  raw_text: string;
  zip_code: string;
  models: TraceModel[];
  tokenization?: Record<string, string[]>;
  attention?: Attention;
  /** Static mode only: models_trie missing from the JSON, so the toggle cannot switch. */
  trieUnavailable?: boolean;
  ground_truth_name?: string;
  ground_truth_id?: string;
  device?: string;
}

/* ---------- v3 paper data bundle (shared/paper_data.json) ---------- */

export interface PaperData {
  meta: {
    title: string;
    short_title: string;
    authors: string[];
    affiliation: string;
    locations: string[];
    arxiv_id: string;
    date: string;
    venue_year: number;
    production_scale: {
      daily_transactions: number;
      merchant_catalog_size: number;
      latency_sla_ms: number;
      legacy_rule_merchants: number;
      legacy_rule_count: number;
    };
  };
  table_1_examples: Table1Example[];
  dataset_splits: { weights: Record<string, number>; splits: DatasetSplit[] };
  table_2_speed_cost: Table2Model[];
  table_3_proprietary: Table3Model[];
  table_4_business_metrics: {
    before: { rule: number; esd: number; raw: number; all: number; annual_savings_usd: number };
    after: { rule: number; esd: number; raw: number; all: number; annual_savings_usd: number };
  };
  figure_3_tokenizer_heatmap: {
    vocab_sizes: number[];
    tokenizers: string[];
    encoder_only: Record<string, number[]>;
    decoder_only: Record<string, number[]>;
    encoder_decoder: Record<string, number[]>;
  };
  figure_4_scaling: {
    width_sweep: Array<{ dim: number; decoder_only: number; encoder_decoder: number; encoder_only: number }>;
    depth_sweep: Array<{ layers: number; decoder_only: number; encoder_decoder: number; encoder_only: number }>;
  };
}
export type BusinessMetrics = PaperData['table_4_business_metrics'];

/* ---------- v3 scene contract (frozen) ---------- */

export type Mode = 'present' | 'read';
export type Depth = 'plain' | 'phd';
export type Prov = 'paper' | 'live' | 'extension' | 'synthetic' | 'pending';

export interface SceneProps {
  step: number;
  mode: Mode;
  depth: Depth;
  active: boolean;
  theme: 'light' | 'theatre';
}

export interface SceneMeta {
  id: string;
  act: 0 | 1 | 2 | 3 | 4 | 5;
  title: string;
  idea: string;
  steps: number;
  core: boolean;
  provenance: Prov[];
  /** key -> description, shown in the footer while the scene is active */
  keys?: Record<string, string>;
  /** presenter notes, plain text */
  notes?: string;
}

export interface SceneDef extends SceneMeta {
  load: () => Promise<{ default: ComponentType<SceneProps> }>;
}
