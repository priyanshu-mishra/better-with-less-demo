# CLAUDE.md — Agent-Readable Master Handoff & Operating Instructions

> **Purpose**: This file is the primary machine- and agent-readable entrypoint for **Claude Code** taking over **Better with Less Studio**—an interactive university lecture & PhD-level working implementation of *Better with Less: Small Proprietary Models Surpass Large Language Models in Financial Transaction Understanding* (Ding et al., JPMorgan Chase & Co., arXiv:2509.25803v1, Sep 30, 2025).

Read the three companion documents in this folder **before** making any architectural or design changes:
1. `claude_handoff/01_COMPLETE_WORK_LOG_AND_GAP_ASSESSMENT.md` — Every action completed so far, exact metrics, and a candid PhD gap assessment.
2. `claude_handoff/02_COMPREHENSIVE_PRD_AND_DESIGN_OVERHAUL.md` — Complete Product Requirements Document, verified paper ground truth, 33-slide PPTX alignment, **complete visual/readability design overhaul spec**, and **beyond-replication PhD features**.
3. `claude_handoff/03_REPLICATION_AND_CLAUDE_CODE_PROMPT.md` — Replication commands, free cloud/Colab runbook, and user launch prompt.

---

## 1. Project Context & Presentation Flow

- **Workspace Root**: `/Users/priyanshum/Desktop/FSFM/NLP/course_files_export/Presentation/better_with_less_studio`
- **Course & Presenters**: *Neural Networks (November 2026)* — **Saurabh Patil · Priyanshu Mishra · Devesh Thavalam · Anshit Kumar**
- **Attached Presentation**: `./Better-with-Less_combined.pptx` (33 slides, already drafted by the group).
- **In-Class Order of Events**:
  1. First, the group presents their 33-slide PPTX (`Better-with-Less_combined.pptx`) to the class.
  2. Immediately afterward, they switch to **this live interactive web demo** to showcase a real working implementation of the paper, highlight the performance differences across models, and let students—**most of whom have NEVER read the paper**—intuitively see and interact with what happens inside the models.
- **Core Terminology from the PPTX (MUST KEEP CONSISTENT EVERYWHERE)**:
  - **The Matcher** = Encoder-Only (`SBERT 22.7M` / Proprietary `11.03M–11.07M`)
  - **The Writer** = Decoder-Only (`Llama-3 8B` / Proprietary `1.72M` — **Production Winner**)
  - **The Translator** = Encoder-Decoder (`Flan-T5 220M` / Proprietary `1.52M–1.53M`)
- **Slide-3 Warm-Up Quiz (Canonical Classroom Hook)**:
  - `Q1` (Abbreviation): `WMT * NBR3341 AR` (ZIP `72716`) → **Walmart**
  - `Q2` (Aggregator Trap): `GOOGLE * BLMGRB 71X` (ZIP `10022`) → **Bloomberg Terminal**
  - `Q3` (Buried Ticker): `AUTO DBT NFLX * 8Q7N` (ZIP `95032`) → **Netflix**
  - `Q4` (Lookalike Brands): `SWVC EXP 991 TX` (ZIP `75235`) → **Southwest Vacations**

---

## 2. Local Machine & Environment Rules (Apple M4 Pro, 48 GB Unified Memory)

- **Python / `uv`**: `uv` is installed via Homebrew at `/opt/homebrew/bin/uv`. The project `.venv` is already built with **Python 3.12.16** and **PyTorch 2.15.0 (MPS enabled)**.
  - Always run Python via `.venv/bin/python` (or prepend `export PATH="/opt/homebrew/bin:$HOME/.local/bin:$PATH"` for `uv`).
- **Node.js / `npm`**: Installed via `nvm` (**Node v22.20.0**, `npm 11.14.1`).
  - Always run `source "$HOME/.nvm/nvm.sh"` before any `node`/`npm`/`npx` command.
- **Key Commands (`Makefile`)**:
  - `make test` → `.venv/bin/python -m pytest ml/tests services/inference/tests -v` (currently **13/13 passing**)
  - `make train-lecture` → `.venv/bin/python -m ml.train_all --mode lecture --device auto` (~3–4 min on M4 Pro MPS)
  - `make export-traces` → `.venv/bin/python -m ml.export_traces` (updates `shared/precomputed_traces.json`)
  - `make serve-api` → FastAPI live PyTorch inference server on `http://localhost:8000`
  - `make serve-web` → Vite dev server on `http://localhost:5173`
  - `make build-web` → `tsc --noEmit && vite build` inside `apps/web/`

