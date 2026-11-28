# 01 — Complete Work Log, Verified Artifacts & PhD Gap Assessment

> This document records every single action, audit discovery, engineering decision, training run, and verification result completed so far, followed by a candid PhD-level gap assessment to guide **Claude Code**'s overhaul and upgrades.

---

## Part 1: Chronological Work Log (Everything Done So Far)

### Step 1 — Forensic Audit of Paper & Legacy Draft Assets
We audited the source paper (`Better with Less - Small Proprietary Models Surpass Large Language Models in Financial Transaction Understanding.pdf`, Ding et al., JPMorgan Chase & Co., `arXiv:2509.25803v1`, Sep 30, 2025) alongside all prior workspace files (`../SLIDE_DECK_Better_With_Less.md`, `../PRD_Better_With_Less.md`, `../better-with-less-explainer.html`, `01_PAPER_MASTERCLASS.md`–`04_PRESENTER_SCRIPTS.md`, `demo_baseline.py`, `interactive_studio.html`).

**Key Findings & Corrections Made**:
1. Caught **hallucinated author names** and **wrong Table 2/3 numbers** in the legacy `../SLIDE_DECK_Better_With_Less.md` (e.g., wrong author names, Encoder-Only Rule/ERD/EZS listed as 65/53/47% instead of **56/87/82%**, Flan-T5 cost listed as \$161.46 instead of **\$22.56**, vocab sweep up to 20k instead of **100–10,000**).
2. Preserved and documented the real **within-paper inconsistency** between Table 2 and Table 3 for Proprietary Encoder-Only (`11.3M` params & `7.62 ms/txn` in Table 2 vs. `11.03M` params & `11.62 ms/txn` in Table 3).
3. Verified that `demo_baseline.py` was only a 66-line `scikit-learn` TF-IDF toy script over 120 merchants—no PyTorch, no Transformers, no tokenizers, no ESD decision tree, no Rawcleansed split, and no dual gate.
4. Locked all verified paper facts into a single machine-readable ground truth: `shared/paper_data.json`.

### Step 2 — Local Toolchain Discovery & Python 3.12 Setup
- Detected hardware: **Apple M4 Pro, 48 GB Unified Memory**.
- Located Homebrew `uv 0.13.7` (`/opt/homebrew/bin/uv`) and nvm `Node v22.20.0` / `npm 11.14.1` (`~/.nvm`).
- Created `pyproject.toml` and `Makefile`, initialized `.venv` with Python `3.12.16` and PyTorch `2.15.0` with **MPS acceleration verified (`torch.backends.mps.is_available() == True`)**.

### Step 3 — Faithful PyTorch ML Pipeline (`ml/`)
Built a clean, modular, tested PyTorch implementation replicating Section 3, Section 4, Table 3, and Figure 5 of Ding et al. (2025):
- **`ml/data/build_registry.py`**: Generates a 5,000-merchant (lecture mode) or 100,000-merchant (full mode) US canonical registry containing:
  - All 6 exact paper merchants (`JPMC000`–`JPMC005`: Panera Bread, Home Shopping Network, Microsoft, Southwest Air, Family Express, Google Ads) with exact paper ZIPs + deliberate confuser neighbors.
  - All 4 Slide-3 PPTX Warm-Up Quiz merchants (`QUIZ001`–`QUIZ004`: Walmart, Bloomberg Terminal, Netflix, Southwest Vacations) + their exact lookalike confusers (`Google Pay`, `Google Workspace`, `NFL Shop`, `Southwest Airlines`, `Southwest Credit Services`, `Weight Watchers`).
  - Support for ingesting external CSVs (`--external-csv`) from Kaggle/HuggingFace.
