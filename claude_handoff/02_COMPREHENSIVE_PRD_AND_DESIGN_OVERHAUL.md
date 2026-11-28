# 02 — Comprehensive PRD & Visual Design Overhaul Specification

**Project**: Better with Less Studio (v2.0 — Classroom-Ready PhD Edition)  
**Target Audience**: Mixed graduate cohort (*Neural Networks, Nov 2026*) — 70% have **not** read the paper; 30% are advanced ML/NLP students & the professor.  
**Context**: Presented immediately *after* `Better-with-Less_combined.pptx` (33 slides) by Saurabh Patil, Priyanshu Mishra, Devesh Thavalam, and Anshit Kumar.

---

## 1. Non-Negotiable Ground Truth (Ding et al., JPMorgan Chase & Co., 2025)

All numbers are locked in `shared/paper_data.json` (verified against `arXiv:2509.25803v1`):
- **Scale & SLA**: `50M+` txns/day · `7.8M` merchants · **`< 100 ms`** hard latency limit · confidential data (no external APIs like GPT-4).
- **Dataset Splits & Weighted Accuracy (Sec. 4.1 & 4.3)**:
  $$\text{Weighted Accuracy} = 0.63 \cdot \text{Rulebased} + 0.085 \cdot \text{ESD\_RD} + 0.085 \cdot \text{ESD\_ZS} + 0.20 \cdot \text{Rawcleansed}$$
- **Core Loss Functions (Sec. 3.1.2 & 3.2.2)**:
  - **Encoder-Only (Matcher)** — Eq. 1 Contrastive Loss with Jaccard hard negatives ($0.75 < J(m^+, m^-) < 1.0$, $\text{margin} = 0.5$):
    $$L = (1 - \text{pos\_sim}) + \max(0, \text{neg\_sim} - 0.5)$$
  - **Decoder-Only (Writer) & Encoder-Decoder (Translator)** — Eq. 2 Cross-Entropy:
    $$L = -\frac{1}{N} \sum_{i=1}^{N} \sum_{c=1}^{C} y_{i,c} \log(\hat{y}_{i,c})$$
- **Key Benchmark Results (Table 2 & Table 3)**:
  - `Llama-3 8B (FT)`: `72.89%` WA (+9% over OOTB), `735 ms` (**FAILS 100ms SLA**), `\$812` train / `\$191` infer per 1M txns.
  - `Flan-T5 220M (FT)`: `68.31%` WA (+13% over OOTB), `284.7 ms` (**FAILS SLA**), `\$528` train / `\$22.56` infer per 1M.
  - `SBERT 22.7M`: `54.63%` OOTB (**drops `-4%` after fine-tuning!**), `5.77 ms`, `\$1.51` infer per 1M.
  - **`Proprietary Decoder-Only (Writer, 1.72M, BPE V=500, D=128, L=8)`**: **`72.07%`** WA, **`72%`** on `Rawcleansed`, **`95.02 ms`** (**PASSES SLA**), `\$0.24` train / `\$19.43` infer per 1M, **`6.5 min`** Lucene string index (no re-index on model update).
  - `Proprietary Encoder-Decoder (Translator, 1.52M, BPE V=500, D=128, L=4+4)`: `70.14%` WA, `66%` on `Rawcleansed`, `26.50 ms`, `\$5.42` infer per 1M, `6.5 min` index.
  - `Proprietary Encoder-Only (Matcher, 11.03M/11.3M, WordPiece V=1000, D=512, L=8)`: `60.06%` WA, `52%` on `Rawcleansed`, `7.62 ms` (T2) / `11.62 ms` (T3), **`80 hrs`** vector re-index on every model update.
- **Production Impact (Table 4 & Fig. 5)**: Deploying the 1.72M Writer only on the `20%` Rawcleansed tail (with Dual Confidence + Similarity Gate) increases total coverage from **`80% → 94%` (`+14%`)**, saving an estimated **`\$13.2M/year`**.

---

## 2. Complete Visual & Readability Design Overhaul Requirements

### Design Philosophy: "Distill.pub Meets Apple Keynote"
The demo will be projected onto a university lecture screen (`1440×900` / `1920×1080`) for 40–100 students. Every screen MUST obey these rules:

