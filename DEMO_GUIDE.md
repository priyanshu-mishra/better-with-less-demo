# Better with Less Studio: Presenter's Guide to the Live Demo

**Neural Networks (November 2026)**
Presenters: Saurabh Patil · Priyanshu Mishra · Devesh Thavalam · Anshit Kumar

This guide is for the live demo that follows the 33-slide PPTX. It explains what the demo shows, what each model does, how to run it, and what to say. It replicates Ding et al. (2025), *Better with Less: Small Proprietary Models Surpass Large Language Models in Financial Transaction Understanding* (JPMorgan Chase, arXiv:2509.25803v1).

**Provenance tags used throughout**

- **[PAPER]**: reported in Ding et al. (2025), on JPMorgan's confidential 7.8M-merchant data.
- **[LIVE DEMO]**: measured from our PyTorch models on our synthetic 5,000-merchant registry (300 test transactions per split, roughly ±2.5 points standard error).
- **[EXTENSION]**: our additions beyond the paper.

---

## 1. 30-Second Summary

A card processor receives messy strings such as `GOOGLE * BLMGRB 71X` with a ZIP code (10022). The job is to map each one to a canonical merchant, here **Bloomberg Terminal**. The paper argues that small models trained on this task beat a fine-tuned 8B LLM on accuracy and meet the 100 ms latency budget, which the 8B model does not [PAPER].

We rebuilt the models from scratch in PyTorch, trained on an M4 Pro (MPS) with a synthetic registry. **No LLM runs live in the demo.** The demo lets you watch the models generate, race, fail, and abstain, and shows the PhD-level extensions the paper did not test.

One honest headline: our Translator beats our Writer on the hardest split. The paper finds the reverse [LIVE DEMO].

---

## 2. The Models We Run

| Role (paper name) | Architecture | Params | How it decides | Local result [LIVE DEMO] | Paper result [PAPER] |
|---|---|---|---|---|---|
| **The Writer** (Decoder-Only) | Causal Transformer, BPE vocab 500, D=128, 8 layers, 8 heads | 1.72M | Generates the merchant name token by token, trained on `[BOS] raw [SEP] name [EOS]`. Output is snapped to the nearest real merchant with BM25 or constrained by the ZIP trie. | Raw 0.780, WA 0.941, p50 43.8 ms | Raw 72%, WA 72.07%, 95.02 ms. Production winner. |
| **The Translator** (Encoder-Decoder) | 4 encoder + 4 decoder layers, BPE vocab 500, D=128 | 1.53M (paper: 1.52M) | Sequence-to-sequence: noisy string in, canonical name out | Raw 0.840, WA 0.960, p50 39.3 ms | Raw 66%, WA 70.14%, 26.5 ms |
| **The Matcher** (Encoder-Only bi-encoder) | WordPiece vocab 1000, D=512, 8 layers, mean pooling, L2 norm | 11.07M (paper: 11.03M or 11.3M) | Embeds the transaction and every merchant, then takes the nearest neighbour. Trained with a contrastive loss using Jaccard hard negatives (margin 0.5). | Raw 0.260, WA 0.720, p50 2.4 ms | Raw 52%, WA 60.06%. Needs an 80-hour vector re-index on every catalog update, versus 6.5 minutes for a Lucene index. |
| **ZIP-BM25 to Tiny Cross-Encoder** [EXTENSION] | BM25 keyword search inside the ZIP returns the top 5 candidates. A 4-layer bidirectional Transformer reads `[CLS] receipt [SEP] candidate` and reranks. | 1.46M | Picks one of the 5 candidates | Raw 0.650, WA 0.909, p50 1.9 ms | Not tested in the paper. This is the baseline the paper did not run. |
| **ESD** (Enhanced String Distance) | 6 rapidfuzz string-similarity features and a decision tree | ~0.01M | Scores ZIP-filtered candidates, returns a match above a confidence threshold | Raw 0.053, WA 0.696 | Handles about 17% of daily traffic in the paper's cascade (Table 4) [PAPER]. Its per-model accuracy is in the paper's Table 3. |
| **Rulebased** | Regex rules for big national chains | 0 | Fires a pattern or returns nothing | Raw 0, WA 0.556 | Covers about 63% of daily traffic with 1,131 rules [PAPER] |

