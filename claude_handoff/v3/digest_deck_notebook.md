# Digest: Better-with-Less_combined.pptx and notebooks/colab_train_and_eval.ipynb

Source paper: Ding et al. (2025), JPMorgan Chase, "Better with Less", arXiv:2509.25803. Deck is 33 slides, 16:9 Arial, no speaker notes (no notesSlides parts exist).

## Deck structure (sections by title)

- **Intro (1-2):** cover; "What this paper is about".
- **Hook (3-5):** warm-up quiz (slide 3 question, slide 4 answers marked); "Now imagine scale".
- **The problem (6-10):** rule-based regex (6); ESD fuzzy matching (7); coverage gap (8); cost of the 20% (9); the question (10).
- **Models and method (11-16):** two options (11); three Transformer families (12-13); data (14); nine-model race (15); weighted-accuracy score (16).
- **Findings (17-24):** off-the-shelf vs fine-tuned (17); small vs pretrained (18-19); speed and cost (20-21); tokenizer tuning (22); size sweet spot (23); writer vs matcher on hard 20% (24).
- **Decision and deployment (25-28):** verdict (25); production pipeline (26); confidence gate (27); impact (28).
- **Conclusion (29-30):** lessons and limits (29); thank-you (30, lists presenters and arXiv ID).
- **Backup (31-33):** sceptic Q&A (31); glossary (32); key-number table (33).

## Per-slide content

1. **Cover.** "GROUP RESEARCH PAPER PRESENTATION / BETTER WITH LESS". Subtitle: "Small Proprietary Models Surpass Large Language Models in Financial Transaction Understanding." Original authors Ding, Narendra, Shi, Ratnaparkhi, Yang, Sabzevar, Yin, JPMorgan Chase & Co., 2025. Presented by Saurabh Patil, Priyanshu Mishra, Devesh Thavalam, Anshit Kumar. Course: Neural Networks. Date: November 2026.
2. **What this paper is about.** Three Transformer families x three variants, on 773K+ transactions. Stats: +14% matched after deployment; $13M+ annual savings; 1.7M params (winner) vs 8B (Llama-3); 7.8M merchants; 773K training transactions; 9 configurations; 95ms vs 735ms inference.
3. **Warm-up quiz.** Q1 WMT * NBR3341 AR (abbreviation); Q2 GOOGLE * BLMGRB 71X (aggregator trap); Q3 AUTO DBT NFLX * 8Q7N (buried ticker); Q4 SWVC EXP 991 TX (lookalike brands). Prompt: "Drop your guesses in the chat."
4. **Quiz answers.** Correct: Q1 Walmart; Q2 Bloomberg Terminal; Q3 Netflix; Q4 Southwest Vacations.
5. **Scale.** 50M+ transactions/day; 7.8M merchants; <100ms latency budget.
6. **Rule-based (regex).** Example rules AMZN, NETFLIX, MSFT, STARBUCKS. Fails on "AUTOMA CORPORATION 8765" (no MSFT pattern).
7. **ESD.** Fuzzy string distance. Example "SWA * EARLYBRD XQQJWQ9V4F4" to Southwest Air. ESD covers "less than 20%" of transactions.
8. **Coverage gap.** Per 100 transactions: Rule-based 63, ESD 17, Rawcleansed 20. Rule-based "covers only ~1,000 merchants" (conflicts with slide 14, see below).
9. **Cost of the 20%.** Unidentified transactions become call-center inquiries. $13M+ annual savings; +14 pp coverage.
10. **The question.** Regex 63% + ESD +17% + Transformer +14% = 94% covered.
11. **Two options.** A: pretrained LLM (Llama 3, Flan-T5, SBERT), up to 8B params. B: small proprietary model, 1 to 11 million params.
12. **Three Transformer types.** Encoder-only "Matcher" (SBERT, 22.7M). Decoder-only "Writer" (Llama 3, 8B). Encoder-decoder "Translator" (Flan-T5, 220M).
13. **Architecture flow.** Matcher: text, encoder, vector, compare to 7.8M merchants. Writer: decoder writes name, then database search. Translator: encoder, context, decoder, clean name.
14. **Data.** Rule-based ~774K training transactions (covers ~779 merchants). ESD ~575K training (covers ~506K merchants). Rawcleansed 2,541 hand-labelled test cases.
15. **Nine-model race.** Matcher: SBERT / SBERT + bank data / own model 11.3M. Writer: Llama 3 / Llama 3 + bank data / own model 1.7M. Translator: Flan-T5 / Flan-T5 + bank data / own model 1.5M. Score: weighted accuracy with 63% / 17% / 20% weights.
16. **Weighted accuracy.** Rule-based 63%; ESD (seen) 8.5%; ESD (unseen) 8.5%; Rawcleansed 20%.
17. **Finding 1.** Writer (Llama 3) +9% after fine-tuning; Translator (Flan-T5) +13%; Matcher (SBERT) -4%.
18. **Finding 2.** Writer: Llama 3 72.89% (8B) vs small 72.07% (1.7M), ~4,700x smaller. Translator: Flan-T5 68.31% (220M) vs small 70.14% (1.5M), ~150x smaller, wins. Matcher: SBERT 54.63% (22.7M) vs small 60.06% (11.3M), ~2x smaller, wins.
19. **Accuracy only.** Writer 72.07% vs 72.89%, 0.8 pts behind. Translator 70.14% vs 68.31%, +1.8. Matcher 60.06% vs 54.63%, +5.4.
20. **Finding 3, speed.** Llama 3 735 ms (7.3x over 100 ms limit, FAIL). Small writer 95 ms (PASS, 7.7x faster).
21. **Speed and cost table** (time/txn; train $/1M; run $/1M):
    - Llama 3 8B: 735 ms, FAIL; $812; $191.
    - Flan-T5 220M: 284.7 ms, FAIL; $528; $22.56.
    - SBERT 22.7M: 5.77 ms, PASS; $1.60; $1.51.
    - Small writer 1.7M: 95.02 ms, PASS; $0.24; $19.43.
    - Small translator 1.5M: 26.5 ms, PASS; $0.08; $5.42.
    - Small matcher 11.3M: 7.62 ms, PASS; $0.34; $1.57.
    - Presenter's estimate (not in paper): ~$1,910/day Llama 3 vs $194/day small writer.
