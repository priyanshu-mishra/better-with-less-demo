# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
- **Primary:** one of the four presenters (Saurabh Patil, Priyanshu Mishra, Devesh Thavalam, Anshit Kumar) driving the demo on a classroom projector, immediately after the group's 33-slide deck `Better-with-Less_combined.pptx`, in the *Neural Networks (November 2026)* course.
- **Audience:** classmates who mostly have never read the paper. They watch from up to ~10 m away; every idea must land in seconds, in plain English.
- **Secondary:** the same classmates (and the lecturer) opening the public GitHub Pages link afterwards to explore on their own laptops.

## Product Purpose
A working, honest replication of *Better with Less: Small Proprietary Models Surpass Large Language Models in Financial Transaction Understanding* (Ding et al., JPMorgan Chase & Co., arXiv:2509.25803v1, 2025). It shows, with real trained PyTorch models, that three tiny specialised Transformers can clean messy card-transaction descriptors (e.g. `GOOGLE * BLMGRB 71X` → Bloomberg Terminal) about as well as a general LLM, far faster and cheaper. Success = the class leaves understanding the problem, the three architectures, and why small wins, having seen it happen live.

## Positioning
Not a slideshow of the paper's numbers: the models are actually trained (Apple M4 Pro MPS, or Colab T4 via the notebook), measured on our own data, and compared head-to-head against a real small general LLM. Paper numbers and our numbers are always kept visibly separate.

## Operating Context
- Story order agreed: a ~1-minute visual recap of the paper (problem → three architectures → headline result), then our working replication, the small-LLM showdown, our extensions, and the implementation notebook.
- Presenter-led on a projector (1440×900 / 1920×1080, sometimes dark rooms); must also work for self-serve browsing later.
- Runs 100% static from `shared/precomputed_traces.json` on GitHub Pages; optionally connects to the live FastAPI server (`localhost:8000` or a Colab tunnel) for typed-in receipts.

## Capabilities and Constraints
- Models: **The Writer** = Decoder-Only (paper: Llama-3 8B vs proprietary 1.72M — production winner); **The Translator** = Encoder-Decoder (Flan-T5 220M vs 1.52–1.53M); **The Matcher** = Encoder-Only (SBERT 22.7M vs 11.03–11.07M). These names must stay consistent with the deck.
- Baselines: Rulebased, ESD, ZIP-BM25 → Tiny Cross-Encoder `[EXTENSION]`, and a small general LLM (Qwen2.5-0.5B-Instruct; zero-shot, few-shot, LoRA) as the LLM comparison.
- Slide-3 Warm-Up Quiz must be preserved verbatim: Q1 `WMT * NBR3341 AR` (72716) → Walmart; Q2 `GOOGLE * BLMGRB 71X` (10022) → Bloomberg Terminal; Q3 `AUTO DBT NFLX * 8Q7N` (95032) → Netflix; Q4 `SWVC EXP 991 TX` (75235) → Southwest Vacations.
- Data: synthetic 5,000-merchant registry + POS-noise engine (`--difficulty realistic`), clearly labelled as synthetic. Real descriptors are confidential.
- Plain English by default with a "PhD Math & Systems" depth toggle.

## Brand Commitments
- Credits line: "Saurabh Patil · Priyanshu Mishra · Devesh Thavalam · Anshit Kumar · Neural Networks Nov 2026".
- Paper authors exactly: Wanying Ding, Savinay Narendra, Xiran Shi, Adwait Ratnaparkhi, Chengrui Yang, Nikoo Sabzevar, Ziyan Yin.
- The demo follows the deck, so it should feel like the same talk continuing (deck palette: navy 002D49, orange FE7C3E, olive C0C952, lavender AC84EA, rose EE4E68, sage D8E4D6, electric blue 002EFF, cyan A0FFFF; Arial).

## Evidence on Hand
- `shared/paper_data.json` (verified paper numbers; single source of truth), `paper_extracted.txt`, the deck, `notebooks/colab_train_and_eval.ipynb`.
- Measured results: `artifacts/results/eval_metrics.json`, `claude_handoff/05_V2_RESULTS.md`; traces in `shared/precomputed_traces.json`.
- Known within-paper discrepancy to keep visible: Encoder-Only 11.3M / 7.62 ms (Table 2) vs 11.03M / 11.62 ms (Table 3).
- No testimonials, users, or production claims of our own exist; never fabricate them. The $13.2M/yr figure is the authors' estimate.

## Product Principles
1. Every number carries its provenance: `[PAPER]`, `[LIVE DEMO]`, or `[EXTENSION]`.
2. Show, don't assert: claims about model behaviour are computed from real traces.
3. Honest about deviations (e.g. our Translator beating our Writer on Rawcleansed).
4. One idea per screen; readable from the back of the room.
5. Never break offline: the static build is the product, the API is a bonus.

## Accessibility & Inclusion
Projector legibility (nothing under 14px, high contrast in light and dark), keyboard-drivable presenter flow (arrow keys / space), reduced-motion respected, colour never the only signal for correct/incorrect.