Reading the table:

- **Use the Raw column for comparisons, not WA.** WA is a weighted sum (0.63 times the Rulebased split, plus 0.085 times each ESD split, plus 0.20 times Raw). Our rule split is much easier than the paper's (for the Writer row, 0.993 locally versus 0.66 in the paper), so our WA is inflated. Raw is the apples-to-apples number.
- **Paper comparison models, not run locally** [PAPER]: Llama-3 8B fine-tuned gets 72.89% WA at 735 ms, which fails the 100 ms SLA. Flan-T5 220M fine-tuned gets 68.31% WA at 284.7 ms. SBERT 22.7M gets 54.63% WA. The demo shows Llama-3 as a "ghost bar" in the race, labelled as paper data.

---

## 3. How the System Works End to End

```
 receipt string + ZIP code
          |
          v
 +--------------------------------------------------+
 | ZIP filter: only merchants in this ZIP are       |
 | candidates (a shared rule for every model)       |
 +--------------------------------------------------+
          |
          v
 +--------------------------------------------------+
 | Model(s): Writer | Translator | Matcher |        |
 |           ZIP-BM25 + Cross-Encoder | ESD |        |
 |           Rulebased                              |
 +--------------------------------------------------+
          |                       |
          |  generated text        |  ranked candidates
          v                       v
 +--------------------------------------------------+
 | BM25 snap: map text to the closest real merchant |
 | Zip-scoped prefix trie: while the Writer decodes,|
 |   any token that cannot continue a real merchant |
 |   name in this ZIP is masked to -infinity        |
 +--------------------------------------------------+
          |
          v
 +--------------------------------------------------+
 | Dual Safety Gate:                                |
 |   keep prediction only if                        |
 |   confidence >= tau_conf  AND  similarity >= tau_sim |
 +--------------------------------------------------+
          |                              |
        pass                           fail
          |                              |
          v                              v
   answer: canonical merchant     abstain: send to a human
                                  or the legacy system
```

**Offline versus live**

- **Offline (default for safety):** the web app reads `shared/precomputed_traces.json`. It holds real traces from our trained models for the 12 preset transactions, plus the evaluation tables and the stress and embedding data. Presets work with no server.
- **Live:** a FastAPI server at `http://localhost:8000` runs the models on request. It serves `/api/arena/run`, `/api/attention`, `/api/stress` and `/api/embedding_space`. The header's Engine Status pill shows **Live** or **Offline**.

The web app's default API address is `http://localhost:8000`. A Colab tunnel URL can be pasted into the pill to use a cloud GPU instead.

---

## 4. The Mechanisms, Simply Then Technically

### 4.1 Tokenization

- **Simply:** the model cannot read words. It reads small pieces, like `blmg` and `rb`, and it has a fixed set of pieces it knows.
- **Technically:** the Writer and Translator use byte-pair encoding (BPE) with a vocabulary of 500. The Matcher uses WordPiece with 1000 entries. Every token the model outputs comes from that fixed vocabulary.

### 4.2 Causal generation (the Writer)

- **Simply:** the Writer writes the merchant name one piece at a time, and each piece can see only what came before. It was trained to continue `raw [SEP]` with the right name.
- **Technically:** a decoder-only Transformer with a causal mask trained with cross-entropy on the target tokens only. At each step it produces a distribution over the vocabulary. Greedy decoding takes the top token. The demo shows the top 5 alternatives and their probabilities at each step.

### 4.3 Bi-encoder with contrastive loss (the Matcher)

- **Simply:** the Matcher turns every merchant name and every transaction into a point in space. A correct match should land close to its merchant, and a wrong one should land far away.
- **Technically:** the same encoder embeds both sides, with masked mean pooling and L2 normalisation. The loss is `L = (1 - sim_pos) + max(0, sim_neg - 0.5)`. Hard negatives are chosen by Jaccard similarity (roughly 0.75 to 1.0), so that near-identical brands like Southwest Air and Southwest Vacations are pushed apart during training. Inference is a nearest-neighbour search. The search has to be redone whenever the catalog changes, which is why the paper reports 80 hours of re-indexing.

