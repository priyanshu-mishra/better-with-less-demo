# 03 — Replication Guide & Ready-to-Paste Claude Code Launch Prompt

---

## Part 1: How to Hand Off & Launch Claude Code Right Now

1. Open your terminal in the project folder:
   ```bash
   cd /Users/priyanshum/Desktop/FSFM/NLP/course_files_export/Presentation/better_with_less_studio
   ```
2. Launch **Claude Code** (`claude`) and paste the prompt below verbatim:

### Copy-Paste Prompt for Claude Code
```text
Read all four handoff files in `claude_handoff/` first:
1. `claude_handoff/CLAUDE.md`
2. `claude_handoff/01_COMPLETE_WORK_LOG_AND_GAP_ASSESSMENT.md`
3. `claude_handoff/02_COMPREHENSIVE_PRD_AND_DESIGN_OVERHAUL.md`
4. `claude_handoff/03_REPLICATION_AND_CLAUDE_CODE_PROMPT.md`

After reading them thoroughly and inspecting the current codebase (`ml/`, `services/inference/`, `apps/web/`, `shared/`), take over and execute the v2.0 PhD Overhaul:

1. **Complete Visual & Readability Overhaul (`apps/web/`)**: Redesign the UI from a dense developer dashboard into a spacious, projector-first, Distill.pub / Apple Keynote-caliber interactive classroom showcase. Use a calm 4-chapter narrative flow (`Live X-Ray`, `Stress Test & Quiz`, `Why Small Wins`, `PhD Extensions`), large back-row-legible typography, generous whitespace, and Plain-English defaults for students who have never read the paper—with a seamless `PhD Math & Systems` toggle. Keep exact PPTX alignment (Saurabh Patil · Priyanshu Mishra · Devesh Thavalam · Anshit Kumar · Neural Networks Nov 2026; Matcher / Writer / Translator labels; Slide-3 Warm-Up Quiz).
2. **Standout PhD Features Beyond Paper Replication (`ml/` + `services/inference/` + `apps/web/`)**:
   - Extract real self-attention weights from `PropDecoderOnly` (1.72M) and build an interactive Distill-style Attention X-Ray showing the Writer ignoring `GOOGLE *` / receipt hashes and focusing on true merchant signals.
   - Implement the missing baseline omitted by JPMorgan: a 2-stage `ZIP-BM25 -> Tiny Cross-Encoder Reranker (~1.5M)` in PyTorch, train & benchmark it on our M4 Pro (MPS), and add it to the PhD comparison.
   - Calibrate `--difficulty realistic` so local `Rawcleansed` accuracy reflects a realistic ~70-80% banking regime where the Dual Safety Gate (`tau_conf`, `tau_sim`) trade-off is genuinely dramatic.
   - Add a real 2D PCA Embedding Space Visualizer for `PropEncoderOnly` (11.07M) showing Bi-Encoder cluster overlap on noisy strings.
   - Add an interactive Progressive Noise Stress-Tester (Level 0->5) and export both unconstrained and Zip-Trie-constrained traces into `shared/precomputed_traces.json` so Free Cloud Static Mode has 100% feature parity.
3. **Verify Everything End-to-End**: Run `make test`, retrain & re-export traces on M4 Pro MPS, run `cd apps/web && npm run typecheck && npm run build` (with clean code-splitting + `vercel.json`/`netlify.toml`), and verify the live app at `http://localhost:5173`.
```

---

## Part 2: Exact Replication & Execution Commands

### A. Local Machine (Apple M4 Pro, 48 GB Unified Memory)
```bash
# Always make sure uv and nvm Node are on PATH
export PATH="/opt/homebrew/bin:$HOME/.local/bin:$PATH"
source "$HOME/.nvm/nvm.sh"

cd /Users/priyanshum/Desktop/FSFM/NLP/course_files_export/Presentation/better_with_less_studio

# 1. Setup (already done in .venv and apps/web/node_modules)
make setup
make setup-web

# 2. Train all PyTorch models + baselines & export real traces
make train-lecture
make export-traces

# 3. Run full test suite (ml + FastAPI)
make test

# 4. Run live servers (two terminals)
make serve-api   # http://localhost:8000 (Live PyTorch MPS/CPU)
make serve-web   # http://localhost:5173 (Interactive Web Studio)

# 5. Production static bundle
make build-web   # outputs apps/web/dist/
```

### B. Free Cloud Static Deployment (Shareable Link for Entire Cohort — 0 Cost)
Because `apps/web/dist/` embeds `shared/paper_data.json` and `shared/precomputed_traces.json` (real PyTorch traces), it runs 100% free with zero backend servers:
- **Netlify Drop**: Drag `apps/web/dist/` onto https://app.netlify.com/drop
- **Vercel CLI**: `source "$HOME/.nvm/nvm.sh" && cd apps/web && npx vercel --prod`

### C. Free Hybrid Cloud + Google Colab T4 GPU (Live Arbitrary Text Inference)
1. Upload `notebooks/colab_train_and_eval.ipynb` to Google Colab → select **Runtime → T4 GPU (Free)**.
2. Run Cells 1–6 (~5–8 min) to train all proprietary PyTorch models on T4 GPU.
3. Either:
   - **Offline-Safe Handoff**: Run Cell 7 (`artifacts.zip`) → unzip into local `artifacts/`, OR
   - **Live Cloud GPU Tunnel**: Run Cell 8 (`cloudflared` quick tunnel, free, no account) → paste the `https://*.trycloudflare.com` URL into the Web Studio's top-right **Engine Status Pill**.
