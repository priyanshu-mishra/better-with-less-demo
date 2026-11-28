# PRESENTER SCRIPTS | 60-MINUTE SEMINAR

**Use:** Detailed speaker notes for the 28-slide PRD. Times include diagrams, audience interaction, and deliberate pauses. Do not read verbatim at full speed; each note includes questions, visual actions and transitions. Speaker A: context/critique; Speaker B: architecture/experiments; Speaker C: deployment/demo. Optional Speaker D can take the final risk/Q&A segment.

## A | SLIDE 1 (1 min) — A cryptic charge

**Say:** “Imagine you open your banking app and see `SWA * EARLYBRD XQQJWQ9V4F4`. Is it a fraudulent charge? A subscription? An airline? The example is synthetic, but the problem is real. A transaction statement is not a clean sentence. It is a noisy record assembled by payment processors and merchants. Today we will explain how a bank turns that record into a trustworthy merchant identity, and why a tiny custom model can be a better production decision than an 8-billion-parameter model.” **Do:** Poll audience for merchant. **Reveal:** Southwest Air. **Transition:** “But guessing the name is only step one.”

## A | SLIDE 2 (2 min) — Define the output

**Say:** “The actual target is a merchant ID in a reference database. The model sees raw text and ZIP code, may infer a clean merchant name, then resolves that name to a specific directory entity. The enriched record can display the formal name, logo and contact details. Distinguish three operations: understanding the noisy string, finding a canonical database record, and deciding whether the match is safe to show. The paper evaluates end-to-end merchant matching, not fraud classification.” **Do:** Trace raw text -> generated name -> database ID. **Ask:** “What happens if two stores share a name?” **Answer:** Context and candidate filtering matter.

## A | SLIDE 3 (2 min) — Sources of noise

**Say:** “Three recurring problems: aggregators such as `SQ`, compressed abbreviations like `FAM EXP`, and arbitrary receipt identifiers like `LDGX`. A string similarity algorithm sees many characters that do not belong to the merchant. A general language model may understand abbreviations but still produce a plausible merchant not present in the bank’s directory. The task is therefore both NLP and constrained entity resolution.” **Do:** Color-code parts of two descriptors. **Caution:** Examples in the paper are synthetic.

## A | SLIDE 4 (2 min) — Production constraints

**Say:** “The authors describe more than 50 million transactions per day, a merchant directory of 7.8 million entries, and a 100-millisecond inference upper bound. The bank also cannot casually send confidential transactions to external APIs. So accuracy is one objective, but so are latency, operational cost, data governance, and updateability. A 0.8 percentage-point accuracy gain may not justify missing a strict latency budget.” **Do:** Show four constraint tiles. **Ask:** “Would you deploy a slightly more accurate model that is seven times slower?”

## A | SLIDE 5 (2 min) — Existing system

**Say:** “The legacy system is a cascade. Rules cover roughly 63% of traffic; Enhanced String Distance covers about 17%; 20% remains Rawcleansed, meaning unmatched. Crucially, the research is not trying to replace everything. It aims to improve the difficult tail while preserving the established high-volume stages. That makes the relevant production question different from choosing the model with the best global score.” **Do:** Animate 63/17/20 bar. **Transition:** “We now need the model concepts that make the comparison possible.”

## A | SLIDE 6 (3 min) — Embeddings

**Say:** “A neural model cannot directly reason over characters as abstract strings. A tokenizer maps text to token IDs, and an embedding table maps IDs to vectors. A vector is a list of learned numbers, not a literal definition. Similarity methods place related representations near each other. With two vectors u and v, cosine similarity is their dot product divided by their lengths. It ranges from minus one to one. For a merchant search, we want the noisy descriptor vector close to the correct merchant vector. But what if random suffixes dominate the representation? That is precisely where task-specific training matters.” **Do:** Show 2D schematic, explicitly label it a simplification.

## A | SLIDE 7 (2 min) — Tokenization