### 4.4 Cross-encoder reranking [EXTENSION]

- **Simply:** a cheap search finds five candidate merchants. A second model reads the receipt and each candidate together and scores how well they match.
- **Technically:** the input is `[CLS] receipt [SEP] candidate [SEP]` with segment embeddings. The model is bidirectional, so the receipt and candidate tokens attend to each other. A linear head on the CLS token produces one relevance logit. The candidate with the highest sigmoid score wins. It is trained with a listwise softmax cross-entropy over the gold merchant and its candidates, plus 0.5 times a pointwise binary cross-entropy term, using BM25 and Jaccard negatives. Its limit is that it can only choose from the five candidates. If the right merchant is not in the top five, it cannot recover.

### 4.5 BM25

- **Simply:** BM25 is keyword search. It scores merchants by how many distinctive words in the receipt appear in their names, and it gives more weight to rare words.
- **Technically:** a term-frequency score with saturation and length normalisation, computed inside the ZIP-filtered catalog. In the demo it does two jobs: it supplies the top-5 candidates for the cross-encoder, and it "snaps" the Writer's raw output to the nearest real merchant name.

### 4.6 Zip-scoped prefix trie

- **Simply:** the trie is a list of every real merchant name in the ZIP code. While the Writer is writing, any letter that cannot continue a real name is blocked.
- **Technically:** a prefix trie is built from the tokenised names in the ZIP. At each step, the logits of every token that is not an allowed continuation are set to negative infinity before the softmax. This stops the Writer from producing a name that is not in the catalog. **It does not stop the Writer from choosing a wrong real merchant.** That is the garden-path error below.

### 4.7 Dual safety gate

- **Simply:** the system answers only when it is confident and the match is close. Otherwise it says "I don't know" and passes the case to a person.
- **Technically:** a prediction is kept only if the model's confidence is at least `tau_conf` and the similarity to the chosen merchant is at least `tau_sim`. Raising either threshold increases precision and lowers coverage. Our Writer results: at 0.8 and 0.8, coverage is 77.3% and precision is 96.7%. At 0.9 and 0.9, coverage is 63.3% and precision is 99.0% [LIVE DEMO]. Those coverage figures are for our gate on our data. The paper's production figure is different: coverage rose from 80% to 94% with the full cascade [PAPER].

### 4.8 Attention

- **Simply:** attention shows which input pieces the model looked at when it wrote each output piece.
- **Technically:** we take the head-averaged attention from each generated token's query to the source tokens, in the last two layers, and renormalise over the source positions. It is a useful picture of where the model looked. **It is not proof of why the model made a decision.** On the quiz example, the highest single attention weight is 14% on the `m` of `BLMGRB`, and each aggregator token (`GOOGLE`, `*`) gets about 4 to 6%. The unconstrained Writer actually writes `google boomb` for this receipt, and the BM25 snap turns that into Bloomberg Terminal. Say so when you show it.

---

## 5. Chapter-by-Chapter Showcase Script

The demo has four chapters. Move between them with the arrow keys or the number keys 1 to 4. Other keys: **D** switches depth (Plain English and PhD), **T** switches theme, **F** goes fullscreen, and **G** opens the glossary. Total time is about **10 to 12 minutes**.

### Chapter 1: Live X-Ray (about 5 minutes)

**Click:**

1. Choose the **GOOGLE * BLMGRB 71X** preset (ZIP 10022).
2. Open **Noise anatomy** and point at the aggregator (`GOOGLE *`), the abbreviated stem (`BLMGRB`), and the receipt code (`71X`).
3. Turn on **attention arcs** and show the arcs from the generated tokens back to the input.
4. Run the **token-by-token Writer**. Show the top alternatives at each step. Then turn **Zip-Trie** on and off.
5. Open the **model race**. The 100 ms line is marked. The Llama-3 ghost bar is labelled as paper data.

**Say:**