- **`ml/data/pos_noise_engine.py`**: Parameterized ISO-8583 / Visa clearing noise generator (aggregator prefixes `SQ *`, `GOOGLE *`, `AUTO DBT`, `TST*`, `PAYPAL *`, `AMZN MKTP`; random receipt hashes; store IDs; vowel dropping; ticker aliases; sub-brands; 22-char truncation).
- **`ml/data/make_splits.py`**: Zero-leakage 4-split generator holding out merchant IDs *before* transaction synthesis (`Rulebased`, `ESD_RD`, strictly unseen `ESD_ZS`, strictly unseen `Rawcleansed`), computing exact Weighted Accuracy (`0.63*Rule + 0.085*ERD + 0.085*EZS + 0.20*Raw`), plus inverted char-trigram **Jaccard Hard-Negative Mining** ($0.75 < J(m^+, m^-) < 1.0$).
- **`ml/tokenizers/train_tokenizers.py`**: Real HuggingFace `tokenizers` trained from scratch: `bpe_500.json`, `wordpiece_1000.json`, `unigram_500.json`.
- **`ml/models/`**:
  - `prop_decoder.py`: **1,722,624 params (1.72M)** causal Transformer (`BPE V=500, D=128, L=8, nhead=8, d_ff=512`), target-masked Cross-Entropy, greedy decoding with per-token softmax Top-5 & surprisal, plus **Zip-Scoped Prefix-Trie Constrained Decoding**.
  - `prop_encdec.py`: **1,525,760 params (1.53M)** (`4+4` layers, `D=128, d_ff=256`).
  - `prop_encoder.py`: **11,070,464 params (11.07M)** Bi-Encoder (`WordPiece V=1000, D=512, L=8`, Eq. 1 Contrastive Loss `margin=0.5`).
  - `baselines.py`: `RulebasedEngine` (regex) & `ESDEngine` (`rapidfuzz` 6-feature + `DecisionTreeClassifier`).
- **`ml/retrieval/`**:
  - `bm25_index.py` (ZIP-filtered `BM25Okapi`, `0.129s` index build)
  - `vector_index.py` (ZIP-filtered cosine dense vector search, `0.983s` index build — ~7.6× slower re-indexing)
  - `production_pipeline.py` (Figure 5 cascade + dual `(τ_conf, τ_sim)` gate sweep).

### Step 4 — Real Training Run & Automated Verification
Executed `.venv/bin/python -m ml.train_all --mode lecture --device auto` on Apple M4 Pro (MPS) and exported 12 real PyTorch traces to `shared/precomputed_traces.json`:

| Model | Params | Rulebased | ESD_RD | ESD_ZS | Rawcleansed | Weighted Acc | p50 Latency |
|---|---:|---:|---:|---:|---:|---:|---:|
| **Proprietary Decoder-Only (Writer)** | **1.72M** | 1.000 | 0.980 | 0.980 | 0.960 | **0.989** | 57.4 ms |
| **Proprietary Encoder-Decoder (Translator)** | **1.53M** | 0.990 | 1.000 | 1.000 | 0.990 | **0.992** | 59.4 ms |
| **Proprietary Encoder-Only (Matcher)** | **11.07M** | 0.970 | 0.650 | 0.660 | 0.550 | **0.833** | 3.3 ms |
| **ESD (String Distance + Tree)** | 0.01M | 0.930 | 0.770 | 0.740 | 0.230 | **0.760** | 0.1 ms |
| **Rulebased (Regex Engine)** | 0.00M | 0.920 | 0.000 | 0.000 | 0.000 | **0.580** | 0.0 ms |

- **Pytest Suite** (`ml/tests/test_models.py`, `ml/tests/test_pipeline.py`, `services/inference/tests/test_api.py`): **13/13 passed in 2.99s**.
- **Colab Notebook** (`notebooks/colab_train_and_eval.ipynb`): 15 valid cells covering T4/L4/A100 training, optional Llama-3-8B QLoRA, `artifacts.zip` export, and optional `cloudflared` tunnel.

### Step 5 — FastAPI Server, React Web Studio & 33-Slide PPTX Sync
- Built FastAPI inference server (`services/inference/main.py`) on `localhost:8000`.
- Built React 18 + TypeScript + Vite + Tailwind + Framer Motion + Recharts + KaTeX app (`apps/web/`) with 7 tabs (`Live Demo`, `Warm-Up Quiz`, `Chase Pipeline`, `Model Arena`, `Ablation & ROI`, `PhD Critique`, `Deck`), synced with `Better-with-Less_combined.pptx` (team credits, Matcher/Writer/Translator labels, Slide-3 Warm-Up Quiz).
- Built `FREE_CLOUD_AND_DEMO_GUIDE.md`.
- Verified `tsc --noEmit` (0 errors) and `vite build` (2.00s) and started both live servers (`localhost:8000` and `localhost:5173`).

---

## Part 2: Candid PhD Gap Assessment (What Claude Code MUST Overhaul & Elevate)

While the underlying PyTorch models, tests, and data contracts work reliably, an honest critical review reveals **4 major gaps** separating this current build from a truly jaw-dropping, publication-grade classroom showcase:

