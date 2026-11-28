# 04 — v2.0 Data Contract (ML ⇄ API ⇄ Web)

Authoritative interface between the three v2.0 workstreams. All additions are **additive**: existing
fields in `shared/precomputed_traces.json` and the API stay exactly as they are.

Model ids (arena / eval rows): `prop_decoder` (Writer 1.72M), `prop_encdec` (Translator 1.53M),
`prop_encoder` (Matcher 11.07M), `esd`, `rulebased`, **new** `bm25_cross_encoder` (ZIP-BM25 Top-5 → TinyCrossEncoder ~1.5M, `[EXTENSION]`).

## 1. Cross-encoder module — `ml/models/cross_encoder.py` (owner: ML-Train)

```python
@dataclass
class CrossEncoderConfig: vocab_size=1000; d_model=128; n_layers=4; nhead=4; d_ff=1024; max_len=96; dropout=0.1
class TinyCrossEncoder(nn.Module):
    # input: [CLS] raw_text [SEP] candidate_name [SEP] (WordPiece-1000 tokenizer, artifacts/tokenizers/wordpiece_1000.json)
    # segment embeddings (0 = raw, 1 = candidate); bidirectional encoder; CLS -> Linear -> 1 logit (relevance)
    def count_parameters(self) -> int: ...
def encode_pair(tokenizer, raw_text: str, candidate: str, max_len: int) -> tuple[list[int], list[int]]  # (ids, segment_ids)
@torch.no_grad()
def rerank(model, tokenizer, raw_text: str, candidates: list[str], device) -> list[tuple[int, float]]
    # returns [(candidate_index, sigmoid_score)] sorted desc
def save_cross_encoder(model, path: Path) / load_cross_encoder(path: Path, device) -> TinyCrossEncoder
    # checkpoint: {"config": asdict(cfg), "state_dict": ...} at artifacts/models/cross_encoder.pt
```
Training: pointwise BCE (or listwise softmax CE) over the gold merchant + BM25 Top-k negatives (ZIP-filtered) + Jaccard hard negatives. Target ~1.4–1.6M params.

## 2. Realistic difficulty (owner: ML-Train)
`python -m ml.train_all --mode lecture --difficulty realistic --device auto` (choices `easy|realistic`, default **`realistic`**).
`artifacts/manifest.json` gains `"difficulty"`. Target local Rawcleansed for Writer ≈ 0.70–0.80.
`eval_metrics.json` model rows gain the `bm25_cross_encoder` row (same keys as others: `id,name,params_m,acc_rule,acc_erd,acc_ezs,acc_raw,weighted_acc,infer_ms_p50,infer_ms_p95,index_time_s`).

## 3. Decoder attention + trie inspector (owner: ML-Inference)
`PropDecoderOnly.generate(..., return_attention: bool = False)` → when True returns a 4th value:
```json
{"src_tokens": ["google","*","bl","mg","rb","71","xa"],   // display tokens of the raw prompt (no BOS/SEP)
 "gen_tokens": ["bloom","berg"," terminal"],
 "layers": [[[...]]],   // [L][n_gen][n_src] head-averaged attention from each generated step's query to src positions, rows renormalised to sum 1 over src
 "layer_avg": [[...]],  // [n_gen][n_src] mean over the last 2 layers
 "heads_last": [[[...]]] // [nhead][n_gen][n_src] final layer per head
}
```
When Zip-Trie is active every `token_steps[i]` gains `"allowed_count": int` and `"unconstrained_top5": [{"token","prob"}]` (softmax before masking), and `top5` entries that were masked carry `"masked": true` where relevant.

## 4. `shared/precomputed_traces.json` additions (owner: ML-Inference)
```jsonc
{
  "meta": { ..., "difficulty": "realistic", "schema_version": 2 },
  "eval_metrics": { "models": [... + bm25_cross_encoder], "gate_sweep": [...] },
  "presets": [{
     ...existing...,
     "models_trie": [ /* same shape as models, run with use_trie_mask=True */ ],
     "attention": { /* §3 object for the Writer, unconstrained run */ }
  }],
  "stress_test": {
    "levels": [{"level":0,"label":"Clean"},{"level":1,"label":"Casing & spacing"},{"level":2,"label":"Aggregator prefix"},
               {"level":3,"label":"Vowel drop / abbreviation"},{"level":4,"label":"Receipt hash + store ID"},{"level":5,"label":"22-char truncation"}],
    "merchants": [{
      "merchant_id": "JPMC003", "canonical_name": "Southwest Air", "zip_code": "13579",
      "levels": [{"level": 0, "raw_text": "SOUTHWEST AIR",
                  "results": {"<model_id>": {"prediction": "Southwest Air", "correct": true, "confidence": 0.98, "latency_ms": 4.1}}}]
    }]   // 6–8 merchants (paper + quiz), deterministic seeds, each level cumulative over the previous
  },
  "embedding_space": {
    "method": "pca", "explained_variance": [0.21, 0.13],
    "points": [{"x": 0.1, "y": -0.4, "kind": "canonical" | "txn", "merchant_id": "JPMC003", "label": "Southwest Air",
                "raw_text": "SWA * EARLYBRD ..." /* txn only */, "split": "rawcleansed" /* txn only */,
                "nearest_id": "JPMC003", "nearest_label": "Southwest Air", "correct": true /* txn only */, "group": "southwest"}],
    "groups": [{"id": "southwest", "label": "Southwest family (hard negatives)"}]
  },   // 150–250 points, includes Southwest Air / Vacations / Credit Services, Google Ads / Pay / Workspace, Netflix / NFL Shop
  "cross_encoder_examples": [{"preset_id": "quiz_blmgrb", "bm25_top5": [{"merchant_id","merchant_name","bm25_score","ce_score"}], "winner_id": "..."}]
}
```