- "The receipt looks like Google. The merchant is Bloomberg Terminal. The model has to ignore the aggregator and find the stem."
- "Every bar in this race is a model we trained. The grey Llama bar is the paper's number, not a run." (Verified: the caption under the race calls the dashed bar "the fine-tuned Llama-3 8B from the paper".)
- "Turn the trie on. It can no longer make up a merchant that does not exist in this ZIP."

**Aha line:** "Turning the trie on fixes the spelling, but it can still pick the wrong real merchant. We will come back to that."

**Honest note to say aloud:** the unconstrained Writer writes `google boomb` here, and BM25 snaps it to Bloomberg. The attention peak is on `BLMGRB`, not on the aggregator.

### Chapter 2: Stress Test and Quiz (about 2.5 minutes)

**Click:**

1. Run the **warm-up quiz** from slide 3. The four items are:
   - `WMT * NBR3341 AR` (ZIP 72716): **Walmart**
   - `GOOGLE * BLMGRB 71X` (ZIP 10022): **Bloomberg Terminal**
   - `AUTO DBT NFLX * 8Q7N` (ZIP 95032): **Netflix**
   - `SWVC EXP 991 TX` (ZIP 75235): **Southwest Vacations**
2. Open the **stress tester** on one merchant and drag it through levels 0 to 5:
   - 0: clean
   - 1: casing and spacing
   - 2: aggregator prefix
   - 3: vowel drop or abbreviation
   - 4: receipt hash and store ID
   - 5: 22-character truncation (the ISO-8583 limit)

**Say:**

- "Ask the room to vote on the four items first. Then reveal the answers and run the models."
- "Watch Rulebased fall on the `GOOGLE *` trap. Rules only know the names someone wrote down."
- "At level 5 the string is cut off at 22 characters. Watch which models still get it right."

**Aha line:** "Before we run it, which level do you think breaks the rules model first? Now let's see."

**What the exported data actually shows [LIVE DEMO]** (✓/✗ for levels 0→5):

| Merchant | Rulebased | ESD | Matcher | Writer |
|---|---|---|---|---|
| Panera Bread | ✓✓✓✗✗✗ | ✓✓✓✓✓✓ | ✓✗✗✓✓✓ | ✓✓✓✓✓✓ |
| Microsoft | ✓✓✓✗✗✗ | ✓✓✓✓✓✓ | ✓✓✓✓✓✓ | ✓✓✓✓✓✓ |
| Walmart | ✗✗✗✗✗✗ | ✓✓✓✓✓✓ | ✓✓✗✗✗✗ | ✓✓✓✓✓✓ |
| Netflix | ✗✗✗✗✗✗ | ✓✓✓✓✓✓ | ✓✓✓✗✗✗ | ✓✓✓✗✗✗ |
| Southwest Air | ✗✗✗✗✗✗ | ✓✓✓✓✓✓ | ✓✓✓✓✓✗ | ✓✓✗✗✗✗ |

Best merchants to demo: **Walmart** (Matcher breaks at level 2, Writer holds all the way) and **Panera Bread** (rules break at level 3, Writer holds). Avoid Southwest Air: the Writer breaks at level 2, the opposite of the story.

Two honest caveats to have ready:
- **ESD looks perfect at every level.** That's an artefact, not strength: in the stress test it picks the closest string among the few merchants in that ZIP code, so with tiny candidate pools almost anything wins. On the real test splits ESD scores 5.3% on Rawcleansed.
- **The rules model fails some merchants even at level 0** (no regex pattern for that brand). That's the point: hand-written rules only cover what someone wrote a rule for.

### Chapter 3: Why Small Wins (about 2.5 minutes)

**Click:**

1. Walk through the **paper figures**: model comparison, cost and latency.
2. Point at the **$13.2M per year** figure and the coverage change from **80% to 94%** [PAPER].
3. Open the **Dual Gate** sliders. Move `tau_conf` and `tau_sim` from 0.5 up to 0.9.

**Say:**

- "The Writer is 1.72M parameters. Llama-3 is 8B. That is about 4,650 times more parameters [PAPER]."
- "The paper's Writer infers in 95 ms. Llama-3 takes 735 ms, which fails the 100 ms budget [PAPER]."
- "Inference cost per million transactions is about $19 for the Writer and $191 for Llama-3 [PAPER]."
- "Slide the gate up. You trade coverage for precision. The bank chooses where to set that trade-off."

