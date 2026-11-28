# 60-MINUTE PRESENTATION | CONTENT PRD AND DESIGN SYSTEM

**Working title:** *Better with Less: Why a Tiny Transformer Can Win in Financial Transaction Understanding*  
**Subtitle:** *Architecture, retrieval, evaluation, deployment economics and model risk*  
**Audience:** MSc-level NLP/AI class; assume no specialist background in payment processing or neural retrieval.  
**Goal:** Explain the paper accurately, reconstruct its central pipeline in a local demo, critically examine the evidence, and propose defensible extensions.

## Narrative spine

**Act I (0–12 min):** The business problem is harder than it looks. **Act II (12–29):** Three different model architectures and what each actually computes. **Act III (29–42):** The experimental evidence and the surprising performance/operational tradeoffs. **Act IV (42–51):** Live local demonstration. **Act V (51–60):** Deployment, critique, risk, Q&A.

## Slide-by-slide PRD (28 slides; time totals 60 minutes)

| # | Min | Title | Visual | Presenter | Required takeaway |
|---|---:|---|---|---|---|
| 1 | 1 | A cryptic charge | Raw POS text with audience poll | A | The problem is entity resolution |
| 2 | 2 | What the bank must return | Raw -> canonical merchant ID -> app UI | A | Name generation is not final ID matching |
| 3 | 2 | Why descriptors are noisy | Colored prefix, abbreviation, suffix | A | Noise is structured and unstructured |
| 4 | 2 | Industrial constraints | 50M/day, 7.8M, 100ms, confidentiality | A | Accuracy alone is insufficient |
| 5 | 2 | The legacy coverage gap | 63/17/20 stacked bar | A | The model targets the unresolved 20% |
| 6 | 3 | What is an embedding? | 2D analogy and actual vector notation | A | Similarity makes retrieval possible |
| 7 | 2 | Tokenization from scratch | BPE step-by-step example | A | Token choice is part of architecture |
| 8 | 2 | Self-attention explained | Q/K/V arrows and masked matrix | B | Attention learns contextual weighting |
| 9 | 2 | Three Transformer families | Side-by-side encoder/decoder/enc-dec | B | Different mechanisms imply different costs |
| 10 | 2 | Encoder-only pipeline | Dual embedding, cosine, vector index | B | Fast retrieval; model-dependent index |
| 11 | 2 | Contrastive loss | Positive and hard-negative geometry | B | Similar names are a training challenge |
| 12 | 2 | Decoder-only pipeline | Autoregressive tokens -> Lucene | B | Name generation followed by verification |
| 13 | 2 | Cross entropy and teacher forcing | Next-token probability illustration | B | What the decoder actually optimizes |
| 14 | 2 | Encoder-decoder pipeline | Encode/cross-attend/decode | B | Encoding and decoding are distinct |
| 15 | 2 | The 3 x 3 comparison | Family x training-regime matrix | B | Nine end-to-end systems compared |
| 16 | 2 | Dataset construction | Four cohorts and seen/unseen split | B | Evaluation population matters |
| 17 | 2 | Weighted accuracy | 0.63/0.085/0.085/0.20 formula | B | Traffic weighting changes conclusions |
| 18 | 2 | Headline result | Accuracy and parameter-size chart | B | 72.07 vs 72.89, not universal victory |
| 19 | 2 | Latency and cost | Pareto scatter, 100ms boundary | C | Deployment feasibility can dominate |
| 20 | 2 | Tokenizer/width ablations | Fig. 3 and Fig. 4 redraw | C | Bigger vocabulary/width not always better |
| 21 | 2 | The re-indexing tax | 80h vs 6.5min diagram | C | Updating a model has system costs |
| 22 | 2 | Why the chosen model? | Rawcleansed .72 vs .66 vs .52 | C | Optimize the unresolved segment |
| 23 | 2 | Demo: explain the input | Live synthetic descriptor | C | Show every stage, no magic |
| 24 | 3 | Demo: competing methods | Rules vs character retrieval | C | Real measured outputs may differ |
| 25 | 3 | Demo: thresholds and failure | Gate sliders and abstention | C | Safety is a policy decision |
| 26 | 2 | Production pipeline and impact | Figure 5 reconstruction; 80 -> 94 | A | Legacy+ML cascade, $13.2M estimate |
| 27 | 3 | Scientific critique | Evidence/limitation table | A | End-to-end result is not causal isolation |
| 28 | 3 | Extensions, risk and Q&A | Risk-cost matrix and closing question | A/all | Right-sized models + reliable systems |

**Timing correction:** This schedule has 60 minutes total (1+2+2+2+2+3+2+2+2+2+2+2+2+2+2+2+2+2+2+2+2+2+2+3+3+2+3+3 = 60). Reserve audience questions inside slide 28, or cut two minutes from earlier slides if formal Q&A must be longer.

## Design system

**Mood:** modern financial research lab; academic rather than marketing. **Canvas:** 16:9, 1920x1080 logical layout. **Palette:** midnight navy `#10243A`, off-white `#F7F9FC`, teal `#178C86` (proprietary model), blue `#4676B7` (pretrained model), amber `#D49B35` (warnings), muted gray `#687889`. Never encode correctness solely by color. **Type:** Aptos/Inter/Arial for text, IBM Plex Mono/Consolas for descriptors and formulas. **Hierarchy:** slide title 32–40 pt, key claim 24–30 pt, body 19–24 pt, source footnote 11–13 pt. Use at most one central takeaway per slide.

**Chart rules:** zero-baseline for bar comparisons; label units; display denominators; distinguish published numbers from classroom measurements; annotate 100ms line; avoid dual-axis plots unless necessary. For model size versus latency, logarithmic scale is appropriate if clearly marked. Figure redraws should say 'adapted from Fig. X' and retain original numerical meaning.

**Animation:** only stepwise reveal for attention, decoder generation, retrieval, and guardrails. No decorative transitions. **Accessibility:** high contrast, no dense text walls, 16pt minimum for complex chart labels, keyboard-operable demo, offline mode.

## Claim/source governance

Every paper-reported claim has a slide-footer `Ding et al. (2025), p. X, Fig./Table Y`. Every demo measurement uses `Our synthetic classroom experiment, seed=..., n=...`. Every idea not tested in the paper uses `Proposed extension` or `Interpretation`. Explicitly mention the Table 2 vs Table 3 custom encoder latency discrepancy (7.62 vs 11.62 ms), and that the reported $13.2M is an estimate.

## Presenter handoff and QA

A speaks 0–14 and 54–60; B 14–34; C 34–54, with timing adjusted in rehearsal. The fourth person can do QA and a 2–3 minute risk discussion if available. Use one master slide editor and one scientific fact checker. Each handoff should recap one result and introduce the next question. All demo data must be synthetic and all model outputs labeled.

**Presentation acceptance criteria:** ~60 minutes within +/- 2 minutes, no unexplained jargon, all major equations and Figures 2–5 covered, an interactive demo with a failure case, 3 methodological critiques, at least 2 plausible extensions, source footnotes, and offline fallback.