**Say:** “A tokenizer breaks a string into units, and a domain-specific vocabulary changes which fragments are cheap to represent. BPE repeatedly merges frequent adjacent symbols. WordPiece and Unigram use different criteria. The paper sweeps vocabulary sizes from 100 to 10,000. Their chosen generative models use BPE with vocabulary 500; the encoder uses WordPiece with vocabulary 1,000. This is a finding about this dataset, not an instruction to use vocabulary 500 everywhere.” **Do:** Step through 3 hypothetical merges; label demonstration illustrative. **Handoff:** “Next, we move from representations to three Transformer architectures.”

## B | SLIDE 8 (2 min) — Attention

**Say:** “Self-attention creates query, key and value projections. The similarity matrix QK-transpose tells us which tokens should attend to which other tokens. Dividing by the square root of key dimension stabilizes the scale; softmax produces attention weights; multiplying by V mixes information. In a transaction, attention might learn to focus on the abbreviation and ignore the random suffix. It does not know that automatically. A decoder uses a causal mask so it cannot peek at future generated tokens.” **Do:** Reveal Q, K, V and causal triangle one at a time.

## B | SLIDE 9 (2 min) — Architecture taxonomy

**Say:** “Encoder-only reads the whole sequence and outputs contextual representations. Decoder-only predicts output tokens autoregressively. Encoder-decoder first processes the source, then generates a target using cross-attention. These are architectural choices, not simply model-size categories. The paper crosses these three families with three training regimes: off-the-shelf pretrained, fine-tuned pretrained, and custom trained from scratch.” **Do:** Point to 3-column diagram.

## B | SLIDE 10 (2 min) — Bi-encoder retrieval

**Say:** “The encoder-only pipeline embeds every merchant name in advance. At query time it embeds the incoming transaction and retrieves the nearest merchant vector, after ZIP filtering. This is called a bi-encoder because query and candidate are encoded independently. It is fast, but every time encoder weights change, the stored merchant vectors may become stale. This will matter when we examine index rebuild time.” **Do:** Draw one transaction vector, several merchant vectors and nearest neighbor.

## B | SLIDE 11 (2 min) — Contrastive learning

**Say:** “The paper’s contrastive loss is one minus positive cosine similarity, plus a hinge penalty when a negative candidate’s similarity exceeds a margin of 0.5. Positive examples pull the transaction and true merchant together. Hard negatives force the model to distinguish confusable names. The authors choose negative merchants with high Jaccard overlap, greater than 0.75 but below 1. This is more informative than always comparing with an obviously unrelated merchant.” **Do:** Walk through positive similarity .8, negative .7: loss .2 + .2 = .4. **Clarify:** Example values are illustrative.

## B | SLIDE 12 (2 min) — Decoder-only

**Say:** “Instead of embedding and searching directly, the decoder treats the noisy descriptor as a translation problem. It generates a canonical merchant name token by token, then searches the merchant directory lexically. That second step matters: a fluent generated name is not necessarily a valid database entity. The custom decoder uses about 1.7 million parameters, while the comparison Llama 3 has 8 billion. The paper does not disclose every implementation detail needed to rebuild the exact decoder.” **Do:** Reveal `FAM` -> `Family` -> `Express` -> merchant ID.

## B | SLIDE 13 (2 min) — Training objective

**Say:** “The model learns by minimizing token-level cross entropy. At each position, it assigns probabilities over vocabulary items; the loss penalizes low probability on the correct next token. Under teacher forcing, the correct previous token is provided during training. At inference the model must condition on its own earlier predictions, creating possible error propagation. The 500-token vocabulary reduces the size of each output distribution, but also changes sequence length.” **Do:** Show a 4-token example with correct-token probabilities.

## B | SLIDE 14 (2 min) — Encoder-decoder

**Say:** “An encoder-decoder first processes the whole noisy descriptor and then uses a decoder to generate the merchant name. The paper compares Flan-T5 against a small custom encoder-decoder. The authors report a faster custom encoder-decoder than custom decoder-only, but slightly worse accuracy on the Rawcleansed slice. They hypothesize the encoding stage may discard information; that explanation is plausible but not isolated by a controlled causal experiment.” **Do:** Compare arrows with decoder-only.

## B | SLIDE 15 (2 min) — 3 by 3 matrix

**Say:** “The study is a nine-configuration comparison, not nine unrelated architectures. The three pretrained baselines are SBERT, Llama 3 and Flan-T5; each is tested out of the box and fine-tuned, and each family has a custom model. An end-to-end comparison is valuable operationally, but it mixes architecture, tokenizer, training regime and retrieval method. We should remember this when interpreting causal claims.” **Do:** Fill 3x3 matrix.

