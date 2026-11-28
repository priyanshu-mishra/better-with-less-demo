# 05 — v2.0 Overhaul: Measured Results & Status (2026-11-27)

All numbers `[LIVE DEMO]` / `[EXTENSION]`: our PyTorch models on the synthetic 5,000-merchant registry,
`make train-lecture` (`--difficulty realistic`, Apple M4 Pro MPS, seed 42), 300 test txns per split (≈ ±2.5 pt SE).

## Local evaluation (artifacts/results/eval_metrics.json)
| Model | Params | Rule | ESD_RD | ESD_ZS | Raw | WA | p50 |
|---|---|---|---|---|---|---|---|
| Writer (Decoder-Only) | 1.72M | 0.993 | 0.970 | 0.903 | **0.780** | 0.941 | 43.8 ms |
| Translator (Enc-Dec) | 1.53M | 0.997 | 0.987 | 0.943 | 0.840 | 0.960 | 39.3 ms |
| ZIP-BM25 → Tiny Cross-Encoder [EXT] | 1.46M | 0.987 | 0.970 | 0.877 | 0.650 | 0.909 | 1.9 ms |
| Matcher (Encoder-Only) | 11.07M | 0.927 | 0.583 | 0.403 | 0.260 | 0.720 | 2.4 ms |
| ESD | 0.01M | 0.920 | 0.767 | 0.473 | 0.053 | 0.696 | 0.08 ms |
| Rulebased | 0 | 0.883 | 0 | 0 | 0 | 0.556 | 0.02 ms |

Deviation from paper to state openly: our Translator beats our Writer on Rawcleansed (paper: Writer 72% > Translator 66%).

## Dual Safety Gate — full 11×11 (τ_conf, τ_sim) grid, Writer
τ=0.5/0.5: 99.3% coverage, 91.4% precision · 0.7/0.7: 92.8%, 94.1% · 0.8/0.8: 77.3%, 96.7% · 0.9/0.9: 63.3%, 99.0%.

## Writer decoding ablation [EXT] (artifacts/results/rescoring_eval.json)
| Decoding | Raw | WA | p50 |
|---|---|---|---|
| Greedy + BM25 snap (production path) | 78.0 | 94.10 | 43.5 ms |
| Greedy + Zip-Trie | **89.0** | **96.95** | 55.5 ms |
| Whole-name ZIP-catalog rescoring | 84.0 | 95.75 | **7.2 ms** |
Rescoring fixes the Q2 garden-path (greedy+trie: "google pay"; rescoring: Bloomberg Terminal) and is 12/12 on presets,
but on the full splits it fixes 26 / breaks 48 vs greedy+trie — a trade-off, not a free win.

## Other findings
- Embedding space (Matcher): PCA PC1+PC2 explain 99.6% of variance → near-collapsed geometry; 38% of 180 noisy receipts land nearest the wrong anchor.
- Attention X-Ray on Q2: unconstrained Writer generates "google boomb" (BM25 snaps to Bloomberg); final-layer attention peaks on `m` of BLMGRB (14%), aggregator tokens 4–6% each. The UI computes its claim from data (≥65% signal threshold) rather than asserting it.

## Verification
`make test` 35/35 · `npm run typecheck` 0 errors · `npm run build` clean (largest chunk 453 kB, no warning) ·
v2 API verified live on :8010 (health lists 6 models; /api/attention, /api/stress, /api/embedding_space, trie_mode) ·
browser QA 1440×900: all 4 chapters no overflow, nothing <14px, no pending notes; dark+PhD checked on Ch1.

## Known leftovers
- v1 servers on :8000/:5173 were replaced by v2 at 12:46 (user-approved restart); launch configs in `.claude/launch.json` (`api`, `web`).
- Web `apiClient` does not yet send `trie_mode`; the rescoring panel is static-data driven.
- LectureDeck keeps its v1 internal styling.
- Colab notebook not re-run for v2 (cross-encoder / realistic difficulty not yet in it).

## Small-LLM baseline (Qwen2.5-0.5B-Instruct, 494M params) [EXTENSION]
`make setup-llm && make eval-llm` (`python -m ml.eval_small_llm`), MPS fp16, batch 1, greedy, max 12 new tokens, same 4 splits x 300 rows,
same ZIP-scoped BM25 snap and weighted-accuracy helper as the other rows. n=300 per split, about +/-2.5 pt SE.
Few-shot examples: 6 fixed train rows (seed 42). LoRA: r=16 (alpha 32, all attention+MLP projections, 8.8M trainable), 4,000 train pairs, 1 epoch, 250 steps, lr 2e-4, **200 s** on M4 Pro MPS; adapter 35 MB at `artifacts/models/small_llm_lora/`.