**Aha line:** "At 0.9 and 0.9 we are right 99 times in 100 when we answer, but we answer only 63% of the time [LIVE DEMO]."

### Chapter 4: PhD Extensions (about 2 minutes, optional)

**Click:**

1. **Embedding map** (Matcher): show the 2D projection.
2. **Missing baseline**: the BM25 to cross-encoder pipeline next to the paper models.
3. **Trie inspector**: show the masked and unmasked logits for one step.
4. **Rescoring**: the whole-name ZIP rescoring panel.
5. **Local eval**: the results table.
6. **Skeptic Q&A**: open the question cards.

**Say:**

- "The Matcher's space is nearly flat. Two components explain 99.6% of the variance. That is why it loses on noisy receipts."
- "The paper never tested a BM25 plus cross-encoder baseline. We did, and it is a strong, cheap baseline: 1.9 ms, 0.650 Raw [EXTENSION, LIVE DEMO]."
- "Whole-name rescoring fixes the `GOOGLE *` garden-path error, but overall it fixes 26 cases and breaks 48 compared with greedy decoding plus the trie. It is a trade-off, not a win."

**Aha line:** "Adding a constraint is not the same as adding accuracy. The trie and the rescoring make different trade-offs."

---

## 6. Honest Caveats to State Proactively

Say these before someone asks. They build credibility.

1. **Synthetic data.** Our registry is 5,000 synthetic merchants with noise we generated. The paper's data is JPMorgan's confidential 7.8M-merchant catalog. Our numbers show the method works on our data, not that it reproduces the bank's results.
2. **Translator beats Writer on Raw locally.** Our Translator scores 0.840 on Raw, our Writer scores 0.780 [LIVE DEMO]. The paper has the Writer ahead, 72% to 66% [PAPER]. We did not reproduce the paper's ranking on this split.
3. **Q2 snap.** The Writer's unconstrained output for `GOOGLE * BLMGRB 71X` is `google boomb`. BM25 snaps it to Bloomberg, so the answer is right for the wrong reason. The attention picture is honest about this.
4. **Garden-path error.** Greedy decoding with the trie commits to `g` early and answers Google Pay for Q2. Whole-name rescoring fixes that case but breaks others on the full splits.
5. **Small evaluation sets.** 300 transactions per split gives about ±2.5 points standard error. Differences smaller than about 5 points should not be read as real.
6. **WA is inflated locally.** The rule split accuracy is much higher on our data than in the paper, so our WA numbers are not comparable to the paper's WA. Compare Raw.
7. **Latency is not comparable.** The paper measured on JPMorgan's infrastructure. We measured on an M4 Pro laptop with MPS. The same model on different hardware will have different timings.
8. **Table discrepancy inside the paper.** Table 2 reports the Encoder-Only model as 11.3M parameters and 7.62 ms per transaction. Table 3 reports 11.03M and 11.62 ms. We show both and do not pick one.
9. **The Matcher is weak locally.** Its embeddings are nearly collapsed, and 38% of 180 noisy receipts land nearest the wrong merchant [LIVE DEMO]. We have not tested whether a different training recipe fixes this.
10. **Rescoring panel is static.** The web app does not yet send `trie_mode` to the API, so the rescoring panel reads static data, not a live run.
11. **Colab notebook is out of date.** It has not been re-run for v2, so the cloud GPU path may not include the cross-encoder or the realistic difficulty setting. Do not rely on it on the day.

---

## 7. Anticipated Questions and Crisp Answers

**Q1. Why does a 1.72M model beat an 8B LLM?**
The task is narrow: map a short string to one name from a fixed catalog within a ZIP code. A small model trained on that exact task has no need for general knowledge. The paper reports this result on JPMorgan's data [PAPER]. We did not run Llama-3 locally, so we cannot confirm it.

**Q2. Why not distil Llama into a small model?**
That is a reasonable next experiment. We did not test it. The paper trains small models from scratch and does not compare to distillation.

