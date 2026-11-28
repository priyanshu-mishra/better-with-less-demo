# LOCAL DEMO | PRODUCT REQUIREMENTS, EXPERIMENT PLAN AND BUILD ROADMAP

**Project name:** MerchantLens Lab | Financial Transaction Entity Resolution  
**Primary aim:** Recreate the *mechanisms* and decision tradeoffs in Ding et al. (2025) without pretending to reproduce private JPMorgan Chase results.  
**Laptop target:** Python 3.10+, CPU-only, 8 GB RAM, no paid APIs, no external dataset required. Offline after dependency installation. A self-contained browser simulator is supplied separately for zero-install lecture backup.

## 1. User story and acceptance criteria

**Student operator:** I enter a messy POS descriptor and ZIP, inspect a ranked merchant shortlist, adjust acceptance thresholds, and see whether the system enriches or abstains. I can run batch evaluations and explain *why* different approaches fail.

**Audience:** I can enter an example, choose a model and a threshold, and see a clear trace from normalization to candidate retrieval to acceptance. I can compare precision versus coverage rather than being shown fabricated success.

**Definition of done:** (1) deterministic synthetic generator with seed, (2) rule baseline, (3) char n-gram TF-IDF retrieval baseline, (4) ZIP-scoped candidate retrieval, (5) dual score gate, (6) per-split metrics and latency, (7) 10 scripted test cases, (8) interactive offline browser backup, (9) honest provenance labels, (10) a rehearsal video or screenshots stored locally.

**Stretch goals:** train a tiny PyTorch encoder/classifier; train a character-to-merchant seq2seq model; run an ablation on ZIP filtering; add model confidence calibration. These are optional and must not block the live demo.

## 2. Non-goals and boundaries

Do not claim to replicate the authors' 1.72M parameter decoder, 72.07% weighted accuracy, 7.8M merchant database, or 95.02 ms production latency. No private transaction data, no real customer identifiers, no fabricated accuracy. The supplied browser experience is a **deterministic simulator**, not a trained neural model. The local Python benchmark uses synthetic data and is a separate empirical classroom experiment.

## 3. Recommended architecture

`synthetic merchant catalog -> noisy transaction generator -> train/test split -> {regex baseline, char n-gram retrieval, optional learned model} -> ZIP-filtered candidates -> ranked list -> confidence & lexical similarity thresholds -> accept/fallback -> metrics dashboard`

**Data contract:** merchant_id, canonical_name, zip, category, alias_list; transaction_id, raw_descriptor, zip, true_merchant_id, noise_type, split, source='synthetic'. Maintain an explicit `unseen_merchant` boolean. Never train on aliases or descriptors from held-out merchant identities.

**Synthetic generation:** create 120 fictional merchants in 8 ZIPs; generate 12 transaction variants per merchant by adding processor prefixes (`SQ*`, `TST*`), vowel-dropping, word truncation, optional separators, random suffixes, and occasional distractor strings. Keep a fixed seed. Do not generate personal financial records. Use merchant names that are fictitious or explicitly labeled examples.

**Baseline A, rules:** handcrafted alias dictionary + regex cleanup + exact lookup. It should perform well on familiar aliases and fail gracefully on unseen names.

**Baseline B, lexical ML:** TF-IDF of character n-grams (2–5), cosine similarity against merchant names and aliases; optional ZIP filter. This is a small, legitimate statistical retrieval model, but *not* a Transformer. Calibrate acceptance scores using a validation split.

**Baseline C, optional Transformer:** a small PyTorch character-level encoder or seq2seq model, trained on synthetic pairs. If attempted, use teacher forcing, cross entropy, explicit train/validation/test splits, early stopping and a saved checkpoint. It may lose to TF-IDF; that is scientifically useful. Do not hard-code predicted outputs.

## 4. Screens and interactions

1. **Problem Lab:** raw vs canonical display, noise breakdown.
2. **Pipeline Lab:** stepwise preprocessing, candidate shortlist, ZIP filter, score explanation, accepted/fallback status.
3. **Risk Gate Lab:** confidence and similarity sliders, false-match/abstain tradeoff. Simulator scores are labeled illustrative.
4. **Paper Results Lab:** source-reported model comparisons with units, figure/table provenance and known discrepancies.
5. **Experiment Lab:** real measured CSV outputs imported from local Python run; accuracy by seen/unseen merchant, noise type, confusion examples, latency, coverage and selective precision.
6. **Presentation Mode:** large type, keyboard navigation, fixed examples, offline fallback.

## 5. Experimental design

**Splits:** (a) seen merchant, new descriptor style; (b) unseen merchant identity, still in candidate directory; (c) unseen noise template; (d) ambiguous names; (e) incorrect ZIP. Merchant identity split must be done *before* creating train/test examples. For seen-merchants, hold out transaction variants separately.

**Metrics:** top-1 merchant accuracy, Recall@3, selective precision, accepted coverage, false enrichment rate, fallback rate, mean/p95 latency, confusion examples, throughput on one machine. Report raw counts and 95% bootstrap CIs where practical. Evaluate same inputs for each model. Never compare synthetic laptop latency directly to the paper's AWS timings.