### Gap 1 — Visual Design, Readability & Cognitive Load (HIGHEST PRIORITY)
- **Diagnosis**: The current UI looks like a **dense, crowded developer dashboard** with too many simultaneous cards, small `10px–12px` fonts, competing colored badges, and 7 top-level nav tabs. When projected onto a lecture hall screen for students who *have not read the paper*, it creates immediate visual fatigue and hides the story.
- **What's Needed**:
  - A **complete visual and editorial design overhaul** inspired by **Distill.pub / Stripe Press / Linear / Apple Keynote**: generous whitespace, dramatic typographic hierarchy (`16px–18px` body, `36px–48px` display headlines, large `20px+` monospace POS strings legible from the back row), clean light-first editorial canvas (with crisp dark stage moments), and **one clear focal idea per viewport**.
  - Replace the 7-tab cluttered header with a **guided 4-chapter Story Rail** (e.g., `1. Live X-Ray` · `2. Beat the Models (Quiz)` · `3. Why Small Wins (Ablations & ROI)` · `4. Beyond the Paper (PhD Extensions)`), tucking secondary tools (Deck, Glossary, Settings, Depth Toggle) into a calm, minimal utility bar.
  - Make **Novice-Friendly Intuition** the default visual reading layer (using crystal-clear diagrams and plain-English callouts), with expandable **"PhD Math & Internals"** drawers so technical peers get full equations without intimidating the rest of the cohort.

### Gap 2 — Scientific Realism & "Beyond Paper Replication" Differentiation
- **Diagnosis**:
  1. **Synthetic Benchmark Too Easy (`96%` vs. Paper's `72%`)**: In Lecture Mode, our `1.72M` Decoder hits `96%` on `Rawcleansed` and `1.53M` Enc-Dec hits `99%`—which doesn't visually dramatize *why* JPMorgan needed a **Dual Confidence + Similarity Safety Gate** (at 72% accuracy, 28% of raw predictions are wrong!) or *why* Decoder-Only beat Encoder-Decoder on `Rawcleansed` (`72%` vs. `66%`).
  2. **Missing Real Attention Visualization**: Students hear "Transformers use self-attention," but we don't yet extract and visualize the **real attention weights** from `PropDecoderOnly` showing the model actively ignoring `GOOGLE *` / `XQQJWQ9V4F4` and attending to `BLMGRB` / `SWA`.
  3. **Missing Original PhD Contribution — The Omitted Baseline**: JPMorgan compared Bi-Encoder vs. Decoder-Only, but **never tested a 2-stage `ZIP-BM25 → Tiny Cross-Encoder Reranker`**. Implementing and benchmarking this missing baseline in PyTorch turns the demo from "we replicated JPMorgan" into "we performed an original PhD-level empirical critique of JPMorgan!"
  4. **Missing 2D Embedding Space Visualization**: Students don't yet *see* the geometry of why Encoder-Only collapses on noisy transactions (`Rawcleansed = 52%`). Adding a real 2D PCA/UMAP scatter of `PropEncoderOnly` embeddings (color-coded by merchant cluster, with raw txns vs. canonical names) makes contrastive learning immediately intuitive.
  5. **Hardcoded/Client-Fallback Pipeline Simulator**: `PipelineSimulator` should pull live gate curves directly from `artifacts/results/gate_curve.json` and real `/api/pipeline/simulate` traces rather than falling back to hardcoded regex heuristics.

### Gap 3 — Live vs. Offline Parity & Zero-Friction Audience Exploration
- **Diagnosis**:
  - In `ModelArena` / `LiveDemoShowcase`, toggling `Zip-Trie: ON` works in live FastAPI mode, but in offline/cloud static mode (`shared/precomputed_traces.json`), we only exported `use_trie_mask=False`. Exporting **both** unconstrained and Zip-Trie-constrained traces (including real masked-out candidate tokens!) makes the zero-hallucination demo work 100% identically in Free Cloud Static Mode!
  - Adding an interactive **"Break the Model!" Stress-Test Bar** (sliders/buttons to inject progressive noise levels: Level 1 Clean → Level 2 Aggregator → Level 3 Vowel Drop → Level 4 Random Hash → Level 5 22-char Truncation) lets the audience *watch* Regex break at Level 2, ESD break at Level 3, Matcher degrade at Level 4, and the 1.72M Writer hold firm until Level 5!

### Gap 4 — Free Cloud & Colab Polish
- **Diagnosis**:
  - `apps/web/dist/` is ~1.27 MB in a single JS chunk (Vite chunk warning). Code-splitting by chapter/route (`React.lazy`) and adding a ready-to-use `vercel.json` / `netlify.toml` will make 1-click free cloud deployment instantaneous and snappy even on student phones.
  - Verify `notebooks/colab_train_and_eval.ipynb` cleanly bundles `ml/` via inline or zip/git fetch so a TA or presenter can run it from scratch on Colab Free T4 without missing imports.