---

## 3. Strict Scientific & Factual Ground-Truth Rules

1. **Single Source of Truth**: `shared/paper_data.json` is strictly verified against the PDF (`arXiv:2509.25803v1`). **NEVER** use numbers or author names from the legacy `../SLIDE_DECK_Better_With_Less.md` (which contained hallucinated author names and wrong Table 2/3 metrics).
2. **Exact Verified Authors**: Wanying Ding, Savinay Narendra, Xiran Shi, Adwait Ratnaparkhi, Chengrui Yang, Nikoo Sabzevar, Ziyan Yin (JPMorgan Chase & Co., 2025).
3. **Within-Paper Discrepancy Transparency**: Explicitly preserve the honest PhD note that Table 2 reports Proprietary Encoder-Only as `11.3M` params / `7.62 ms/txn`, whereas Table 3 reports `11.03M` params / `11.62 ms/txn`.
4. **Provenance Governance**: Every chart, metric, and prediction MUST visibly distinguish:
   - `[PAPER]` — Reported in Ding et al. (2025) on JPMorgan's confidential 7.8M-merchant data.
   - `[LIVE DEMO]` — Measured from our trained PyTorch models on our open/synthetic 5,000+ merchant registry.
   - `[EXTENSION]` — PhD-level extensions beyond the paper (e.g., Attention X-Ray, Zip-Scoped Prefix-Trie, BM25 + Cross-Encoder baseline, Embedding Collapse UMAP/PCA).

---

## 4. Complete Inventory of Existing Working Code

### Backend / ML / Data / Colab
- `shared/paper_data.json` — Verified paper metrics (Tables 1–4, Figs. 1–5).
- `shared/precomputed_traces.json` — 12 real PyTorch inference traces (6 paper + 2 hard + 4 Slide-3 Quiz) + `eval_metrics` + `gate_sweep`.
- `ml/data/build_registry.py` — 5,000-merchant US registry (includes exact paper IDs `JPMC000..JPMC005`, confusers, and `QUIZ001..QUIZ004` + confusers, plus `--external-csv`).
- `ml/data/pos_noise_engine.py` — POS corruption engine (aggregators, hashes, store IDs, vowel drops, tickers, ISO-8583 22-char truncation).
- `ml/data/make_splits.py` — Zero-leakage 4-split generator (`Rulebased`, `ESD_RD`, `ESD_ZS`, `Rawcleansed`) + Jaccard hard-negative mining ($0.75 < J < 1.0$).
- `ml/tokenizers/train_tokenizers.py` — Real HuggingFace `BPE (V=500)`, `WordPiece (V=1000)`, `Unigram (V=500)`.
- `ml/models/prop_decoder.py` — **1,722,624 params (1.72M)** causal Transformer (`BPE V=500, D=128, L=8, nhead=8, d_ff=512`), token-step probability traces, **Zip-Scoped Prefix-Trie Constrained Decoding**.
- `ml/models/prop_encdec.py` — **1,525,760 params (1.53M)** (`4+4` layers, `D=128, d_ff=256`).
- `ml/models/prop_encoder.py` — **11,070,464 params (11.07M)** Bi-Encoder (`WordPiece V=1000, D=512, L=8`, Eq. 1 Contrastive Loss `margin=0.5`).
- `ml/models/baselines.py` — `RulebasedEngine` (regex) & `ESDEngine` (`rapidfuzz` 6-feature + `DecisionTreeClassifier`).
- `ml/retrieval/` — `bm25_index.py`, `vector_index.py`, `production_pipeline.py` (Figure 5 cascade + dual gate).
- `ml/train_all.py`, `ml/inference_bundle.py`, `ml/export_traces.py` — Training, serving bundle, and trace exporter.
- `services/inference/main.py` & `schemas.py` — FastAPI server (`/api/health`, `/api/tokenize`, `/api/arena/run`, `/api/pipeline/simulate`).
- `notebooks/colab_train_and_eval.ipynb` — 15-cell Google Colab notebook (T4/L4/A100 + optional Llama-3-8B QLoRA + `artifacts.zip` + `cloudflared` tunnel).
- `artifacts/` — Trained `.pt` checkpoints, tokenizers, parquets, `eval_metrics.json`, `gate_curve.json`.

