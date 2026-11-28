/** Presenter notes, one short paragraph per scene, in substance from 04_PRESENTER_SCRIPTS.md.
 *  Shown only in the notes window (press N in the presenter view, or open `?notes`). Never on the projected stage. */
export const NOTES: Record<string, string> = {
  open:
    'Slide 3 asked you to guess these. Now watch a 1.72M-parameter model read the same raw receipts, letter by letter, and name the merchant. Step through the four quiz receipts; each shows which characters the model leans on. Land the point: this is a real trained network, on a real laptop, running faster than the 100 ms production budget.',
  problem:
    'Frame the production constraint, not the model. Around 50 million card swipes a day, a 7.8M-entry merchant directory, and a hard 100 ms budget per transaction. The old cascade handles most traffic with rules and string distance; the roughly one-in-five that stays raw is the hard tail this paper targets. Bank data cannot be sent to external APIs, so size, speed and privacy matter as much as accuracy.',
  architectures:
    'Three ways to read a receipt, three names to keep: The Writer (decoder-only) generates the merchant name token by token. The Translator (encoder-decoder) reads the whole string, then writes. The Matcher (encoder-only) embeds the receipt and looks up the nearest merchant. Point out what each must trade: re-indexing for the Matcher, autoregressive latency for the Writer.',
  headline:
    'The paper headline, kept separate from our numbers: about 4,700 times smaller (1.72M against Llama-3 8B), accuracy within a point of the big model, and the only family that fits inside the 100 ms budget. Say the honest note out loud: the fine-tuned 8B model is slightly more accurate; the argument is cost, latency and control, not a free win.',
  build:
    'Real bank descriptors are confidential, so we built our own bank: a synthetic 5,000-merchant registry with a six-level noise engine that mimics point-of-sale mangling. Everything after this is measured on that data. Say plainly that it is synthetic and that our numbers are not the paper numbers.',
  xray:
    'One receipt, every reader. Pick a receipt, then step to reveal each model verbatim output, the snap to the directory, confidence and latency. Look for the disagreement: the Writer and the cross-encoder often agree, the string-distance and rule baselines fail on the same receipts. The last step marks the fastest correct reader and the most reliable one over all twelve.',
  scoreboard:
    'Our measured results next to the paper, never blended. Left: our six models plus the three Qwen variants on our synthetic benchmark. Right: the paper numbers on JPMorgan data. Step 2 flags our honest deviation: on the hard Rawcleansed split our Translator beats our Writer, the opposite of the paper.',
  showdown:
    'The comparison the paper never ran on small hardware: a general model with about 290 times the parameters, Qwen2.5-0.5B, zero-shot, few-shot and LoRA-fine-tuned against our 1.72M Writer. Untuned, it loses clearly. LoRA edges ahead on accuracy, mirroring the paper Llama-3 result, but at roughly 290 times the size. Be honest about latency: on our laptop the gap is small (about 56 ms against 44 ms), unlike the paper (735 against 95 ms), because ours is a 0.5B model, batch of one, no production load. End on the per-receipt view of the four quiz questions.',
  quiz:
    'Rematch. Run the four warm-up receipts again, this time with the room voting 1 to 4 before each reveal. After each answer show how the Writer three decoding paths and every other model scored, misses included. The summary shows the room against the models. Four receipts are a demo, not an evaluation.',
  attention:
    'Where the writer looks. Highlight which input characters the Writer attends to while generating each output token. Read the share the scene computes rather than claiming the model ignores noise: on Q2 only about half of its attention lands on BLMGRB, and it is visibly pulled towards GOOGLE, which is why it writes "google boomb". Treat attention as evidence, not proof: it is a view into the model, not an explanation of it.',
  trie:
    'The Writer can invent a plausible merchant that does not exist. A ZIP-trie restricts decoding to names that actually exist in that ZIP code. Compare greedy decoding with trie-constrained decoding on the same receipts; note the latency cost and where the constraint helps or hurts.',
  rerank:
    'The baseline the paper skipped: retrieve candidates with ZIP-scoped BM25, then rerank with a tiny cross-encoder. No index drift and no autoregressive generation. Show recall at five, then the reranked accuracy. This is our extension, on synthetic data, and it is clearly marked as such.',
  embedding:
    'The Matcher crowded map. Each merchant is a point in embedding space; a receipt lands near its merchant, and near look-alikes when the brand family is crowded. Use it to explain why re-indexing matters for the encoder-only approach.',
  stress:
    'Break it on purpose. Raise the noise level and watch each model degrade, including the Qwen variants where we have them. The point is graceful degradation: which reader loses accuracy first, and which never recovers. These are runs on our synthetic noise engine.',
  gate:
    'When to say I do not know. A dual gate on confidence and similarity decides whether to show a match or abstain. Drag the thresholds: coverage falls, selective precision rises. In production you would pick a point on this curve; here it is a demo on synthetic data.',
  notebook:
    'One notebook, one free GPU, everything you saw. The Colab notebook regenerates the data, trains the three models, evaluates, and writes the static trace bundle that powers this site. Show the two modes, lecture and full, and the make commands for local runs on Apple silicon or CUDA.',
  limits:
    'What we can and cannot claim. Synthetic data, not JPMorgan data. The paper large model was Llama-3 8B, not a frontier model. One bank and one task. The 13.2M per year figure is the authors estimate. The Matcher size and latency differ between the paper Table 2 and Table 3. Finish with the credits and the paper citation.',
};