## 5. API additions (owner: ML-Inference)
- `/api/arena/run` response model list includes `bm25_cross_encoder` when the checkpoint exists.
- `POST /api/attention` `{raw_text, zip_code}` → §3 object.
- `POST /api/stress` `{merchant_name, zip_code, level}` → `{raw_text, results}` (same shape as one stress level).
- `GET /api/embedding_space` → §4 `embedding_space` object.
Web must work 100% from the static JSON when the API is down (offline parity).

## 6. Web consumption (owner: Web)
Web reads the above via `apps/web/src/lib/apiClient.ts`. Every new field is optional in TS types and every view degrades
gracefully (shows "Run `make export-traces`" note) if absent.

## 7. Small-LLM baseline fields (schema_version 3, owner: ML-Inference) [EXTENSION]
All additive and optional; export skips them if `transformers`/`peft`/weights are absent (`make export-traces` never breaks). Produced by `make eval-llm` (`ml/eval_small_llm.py`) then `make export-traces`.
Variant ids (binding): `small_llm_zeroshot`, `small_llm_fewshot`, `small_llm_lora`. Base model `Qwen/Qwen2.5-0.5B-Instruct`.

- `meta.schema_version` = 3.
- `eval_metrics.models[]` gains three rows with the usual keys plus `"family":"llm"`, `"base_model"`, `"acc_raw_exact"` (Rawcleansed raw-string exact match before the BM25 snap), and `"train_s"` (LoRA only):
```json
{"id":"small_llm_lora","name":"Qwen2.5-0.5B + LoRA","params_m":494.03,"acc_rule":0.9867,"acc_erd":0.9967,"acc_ezs":0.9433,"acc_raw":0.8567,"weighted_acc":0.9578,"infer_ms_p50":56.22,"infer_ms_p95":..., "index_time_s":0.0,"family":"llm","base_model":"Qwen/Qwen2.5-0.5B-Instruct","acc_raw_exact":0.24,"train_s":200.0}
```
- `presets[].models[]` (not `models_trie`) gets one TraceModel per variant, same shape as other models (`id,name,predicted_name,matched_merchant_id,matched_merchant_name,latency_ms,confidence,similarity,passed_gate,token_steps,top5_candidates`). `predicted_name` is the generated string; matched_* is its ZIP-scoped BM25 snap; `confidence` = mean generated-token probability; `token_steps[i]` = `{step,token,token_id,prob,surprisal,top5:[{token,prob}]}` (LLM tokenizer, no trie fields). Example (`quiz_blmgrb`, zero-shot): `{"id":"small_llm_zeroshot","predicted_name":"BLMGRB","matched_merchant_name":"Bloomberg Terminal","confidence":0.8798,"passed_gate":true,...}`.
- `stress_test.merchants[].levels[].results` gains the three variant ids: `{"prediction","correct","confidence","latency_ms"}` (prediction = snapped catalogue name).
- Top-level `llm_meta`:
```json
{"base_model":"Qwen/Qwen2.5-0.5B-Instruct","params_m":494.03,
 "variants":[{"id":"small_llm_zeroshot","label":"Qwen2.5-0.5B zero-shot","description":"..."}, ...],
 "prompt_example":"Normalise this bank transaction descriptor to the merchant's canonical brand name. Descriptor: GOOGLE * BLMGRB 71X  ZIP: 10022. Answer with the name only.",
 "prompt_example_chat_template":"<|im_start|>system ...", "note":"honest caveat text"}
```
Quiz receipt strings are now Q2 `GOOGLE * BLMGRB 71X` and Q3 `AUTO DBT NFLX * 8Q7N` (deck-exact).