1. **Projector-First Typography & Whitespace**:
   - Minimum readable body text: `15px–16px` (`text-[15px]` / `text-base`). Never hide important explanations in `10px–11px` micro-text!
   - POS Transaction strings (`GOOGLE * BLMGRB 71X`) must be displayed at **`20px–28px` bold monospace** with generous padding so students in the back row can read every character effortlessly.
   - Generous card padding (`p-6` to `p-8`), max 2 columns per section (avoid cramped 3- or 4-column grids of tiny widgets), and clean visual rhythm (`space-y-10` between narrative sections).
2. **Calm, High-Contrast Editorial Palette**:
   - **Default Light Mode (Classroom Projector Standard)**: Warm alabaster canvas (`#FAFBFD`), pure white elevated cards (`#FFFFFF`) with crisp `#E2E8F0` borders, deep midnight ink (`#0F172A`), and **exactly 3 semantic accent colors**:
     - **Emerald Teal (`#0D9488`)** = *The Writer (1.72M Winner)* & Correct / Safe Pass
     - **Royal Cobalt (`#2563EB`)** = *The Translator / LLMs* & Technical Insights
     - **Warm Amber (`#D97706`)** = *The Matcher / Warnings / Noise Traps*
     - **Crimson (`#DC2626`)** = *SLA Breach (>100ms) / Regex Failure / Abstention*
   - **Optional Dark Theater Mode**: Refined deep slate (`#0B1220`) for darkened auditoriums.
3. **Streamlined Navigation (4 Guided Chapters + Calm Utility Bar)**:
   - Replace the crowded 7-tab top bar with **4 clear narrative chapters** matching the post-PPTX live demo arc:
     1. **`Live X-Ray`** — Guided interactive walkthrough of how a messy POS string becomes a clean merchant card (Noise Anatomy → Real Attention Heatmap → Token-by-Token Writer → 5-Model Race Track vs. 100ms SLA + Llama-3 Ghost Bar).
     2. **`Stress Test & Quiz`** — Interactive Slide-3 Warm-Up Quiz ("Beat the Models!") + **"Progressive Noise Stress-Tester"** (drag noise from Level 1→5 and watch Regex, ESD, Matcher, and Writer break one by one).
     3. **`Why Small Wins`** — Clean, spacious interactive recreations of Figures 2–4 & Tables 2–4 (Tokenizer × Vocab Heatmap, Scaling Collapse Curve, Dual-Gate Coverage/Precision Trade-off, and the \$13.2M ROI + 80h Re-Indexing Calculator).
     4. **`PhD Extensions`** — Original contributions *beyond* replicating the paper (Attention X-Ray deep dive, 2D Embedding Collapse Map, Missing `BM25 + Cross-Encoder` Baseline comparison, Live Zip-Scoped Prefix-Trie Logit Inspector, and Skeptic Q&A).
   - Keep `Glossary`, `Novice ↔ PhD Depth`, `Theme`, `Fullscreen`, and `Engine Status (Live/Offline/Colab)` in a clean, unobtrusive utility cluster.
4. **Novice-First Onboarding ("Zero-Context Comprehension")**:
   - Default depth to **`Plain English`** (Novice-friendly) with a prominent **`PhD Mode (Math & Internals)`** toggle.
   - Every section begins with a **1-sentence Plain-English Takeaway** (e.g., *"Why did a 1.7M model beat an 8,000M LLM? Because bank receipts aren't English essays—extra parameters just memorize random receipt codes."*) before showing charts or equations.

---

## 3. Standout PhD-Level "Beyond Replication" Requirements

To make this project stand out dramatically above a standard paper replication, Claude Code should implement these **5 high-impact differentiators**:

### Differentiator 1 — Real Self-Attention X-Ray (`ml/models/prop_decoder.py` + UI)
- Modify `PropDecoderOnly` to return real multi-head attention weights (`attn_weights`: shape `[L, nhead, T, T]`) during inference (or expose final-layer head-averaged cross-position attention from generated merchant tokens back to raw POS input tokens).
- Render a **gorgeous interactive Attention Arc / Heatmap** (Distill.pub style) where hovering over a generated token (e.g., `Bloomberg`) illuminates bright arcs back to `BLMGRB` while showing near-zero weight on the trap prefix `GOOGLE *` and hash `71X`!
- Export real attention matrices into `shared/precomputed_traces.json` so it works identically in Free Cloud Static Mode.