## B | SLIDE 16 (2 min) — Four cohorts

**Say:** “Rulebased data has a seen-merchant test set; ESD_RD also uses seen merchants; ESD_ZS uses unseen merchant identities; Rawcleansed consists of 2,541 manually labeled difficult transactions. The last set is especially important because it represents the previously unresolved cases. Zero-shot here means unseen merchants, not that the model received no task-specific training. Also, merchant candidate filtering by ZIP is part of the system.” **Do:** Draw four boxes, mark seen/unseen and sample sizes.

## B | SLIDE 17 (2 min) — Weighted accuracy

**Say:** “Accuracy is the share of transactions matched to the correct merchant ID. Their weighted score is 0.63 times Rulebased accuracy, plus 0.085 times each ESD subset, plus 0.20 times Rawcleansed accuracy. Those weights represent traffic composition, not test-set sample proportions. For the custom decoder, rounded component scores .66, .95, .91 and .72 produce about .718, close to the more precise reported 72.07%. Rounding explains why the arithmetic does not exactly match.” **Do:** Calculate the weighted sum live.

## B | SLIDE 18 (2 min) — Headline finding

**Say:** “Fine-tuned Llama 3 reports 72.89% weighted accuracy. The custom 1.7M-parameter decoder reports 72.07%. Llama 3 is slightly more accurate, so the title must not be interpreted as a universal accuracy win. The extraordinary result is near-parity with roughly 4,600 times fewer parameters, and a much better fit to the latency and cost constraints. The paper does not provide confidence intervals, so we should not over-interpret a small gap.” **Do:** Side-by-side plot; footnote Fig. 2.

## C | SLIDE 19 (2 min) — Latency and cost

**Say:** “Table 2 reports 735 milliseconds per transaction for Llama 3, versus 95.02 milliseconds for the custom decoder. That is roughly 7.7 times faster. Reported inference cost is $191 versus $19.43 per million, around 9.8 times lower. These are the authors' AWS pricing estimates and measurement setup, not universal cloud prices. The custom model sits close to the 100-millisecond limit, so production engineers would still want tail-latency and end-to-end measurements.” **Do:** Mark 100ms boundary.

## C | SLIDE 20 (2 min) — Ablations

**Say:** “Figure 3 varies tokenizer and vocabulary. Figure 4 varies width and depth. The authors find small vocabularies and small-to-medium generative models work well for this noisy narrow domain. This is a counterexample to a simplistic bigger-is-always-better story. But because multiple design factors vary, the figures support task-specific tuning, not a universal inversion of scaling laws.” **Do:** Zoom to V=500 and width 128–256.

## C | SLIDE 21 (2 min) — Index rebuild

**Say:** “A bi-encoder stores merchant vectors generated by the current model. Update the encoder and you need to recompute embeddings. The paper reports an 80-hour index time for its custom encoder, versus 6.5 minutes for the generative pipelines' lexical merchant index. The latter does not depend on the generator's weights. That is a major operational consideration. Note a reporting inconsistency: Table 2 lists 7.62ms custom encoder inference, while Table 3 lists 11.62ms.” **Do:** Show 80h versus 6.5m.

## C | SLIDE 22 (2 min) — Why decoder wins the deployment decision

**Say:** “On the difficult Rawcleansed slice, the custom decoder scores 72%, the encoder-decoder 66%, and encoder-only 52%. The chosen model is not the fastest. It is the best-performing of these custom options on the previously unresolved traffic, while meeting the stated inference threshold. This is constrained optimization: solve the marginal business problem, not the abstract leaderboard.” **Do:** Compare Rawcleansed bars.

## C | SLIDE 23 (2 min) — Demo introduction

**Say:** “Now we reproduce the *logic*, not the proprietary Chase model. Our dataset is synthetic. Our working local baseline is character n-gram TF-IDF plus ZIP-filtered retrieval; the browser simulator illustrates the complete cascade. We will label paper results and our results separately. Enter a messy descriptor and watch each stage. First, what would a regex rule recognize?” **Do:** Type example, run normalization.