22. **Tokenizers.** BPE best for translator and writer; WordPiece best for matcher; Unigram weakest. Sweet spot vocab 500 to 1,000 (beats 10,000).
23. **Size sweet spot.** Vocab 500-1,000 (writer and translator peak at 500; matcher at 1,000). Width 256-512 (writer falls above 256; matcher peaks at 512). Depth ~8 layers.
24. **Hard 20%.** Writer 72% accuracy on unmatched, weighted 0.72, 95.02 ms, index rebuild 6.5 min. Translator 66%, 0.70, 26.50 ms, 6.5 min. Matcher 52%, 0.60, 11.62 ms, 80 hours per update.
25. **Verdict.** Proprietary decoder-only Writer, 1.7M params, 72% on unmatched, 95 ms per txn.
26. **Deployment pipeline.** (1) clean and rule match, (2) string-distance match, (3) Writer on unmatched only, (4) Lucene merchant search, (5) confidence and similarity gate. PASS shows enriched merchant; FAIL shows raw text.
27. **Safety net.** Of 100 predictions: 72 correct, 28 wrong. Gate blocks low confidence or low similarity.
28. **Impact.** Coverage 80% to 94% (+14 pts). $13.2M estimated per year (authors' estimate). Training cost $0.24 per 1M.
29. **Conclusion.** Four lessons: define the job; off-the-shelf LLMs are not experts in your data; small purpose-built models can match big ones; add to what works. Three limits: "large" model was Llama 3 8B, not GPT-4; one bank, one task; $13.2M is an estimate.
30. **Thank you.** arXiv:2509.25803.
31. **Sceptic Q&A.** Race partly fair (only in-house runnable models). 2,541 hard test set. Filter's blocked correct answers not counted. Matcher speed 7.62 ms (Table 2) vs 11.62 ms (Table 3). Matcher size reported as 11.3M, 11.03M, and "11M". arXiv preprint, Sep 2025, by JPMorgan team.
32. **Glossary.** Parameter, LLM, fine-tuning, tokenizer, vocabulary size, inference, weighted accuracy, merchant search (Lucene).
33. **Key numbers.** 50M+/day; 100 ms; 7.8M merchants; traffic split 63/17/20; small writer 1.7M, 72.07%, 95.02 ms, $0.24 train / $19.43 run per 1M; Llama 3 8B, 72.89%, 735 ms, $812 / $191; translator 70.14% vs 68.31%; matcher 60.06% vs 54.63%; writer on unmatched 72%; coverage 80% to 94%; $13.2M per year.

## Visual identity

**Theme colors (theme1.xml):**
- dk1 000000 (black); lt1 FFFFFF (white)
- dk2 002EFF (electric blue); lt2 A0FFFF (light cyan)
- accent1 002D49 (dark navy); accent2 FE7C3E (orange); accent3 C0C952 (olive); accent4 AC84EA (lavender); accent5 EE4E68 (rose); accent6 D8E4D6 (pale sage)
- hlink 002EFF; folHlink A0FFFF

**Fonts:** major and minor latin both Arial.

**Layouts:** 27 named layouts (e.g. "_1_COVER SLIDE", "_17_BIG TITLE", "_21_2 TEXTBOXES_HERO PICTURE_STAT HIGHLIGHT_TEXTBOX OVERLAY", "_24_3X_BOXES_ENUMERATION_LONG", "_28_4X_PROCESS_FOR_GRAPHIC"). Every slide uses slideLayout31 relationship chain (layout mapping not broken out per slide).

**Media (ppt/media, 19 files):**
- image1 to image4 and image10-12: JPEG/PNG photos on cover and hero layouts (layouts 1-4, with small PNG graphics image2-9 shared among them).
- image5 to image9: tiny PNG accents (under 600 bytes each).
- image13 to image16: SVG graphics on layouts 5-8.
- image17.jpeg: tiny JPEG on layout 20.
- image18.png (2.4 MB): the only image referenced directly from a slide (slide 1).

**Slide imagery:** the deck is text and shape based. No chart parts (charts are drawn as shapes or tables). Diagrams on slides 12, 13, 26, 27 are built from boxes and arrows.

## Notebook: notebooks/colab_train_and_eval.ipynb

15 cells (8 markdown headings and code cells). No outputs are saved in any cell, so there are no stored results in the notebook. All numbers below are targets or code, not run output.

- **Cell 0 (md, title):** "Better with Less Studio: Turnkey GPU Training, Evaluation & Live Tunnel." Replicates Ding et al. (2025) in PyTorch. Pipeline list (1-7) matches sections below.
- **Cell 1 (md):** "1. GPU Check & Environment Setup."
- **Cell 2 (code):** prints PyTorch version and CUDA status; runs nvidia-smi; pip installs tokenizers, rank-bm25, rapidfuzz, scikit-learn, pandas, pyarrow, joblib, fastapi, uvicorn, pydantic, tqdm, matplotlib.
- **Cell 3 (md):** "2. Mode Selector." lecture mode: 5,000 merchants, 1,200 ZIPs (~1-2 min on T4). full mode: 100,000 merchants, 10,000 ZIPs (~15-25 min on L4/A100).
- **Cell 4 (code):** MODE='lecture'; EPOCHS 12 (lecture) or 20 (full); SEED 42; RUN_LLAMA3_QLORA=False; REPO_DIR /content/better_with_less_studio; chdir.
- **Cell 5 (md):** "3. Build Data, Train Tokenizers & All 3 Proprietary PyTorch Models."
- **Cell 6 (code):** calls ml.train_all.run_training_pipeline(mode, device 'auto', epochs, seed, out_dir='artifacts'); then ml.export_traces.export_precomputed_traces to shared/precomputed_traces.json.
- **Cell 7 (md):** "4. Evaluation Table & Inline Diagnostic Plots."
- **Cell 8 (code):** displays metrics table with columns name, params_m, acc_rule, acc_erd, acc_ezs, acc_raw, weighted_acc, infer_ms_p50, index_time_s. Three plots: (a) training loss curves for Decoder-Only (1.72M), Enc-Dec (1.52M), Encoder-Only (11.03M); (b) horizontal bar of Section 4.1 weighted accuracy per model; (c) Dual-Gate selective precision vs coverage (gate_sweep).
- **Cell 9 (md):** "5. Optional Llama-3-8B 4-bit QLoRA Benchmark (Section 3.2.1)."
- **Cell 10 (code):** gated by RUN_LLAMA3_QLORA (default False). Loads meta-llama/Meta-Llama-3-8B-Instruct in 4-bit NF4 with double quant, bf16 compute; LoRA r=16, alpha=32, dropout 0.05, targets q_proj and v_proj. Runs the Section 3.2.1 prompt on "SWA * EARLYBRD XQQJWQ9V4F4" and prints latency in ms.
- **Cell 11 (md):** "6. Export Portable artifacts.zip."
- **Cell 12 (code):** zips artifacts/ into artifacts.zip; downloads artifacts.zip and shared/precomputed_traces.json via google.colab files when available.
- **Cell 13 (md):** "7. Optional Expose FastAPI Live via Cloudflare Quick Tunnel."
- **Cell 14 (code):** gated by LAUNCH_TUNNEL=False. Downloads cloudflared; starts uvicorn services.inference.main:app on port 8000; opens a trycloudflare tunnel; prints LIVE FASTAPI URL and /api/health.

**Stated results in the notebook:** none saved. Cell 0 names models (Decoder-Only 1.72M, Encoder-Decoder 1.52M, Encoder-Only Bi-Encoder 11.03M, plus Rulebased and ESD baselines) and the 4 splits (Rulebased, ESD_RD, ESD_ZS, Rawcleansed) with Jaccard hard-negative mining. Tokenizers: BPE-500, WordPiece-1000, Unigram-500.

## Inconsistencies to flag

1. **Rule-based merchant count:** slide 8 says "~1,000 merchants"; slide 14 says "~779 merchants". Both are stated for rule-based coverage.
2. **Model sizes:** deck uses 1.7M / 1.5M / 11.3M; notebook uses 1.72M / 1.52M / 11.03M. Slide 31 already notes the 11.3M vs 11.03M split.
3. **Matcher latency:** slide 21 shows 7.62 ms; slide 24 shows 11.62 ms; slide 31 notes it.
4. **Slide 21 vs notebook:** Table 2 and Table 3 are the paper's, not the notebook's. No run results exist to verify against.
5. **Quiz slides 3-4:** slide 3 text includes "Drop your guesses in the chat"; slide 4 marks answers with check marks. Both are intended, not errors.

Word count is about 1,650.