### Differentiator 2 — Calibrated Realistic Difficulty & Genuine Dual-Gate Trade-Off (`ml/data/`)
- Add a `--difficulty realistic` profile (or calibrate `lecture` mode) with harder unseen `Rawcleansed` perturbations (heavier truncation, rare local SMBs, ambiguous same-ZIP confusers) so the local PyTorch `Rawcleansed` accuracy lands around **~70–80%** (matching the paper's `72%` regime instead of an unrealistically easy `96%`).
- Wire `artifacts/results/gate_curve.json` directly into the **Dual Safety Gate (`τ_conf`, `τ_sim`)** UI so dragging the sliders sweeps real measured Precision, Coverage, and False Enrichment Rate from the trained PyTorch model!

### Differentiator 3 — Original Empirical Critique: The Missing `BM25 + Cross-Encoder` Baseline (`ml/models/`)
- **Why this wows a Neural Networks professor**: Ding et al. (2025) concluded Encoder-Only fails (`60.06%`, `80h` re-indexing) because they only tested a *Bi-Encoder*. They never tested a **2-stage `ZIP-BM25 (Top-5) → Tiny Cross-Encoder Reranker (~1.5M)`**, which requires **zero vector re-indexing** (6.5 mins BM25) and full cross-attention between raw POS text and candidate merchant names!
- Implement a lightweight PyTorch `TinyCrossEncoder` (~1.5M params) that reranks the top-5 ZIP-BM25 candidates, benchmark its accuracy and p50 latency alongside the 3 paper models, and showcase the empirical verdict in Chapter 4 (`PhD Extensions`)!

### Differentiator 4 — Interactive 2D Embedding Geometry Visualizer (`ml/export_traces.py` + UI)
- Compute real 2D PCA projections of `PropEncoderOnly` (11.07M) embeddings for 150–250 test transactions + canonical merchant anchors (including hard-negative Jaccard pairs like `Southwest Air` vs. `Southwest Vacations` vs. `Southwest Credit Services`).
- Render an interactive scatter plot where hovering a noisy transaction draws a line to its nearest canonical merchant vector, visually demonstrating **why Bi-Encoders suffer embedding collapse on noisy `Rawcleansed` strings**.

### Differentiator 5 — Live Progressive Noise Stress-Tester & Real Zip-Trie Logit Diff
- **Noise Stress-Tester**: Let the presenter click a merchant (e.g., `Southwest Air`) and slide a **Noise Level dial (0 → 5)** watching the raw string morph live (`SOUTHWEST AIR` → `SQ * SOUTHWEST AIR` → `SWA * EARLYBRD` → `SWA * EARLYBRD XQQJWQ9V4F4`) while all models update live—showing the exact breaking point of Regex, ESD, Matcher, and Writer!
- **Real Zip-Trie Logit Inspector**: Export both unconstrained and Zip-Trie-constrained real PyTorch traces for presets so students can toggle `Zip-Trie` ON/OFF even in offline/cloud mode and inspect the exact candidate tokens masked to $-\infty$.

---

## 4. Verification & Delivery Acceptance Criteria

1. **Automated Tests**: `make test` passes 100% (including new tests for attention weight extraction, `TinyCrossEncoder`, and calibrated splits).
2. **Production Build & Code Splitting**: `cd apps/web && npm run typecheck && npm run build` passes with 0 errors and clean chunking (no bloated single bundle).
3. **Visual & Projector QA**: Open `http://localhost:5173` in a real browser at `1440×900`, inspect every chapter in Light & Dark modes and Plain-English & PhD modes, verify zero clipped text, zero overlapping labels, smooth animations, and 100% offline fallback when FastAPI is stopped.
4. **Zero-Cost Cloud Deploy Ready**: Include `apps/web/vercel.json` and `apps/web/netlify.toml` + verified `notebooks/colab_train_and_eval.ipynb` so the group can deploy for free in <60 seconds.