## C | SLIDE 24 (3 min) — Competing methods

**Say:** “The rule baseline works when a known alias or pattern matches. Character n-gram retrieval converts overlapping character fragments into weighted features and ranks candidate names. It is not a Transformer; we use it because it is a transparent, laptop-friendly baseline. Look at the top three candidates and compare with and without ZIP filtering. If the methods disagree, that is useful evidence about failure modes. We should not force our tiny dataset to make one model win.” **Do:** Toggle method and ZIP. **Ask:** “Which candidate would you trust?”

## C | SLIDE 25 (3 min) — Abstention and risk

**Say:** “Even a high-ranked candidate can be wrong. Our acceptance policy checks a score and lexical similarity threshold; when the scores fail, the system displays the original transaction instead of a potentially false merchant. Move the sliders upward: coverage should fall or stay constant. This creates a precision-versus-coverage tradeoff. The illustrative slider values are not the bank's unpublished production thresholds. Also, retrieval similarity is not automatically calibrated probability.” **Do:** Trigger a wrong/ambiguous case; raise threshold; show fallback.

## A | SLIDE 26 (2 min) — Deployment and impact

**Say:** “The bank keeps the old 63% rule stage and 17% ESD stage, and routes the remaining 20% through the new model and verification gates. The paper reports coverage rising from 80% to 94% and estimated annual call-center savings of $13.2 million. Be precise: the 14-percentage-point gain is not the same as 14% relative growth, and coverage is not automatically accuracy. The paper does not disclose the exact thresholding and impact attribution methodology.” **Do:** Animate 80 -> 94 bar.

## A | SLIDE 27 (3 min) — Scientific critique

**Say:** “First, the baseline comparison is end-to-end, not a clean causal test of architecture: the encoder uses dense retrieval, while generators use lexical lookup. Second, the bank's data are private, so we cannot independently replicate the performance, and the paper does not report confidence intervals. Third, a 95ms average-like measurement near a 100ms bound leaves open tail-latency questions. Fourth, a 72% Rawcleansed accuracy figure does not tell us the precision among accepted predictions after gates. Fifth, the cost saving is an estimate, not a randomized causal impact study. These limitations do not erase the operational insight; they tell us how to evaluate it responsibly.” **Do:** Evidence-versus-open-question table.

## A / OPTIONAL D | SLIDE 28 (3 min) — Extensions and closing

**Say:** “We propose three testable improvements. First, a two-stage lexical retrieval plus cross-encoder reranker, to isolate whether the bi-encoder baseline is the limiting factor. Second, calibrated selective prediction with an explicit cost of false matches versus abstentions. Third, extra structured metadata such as merchant category, geography and transaction context, subject to privacy constraints. The larger lesson is that model risk management starts at problem definition. The right model is the smallest system that meets the accuracy, latency, reliability, governance and cost requirements for the actual task. Our closing question: if a system can abstain, should we optimize top-1 accuracy, or the expected cost of its decisions?” **Do:** Invite two questions; if time runs short, leave the final question on screen.

---

# Rehearsal notes and adversarial Q&A

**'Did the tiny model beat Llama 3?'** Not on headline weighted accuracy: 72.07% vs 72.89%. It wins operationally on speed/cost and meets the stated latency bound.  
**'Why no real JPMorgan replication?'** Data, labels, weights, detailed model implementation and deployment thresholds are private. Our demo reproduces mechanisms on synthetic data and is labeled accordingly.  
**'What does zero-shot mean?'** Unseen merchant identities in the ESD_ZS test set, not necessarily zero-shot prompting.  
**'Is 94% coverage safe?'** Not enough information is published to infer precision after filtering.  
**'Is confidence calibrated?'** The paper does not establish calibration; our threshold experiment is an extension.  
**'Why not train a tiny Transformer live?'** Training in front of the audience is slow and unreliable; we demonstrate saved measured outputs and the inference pipeline, with optional offline training as a stretch goal.  
**'Why not use fraud labels?'** The target is merchant identity, not a fraud classification target.  
**'What is the best future experiment?'** Matched retrieval architecture, held-out merchant and time splits, multiple seeds, selective-risk curves, and p95/p99 latency.