| Model | Params | Rule | ESD_RD | ESD_ZS | Raw | WA | p50 | Raw string-exact (pre-snap) |
|---|---|---|---|---|---|---|---|---|
| Writer (Decoder-Only) | 1.72M | 0.993 | 0.970 | 0.903 | 0.780 | 0.941 | 43.8 ms | n/a |
| Translator (Enc-Dec) | 1.53M | 0.997 | 0.987 | 0.943 | 0.840 | 0.960 | 39.3 ms | n/a |
| ZIP-BM25 -> Tiny Cross-Encoder | 1.46M | 0.987 | 0.970 | 0.877 | 0.650 | 0.909 | 1.9 ms | n/a |
| Matcher (Encoder-Only) | 11.07M | 0.927 | 0.583 | 0.403 | 0.260 | 0.720 | 2.4 ms | n/a |
| ESD | 0.01M | 0.920 | 0.767 | 0.473 | 0.053 | 0.696 | 0.08 ms | n/a |
| Rulebased | 0 | 0.883 | 0 | 0 | 0 | 0.556 | 0.02 ms | n/a |
| Qwen 0.5B zero-shot | 494M | 0.953 | 0.853 | 0.703 | 0.510 | 0.835 | 75 ms | 0.000 |
| Qwen 0.5B few-shot (6) | 494M | 0.963 | 0.917 | 0.847 | 0.583 | 0.874 | 103 ms | 0.000 |
| Qwen 0.5B + LoRA | 494M | 0.987 | 0.997 | 0.943 | **0.857** | **0.958** | 56 ms | 0.240 |

Findings (honest):
- **The LoRA LLM beats the Writer on Rawcleansed (0.857 vs 0.780, +7.7 pt, > 2 SE) and on WA (0.958 vs 0.941)**, and is statistically level with the Translator (Raw 0.840, WA 0.960). It is ~290x larger than the Writer and 320x the Translator, and 1.3-1.4x slower than them at p50 on this machine. The paper's "small specialised beats general LLM" claim is therefore *not* reproduced against a LoRA-tuned 0.5B LLM at this scale; it holds against zero/few-shot (Raw 0.51 / 0.58) and for latency/params.
- Zero/few-shot headline numbers are largely carried by the BM25 snap: the raw string-exact match on Rawcleansed is 0% (the model mostly copies the descriptor). The pre-snap string-exact for LoRA on Rawcleansed is only 0.24: it often emits a plausible brand ("Walmart Supercenter") that the ZIP-catalogue snap then corrects.
- Quiz receipts (updated strings `GOOGLE * BLMGRB 71X`, `AUTO DBT NFLX * 8Q7N`): Q2 Writer "google boomb" -> Bloomberg (correct, gate pass); Translator "google books" -> Google Workspace (wrong, gate pass); Matcher, Cross-Encoder, zero-shot LLM correct; few-shot and LoRA LLM answer "Google" -> Google Pay (wrong). Q3: Writer, Translator, Cross-Encoder correct; Matcher -> Automated Banking Services (wrong); zero-shot LLM -> NFL Shop (wrong lookalike); few-shot and LoRA -> Automated Banking Services (wrong).

## v3 "The Programme" frontend redesign status (2026-11-27)
- **All 17 scenes implemented across Acts 0–5** following `DESIGN.md`, `PRODUCT.md`, `build_spec.md` (W1–W5), and `foundation_notes.md`:
  - Act 0 (`open`, 6 steps) & Act 1 (`problem`, `architectures`, `headline`)
  - Act 2 (`build`, `xray`, `scoreboard`)
  - Act 3 (`showdown`, 6 steps — honest framing: untuned loses, LoRA edges ahead mirroring paper Llama-3-8B, directory snap dependency, small M4 batch-1 latency gap caveat, per-receipt Q1–Q4 edition)
  - Act 4a (`quiz`, `attention`, `trie`, `rerank`) & Act 4b (`embedding`, `stress`, `gate`)
  - Act 5 (`notebook` with `scripts/extract-notebook.mjs` → 21 cells in `src/data/notebook.generated.json`, `limits` with verbatim credits & all 7 paper authors)
- **Integration & cleanup:**
  - Removed `apps/web/src/_legacy/` and unused dependencies (`recharts`, `lucide-react`, `@fontsource-variable/fraunces`, `@fontsource-variable/instrument-sans`, `@fontsource/jetbrains-mono`).
  - Added `"prebuild": "node scripts/extract-notebook.mjs"` to `apps/web/package.json`.
  - Gated dev gallery (`#/__glyphs`) behind `import.meta.env.DEV` so it is excluded from production `dist/`.
  - Added outermost FastAPI `PrivateNetworkAccessMiddleware` (`Access-Control-Allow-Private-Network: true`) and `allow_credentials=False` in `services/inference/main.py`, plus `test_pna_preflight_header` in `services/inference/tests/test_api.py`.
  - Updated remaining `71XA` prose mention in `claude_handoff/v3/design_round.md` to `71X`.
- **Final verification:**
  - `make test`: **43/43 passed**.
  - `impeccable detect --json apps/web/src`: **0 findings** (`[]`).
  - `npm run typecheck && npm run build`: **0 errors**, clean production build with `precomputed_traces` in its own chunk.
  - Headless Chrome verification across all 67 steps of all 17 scenes on `vite preview` (static `dist/`, API stopped), plus Theatre theme, PhD depth, and Reader mode (1440px & 390px): **0 console/page errors**, **0 overflow/stub/small-font issues** (min rendered font ≥17px).