### Frontend (`apps/web/src/`)
- `context/StudioContext.tsx`, `lib/apiClient.ts`, `lib/paperData.ts`, `types/index.ts`
- `components/`: `Header.tsx`, `SourceBadge.tsx`, `MathFormula.tsx`, `MetricCard.tsx`, `GlossaryDrawer.tsx`
- `modules/`:
  - `LiveDemoShowcase/LiveDemoShowcase.tsx` (current landing tab)
  - `WarmupQuiz/WarmupQuiz.tsx`
  - `PipelineSimulator/PipelineSimulator.tsx`
  - `ModelArena/ModelArena.tsx`
  - `AblationLab/AblationLab.tsx`
  - `CritiquePanel/CritiquePanel.tsx`
  - `LectureDeck/` (`LectureDeck.tsx`, `slidesData.ts`, `SlideWidgets.tsx`)

---

## 5. Your Mission as Claude Code (Priority Execution Roadmap)

The backend PyTorch foundation is **solid, tested, and real**. Your primary mandate is to transform this from a "working prototype dashboard" into an **extraordinary, publication-grade, Distill.pub / Stripe-caliber interactive classroom experience** that stands out far beyond paper replication:

1. **Priority 1 — Complete Visual & Readability Overhaul (`apps/web/`)**:
   - The current UI is too dense ("crowded developer dashboard"). Overhaul it for **projector-first classroom readability** (`1440×900` / `1920×1080` at 10+ meters viewing distance): generous whitespace, strong typographic hierarchy, scrollytelling / step-by-step narrative flow, zero visual clutter, and a warm, welcoming **Novice-First default** (so cohort members who never read the paper understand every concept in 10 seconds) with seamless **PhD Deep-Dive** drawers/toggles.
2. **Priority 2 — Standout PhD-Level "Beyond Replication" Scientific Features (`ml/` + `services/` + `apps/web/`)**:
   - **Real Self-Attention X-Ray (`PropDecoderOnly`)**: Extract real cross/self-attention weights from the final decoder layers and render an interactive token-to-token attention arc/heatmap proving *visually* that the 1.72M Writer ignores `GOOGLE *` and `XQQJWQ9V4F4` while locking onto `BLMGRB` / `SWA`.
   - **Harder, Calibrated Benchmark Mode (`--difficulty realistic`)**: Calibrate synthetic noise & confuser density so the local `Rawcleansed` accuracy lands realistically (~70–78% instead of 96%), making the **Dual Safety Gate (`τ_conf`, `τ_sim`)** trade-off genuinely dramatic and realistic!
   - **Real Missing-Baseline Ablation (`BM25 + Tiny Cross-Encoder Reranker`)**: Implement the exact baseline the paper *omitted* (and that a sharp PhD reviewer would immediately ask about!), benchmark its latency & accuracy alongside the 3 paper models, and showcase it as an original PhD contribution.
   - **Real 2D Embedding Space Visualizer (PCA/UMAP)**: Project `PropEncoderOnly` (11.07M) embeddings of raw transactions vs. canonical merchants into interactive 2D coordinates so students can *literally see* why Encoder-Only struggles on ambiguous `Rawcleansed` clusters and why Jaccard hard negatives matter.
   - **Real SBERT (`all-MiniLM-L6-v2`) OOTB vs. Fine-Tuned Check** (optional `setup-llm` / Colab run) & **Interactive Zip-Trie Logit Masking Inspector** showing real masked vs. unmasked logits from `PropDecoderOnly`.
3. **Priority 3 — Bulletproof Lecture Delivery & Zero-Cost Cloud Deploy**:
   - Ensure `npm run build` produces a 100% self-contained static site ready for 1-click free hosting (Netlify Drop / Vercel / GitHub Pages) AND seamless live connection to either local M4 Pro (`localhost:8000`) or Google Colab Free T4 (`trycloudflare.com`).
   - Verify visually in a real browser at desktop/projector viewport sizes and ensure `make test` + `make build-web` pass with zero errors.