**Ablations:** no ZIP filtering; no noise cleanup; no suffix removal; rules only; character retrieval only; threshold 0.4/0.6/0.8/0.9. For each ablation, explain the mechanism, predicted effect and observed effect.

**Risk controls:** raw fallback when uncertain; avoid leaking identifiers into logs; use only synthetic data; show 'unresolved' rather than guessing. Document that a similarity score is not a calibrated correctness probability.

## 6. Four-week roadmap (compressible to two weeks)

| Period | Workstream | Deliverable | Exit criterion |
|---|---|---|---|
| Days 1–3 | Paper reading and source audit | Shared notes, verified metrics | Everyone can explain Eq. 1, Eq. 2 and weighted accuracy |
| Days 3–5 | Synthetic data and baseline | Reproducible generator + regex matcher | Fixed seed and leak-free split |
| Days 5–8 | Retrieval + gate | TF-IDF baseline, ZIP filter, fallback | End-to-end CLI and tests pass |
| Days 8–11 | Evaluation | Seen/unseen scores, latency, ablations | Every chart generated from logged results |
| Days 11–14 | Interactive app | Browser simulator + optional Streamlit UI | Works without network; demo cases pass |
| Days 14–17 | Slide development | 26–30 slides and diagrams | All claims trace to page/table |
| Days 17–20 | Speaking scripts | 3 presenters + short fourth role | Each speaker meets time allocation |
| Days 20–24 | Rehearsal | Two timed rehearsals and backup recording | Demo completes under 9 minutes |
| Days 24–28 | Final polish | QA checklist, Q&A bank | Ready to run offline |

**Minimum viable route (8–12 hours total engineering):** use the supplied HTML simulator for the live interaction; implement and run the Python baseline benchmark; export the actual CSV and screenshots; skip neural training. **Stretch route (additional 8–20 hours):** tiny Transformer on synthetic data with careful evaluation. The minimum route is more defensible than a fragile pseudo-reproduction.

## 7. Task division: 3 core + 1 limited-availability collaborator

**Presenter A / research lead (30–35% effort):** sections 1–4 of masterclass, source verification, dataset and evaluation, slides 1–10, 18–20 minutes speaking. Owns the accuracy of all factual claims.

**Presenter B / architecture and experiment lead (35–40%):** Transformer explanation, equations, model comparison, optional training, slides 11–19, 18–20 minutes speaking. Owns implementation validity and reproducibility.

**Presenter C / production and demo lead (25–30%):** ZIP retrieval, guardrails, business metrics, dashboard, critique, slides 20–28, 18–20 minutes speaking. Owns live demo and backup.

**Presenter D / part-time collaborator (5–10%):** bounded, asynchronous tasks: 10-slide visual QA; proofread citations; independently run 10 demo test cases; produce a 2-page Q&A sheet. Optional 3–4 minute segment on risk implications, taken from Presenter C's allocation, with no critical-path technical dependency.

**Ownership rule:** one primary owner and one reviewer per artifact. One person integrates slides. The fourth person's contribution should not block the project.

## 8. Local technical stack

**Required for optional Python benchmark:** Python, numpy, pandas, scikit-learn. **Optional:** Streamlit for UI, matplotlib for plots, PyTorch/tokenizers for neural extension. Browser simulator is a standalone HTML file and requires none of these.

**Suggested repository:** `data/generate.py`, `models/rules.py`, `models/char_tfidf.py`, `evaluation/run.py`, `app.py`, `tests/test_pipeline.py`, `outputs/metrics.csv`, `README.md`. Version-lock dependencies and keep seed constant. Do not commit real bank records.

**Run order:** `python -m venv .venv`; activate; `pip install numpy pandas scikit-learn`; run `python demo_baseline.py`; open `interactive_studio.html` directly. The provided baseline script outputs measured results from synthetic data, not the paper's results.

## 9. In-class live-demo runbook (8 minutes)

**0:00–1:00:** show raw transaction; ask audience which merchant it represents. **1:00–2:30:** toggle preprocessing and ZIP filtering; inspect candidates. **2:30–4:00:** run rules and character retrieval on the same example. **4:00–5:30:** drag thresholds; illustrate precision/coverage tradeoff. **5:30–6:30:** show one false match and one abstention. **6:30–8:00:** show actual batch metrics and discuss why they do *not* reproduce JPMorgan's results.

**Failure recovery:** keep HTML open, precomputed CSV results, and screenshots locally. If the Python environment fails, use the offline simulator and clearly say it is illustrative. Never substitute fabricated notebook output.

## 10. Acceptance tests

- Deterministic data regeneration from fixed seed.
- Train/test merchant IDs disjoint in unseen-merchant split.
- Candidate list respects ZIP filter, except explicit missing/incorrect ZIP tests.
- No candidate -> fallback, not a hallucinated ID.
- Gate monotonicity: raising either threshold never increases accepted count on a fixed batch.
- Every displayed numeric paper claim includes a page/table reference.
- Browser loads without network and can run five core interactions.
- Rehearsal includes a 2-minute fallback plan and one deliberately failing example.