**Q3. Why not just use a cross-encoder?**
A cross-encoder can only choose from candidates. If BM25 misses the right merchant in its top 5, it cannot recover. Our cross-encoder is very fast (1.9 ms) but scores 0.650 Raw versus 0.780 for the Writer [LIVE DEMO]. It is a strong baseline, not a replacement in our runs.

**Q4. Why a decoder when the encoder-decoder is faster?**
In our run, the Translator is not slower in a meaningful way (p50 39.3 ms versus 43.8 ms) and is more accurate on Raw (0.840 versus 0.780) [LIVE DEMO]. The paper chose the Writer for production on its own data, where it was ahead on Raw. We did not reproduce that. Be upfront about it.

**Q5. What about scaling laws?**
We did not run a scaling study. The paper has a scaling figure, which is where to look before answering in detail.

**Q6. Is there data leakage?**
The splits are built to avoid it. Our generator makes four splits (Rulebased, ESD_RD, ESD_ZS, and Rawcleansed), and Rawcleansed uses merchants the models have not seen. Hard negatives are chosen by Jaccard similarity.

**Q7. Does the trie prevent wrong answers?**
No. It prevents names that do not exist in the ZIP. It cannot stop the model choosing a different real merchant. Q2 is the example: greedy decoding with the trie answers Google Pay.

**Q8. What is attention showing?**
Where the model looked in the input when it wrote each output piece, averaged over heads in the last two layers. It is a view, not an explanation. On Q2 the highest weight is on `m` of `BLMGRB` at 14%, and each `GOOGLE *` token gets 4 to 6%.

**Q9. Is this real JPMorgan data?**
No. The paper's data is confidential. Our registry is synthetic. It includes the paper's example IDs (JPMC000 to JPMC005) so the examples line up with the paper's figures.

**Q10. Is the latency comparison fair?**
Not directly. The paper's timings come from the bank's infrastructure, and ours come from a laptop. Compare the ranking, not the milliseconds. Our p50 numbers are for our models on our machine only.

**Q11. Why is your WA so much higher than the paper's?**
Our rule split is much easier. The Writer's rule accuracy is 0.993 locally and 0.66 in the paper, and WA weights the rule split at 0.63. Compare the Raw column.

**Q12. Why is the Matcher so weak?**
Its embeddings are nearly one-dimensional in the first two components (99.6% of variance). Noisy receipts land near the wrong merchant 38% of the time. Our hypothesis is the training data or the margin, but we have not tested it.

**Q13. Why do the paper's Table 2 and Table 3 disagree on the Matcher?**
They report different parameter counts and times (11.3M and 7.62 ms versus 11.03M and 11.62 ms). We show both and do not reconcile them.

**Q14. Why synthetic data?**
The real catalog is confidential, so the paper's numbers cannot be reproduced exactly. A synthetic registry lets anyone rerun the whole pipeline.

**Q15. How much should I trust a 300-transaction result?**
Roughly ±2.5 points. A 5-point gap between two models is borderline. The gate and the stress tests are more robust because they show the trend, not only one number.

**Q16. What does the Dual Gate do in practice?**
It sets how many transactions are answered automatically and how often those answers are right. The bank picks the trade-off. Abstentions go to a person or the legacy system.

**Q17. Why BPE for the Writer and WordPiece for the Matcher?**
That is the paper's choice. It also shows a tokenizer by vocabulary-size heatmap (paper Figure 3) [PAPER]. We did not sweep the grid ourselves.

**Q18. Can this run in production?**
No. It is a replication and teaching tool. The production numbers (94% coverage, about $13.2M per year) are JPMorgan's [PAPER].

**Q19. How long does training take?**
About 3 to 4 minutes on the M4 Pro with MPS for the lecture configuration (`make train-lecture`). Treat that as approximate.

**Q20. Can I compare against a small general LLM?**
Yes. `make setup-llm` then `make eval-llm` runs Qwen2.5-0.5B-Instruct (zero-shot, few-shot, LoRA) on the same eval rows and appends `small_llm_*` rows to `artifacts/results/eval_metrics.json`; `make export-traces` then adds them to the web traces (schema v3). Needs a ~1 GB one-time HF download; the LoRA step takes a few minutes on MPS.

---

## 8. Pre-Demo Checklist and Troubleshooting

### Before class (about 15 minutes)

1. Run the tests: `make test`. The last recorded result is 35 of 35 passing.
2. Start the API in one terminal: `make serve-api`. Check that `http://localhost:8000/api/health` lists six models.
3. Start the web app in a second terminal:
   ```bash
   source "$HOME/.nvm/nvm.sh"
   make serve-web
   ```
   Open `http://localhost:5173`.
4. Check that the Engine Status pill reads **Live**.
5. Set the browser to fullscreen at 1440 by 900 (press **F**). Check each chapter once.
6. Confirm the presets work with the Wi-Fi off. Presets read from the saved traces, so they should work offline.
7. Know the chapter keys: arrows or 1 to 4, D for depth, T for theme, G for glossary.

### Troubleshooting

| Symptom | Fix |
|---|---|
| Pill reads **Offline** | The API is down. The app still works from the saved traces, so use the presets. Restart with `make serve-api`. |
| Port 8000 already in use | Another copy of the API is running. Stop it in its terminal with Ctrl-C, then run `make serve-api` again. If you use a different port, paste that URL into the Engine Status pill. |
| Web app shows a blank chapter | Check the terminal running `make serve-web`. Restart it with `make serve-web`. |
| Typed text does not get a result offline | New transactions need the live engine. Rehearse this and use presets if the API is down. |
| Colab tunnel does not connect | Do not rely on Colab on the day. It has not been re-run for v2. Use the local API. |
| Numbers look different from the slides | The slides show paper numbers. The demo shows our numbers. Check the provenance tag on each figure. |

---

## 9. Glossary

- **Autoregressive (causal) generation:** the model writes one token at a time, and each token can see only the tokens before it.
- **Attention:** a weighting that says how much each output step looks at each input token.
- **Bi-encoder:** two inputs (here, a transaction and a merchant) are each embedded separately, and the match is a similarity between the two vectors.
- **BM25:** a keyword-search score based on how distinctive the matching words are.
- **BPE (byte-pair encoding):** a tokenizer that builds a fixed vocabulary of common character pieces.
- **Contrastive loss:** a training objective that pulls matching pairs together and pushes non-matching pairs apart.
- **Cross-encoder:** a model that reads the input and a candidate together and scores the pair.
- **Dual Safety Gate:** the rule that keeps a prediction only if confidence and similarity both clear their thresholds.
- **ESD (Enhanced String Distance):** string-similarity features with a decision tree.
- **Garden-path error:** the model commits early to a wrong path and cannot recover.
- **Hallucination:** the model producing a name that is not in the catalog. The trie prevents this within a ZIP.
- **Hard negative:** a wrong example that looks very similar to the right one, used to make training harder.
- **Jaccard similarity:** overlap between two sets of words, from 0 (none shared) to 1 (identical).
- **p50:** the median latency. Half of the runs were faster.
- **Precision:** of the answers the system gives, the share that are right.
- **Coverage:** the share of all transactions the system answers instead of abstaining on.
- **Raw (Rawcleansed):** the hardest test split, with merchants the models have not seen. Use it for comparisons.
- **Rulebased:** regular-expression rules for known chains.
- **SLA:** the service-level agreement. Here, 100 ms per transaction.
- **Snap:** mapping the model's generated text to the closest real merchant name.
- **Weighted Accuracy (WA):** the paper's combined score across the four splits. It is dominated by the rule split.
- **Zip-scoped prefix trie:** a set of valid token sequences built from merchant names in one ZIP, used to block invalid tokens while decoding.
- **tau_conf and tau_sim:** the confidence and similarity thresholds in the Dual Safety Gate.

---

*Source files: `claude_handoff/05_V2_RESULTS.md`, `claude_handoff/04_V2_DATA_CONTRACT.md`, `claude_handoff/CLAUDE.md`, `shared/paper_data.json`, `ml/models/*.py`, `Makefile`, `services/inference/main.py`, `apps/web/src/context/StudioContext.tsx`.*
