/** The programme index. Seeded from the v2 glossary; every figure quoted here is from shared/paper_data.json
 *  or the paper (paper_extracted.txt). Scene owners add terms through a PR note to integration, not here. */

export interface GlossaryEntry {
  term: string;
  plain: string;
  phd?: string;
  /** scene ids where the term matters */
  scenes: string[];
}

export const GLOSSARY: GlossaryEntry[] = [
  {
    term: 'POS descriptor',
    plain: 'The messy, truncated text on your bank statement, such as SQ * HM SP NTW P2FJOC4, sent by the card network.',
    phd: 'A fixed-width payload contaminated by payment-aggregator prefixes (SQ *, TST *), phonetic abbreviations and high-entropy alphanumeric receipt hashes.',
    scenes: ['open', 'problem', 'xray'],
  },
  {
    term: 'ESD (enhanced string distance)',
    plain: 'A fast spell-checker style matcher. It handles the traffic whose raw text is already close to a known merchant name.',
    phd: 'Normalised edit distance plus token overlap, split in the paper into ESD_RD (merchants seen in training) and ESD_ZS (unseen merchants).',
    scenes: ['problem', 'scoreboard'],
  },
  {
    term: 'Rawcleansed',
    plain: 'The hardest one in five transactions, which neither the rules nor string matching could solve. Answers had to be labelled by hand.',
    phd: 'The unmanaged complex tail of POS traffic: 20% weight, 2,541 annotated test rows, none seen in training. The Writer reaches 72% there, lifting coverage from 80% to 94%.',
    scenes: ['problem', 'headline', 'scoreboard'],
  },
  {
    term: 'Weighted accuracy',
    plain: 'One score that follows real bank traffic: how often each kind of transaction actually occurs decides how much it counts.',
    phd: 'Acc_w = 0.63·Acc_Rule + 0.085·Acc_ERD + 0.085·Acc_EZS + 0.20·Acc_Raw, dominated by the rulebased split.',
    scenes: ['headline', 'scoreboard', 'showdown'],
  },
  {
    term: 'The Writer (decoder-only)',
    plain: 'Reads the receipt, then writes the merchant name one piece at a time. The production winner in the paper.',
    phd: 'Autoregressive decoder trained on raw-to-canonical pairs, with a domain tokenizer. Output is checked against a ZIP-scoped catalogue.',
    scenes: ['architectures', 'xray', 'attention'],
  },
  {
    term: 'The Translator (encoder-decoder)',
    plain: 'Reads the whole receipt first, then translates it into a merchant name.',
    phd: 'Bidirectional encoder over the descriptor with a cross-attending decoder that writes the canonical name.',
    scenes: ['architectures', 'xray'],
  },
  {
    term: 'The Matcher (encoder-only)',
    plain: 'Turns the receipt into a point on a map and picks the nearest merchant point.',
    phd: 'Bi-encoder retrieval: nearest canonical-name embedding in the catalogue index.',
    scenes: ['architectures', 'xray', 'embedding'],
  },
  {
    term: 'Domain tokenizer',
    plain: 'A tiny dictionary of word pieces built for bank receipts, instead of a general English dictionary.',
    phd: 'Byte-pair encoding trained on the POS corpus at a small vocabulary. The paper finds a small vocabulary beats larger ones here (Fig. 3).',
    scenes: ['architectures', 'open'],
  },
  {
    term: 'Scaling-law inversion',
    plain: 'Unlike general chat models, making these models wider or deeper made them worse, because they began memorising random receipt codes.',
    phd: 'Non-monotonic capacity curves (Fig. 4): accuracy peaks near width 128 and falls toward 1024.',
    scenes: ['headline'],
  },
  {
    term: 'Re-indexing tax',
    plain: 'The Matcher must re-encode the whole merchant directory every time the model changes: 80 hours, against 6.5 minutes for the other two.',
    phd: 'Embedding drift in bi-encoders invalidates the entire vector index on retraining. A lexical ZIP-BM25 index stays valid.',
    scenes: ['architectures', 'showdown'],
  },
  {
    term: 'Dual safety gate',
    plain: 'Two locks. The model must be confident, and the match must agree with the ZIP code. Otherwise the bank shows the safe raw text.',
    phd: 'Selective prediction: enrich iff P_model(y|x) ≥ τ_conf and Sim(ŷ, m_zip) ≥ τ_sim. Controls false enrichment under asymmetric UX risk.',
    scenes: ['gate'],
  },
  {
    term: 'ZIP-scoped trie',
    plain: 'Restricts The Writer so it can only spell merchants that actually exist in that receipt’s ZIP code.',
    phd: 'Constrained decoding: logits z_t[v] = −∞ for every token v outside ValidNext(Trie_ZIP, y_<t), so out-of-catalogue output is impossible.',
    scenes: ['trie'],
  },
  {
    term: '100 ms SLA',
    plain: 'Real-time payment enrichment has to finish in under a tenth of a second for tens of millions of swipes a day.',
    phd: 'A hard tail-latency budget. The paper’s fine-tuned Llama-3 8B (735 ms) and Flan-T5 220M (284.7 ms) miss it.',
    scenes: ['headline', 'showdown'],
  },
  {
    term: 'Attention',
    plain: 'A heat map of where the model looks in the receipt while it writes each piece of the merchant name.',
    phd: 'Softmax(QKᵀ/√d_k) weights from each generated position to the source positions, averaged over heads and the last two layers.',
    scenes: ['attention'],
  },
  {
    term: 'Cross-encoder reranker',
    plain: 'A small model that reads the receipt and one candidate merchant together and scores the pair. We run it on a search engine’s top five.',
    phd: 'Bidirectional encoder over [CLS] raw [SEP] candidate with a scalar relevance head. No vector index to rebuild when weights change.',
    scenes: ['rerank'],
  },
  {
    term: 'Embedding space',
    plain: 'A map where every text becomes a point; similar texts land close together. A messy receipt can land next to the wrong merchant.',
    phd: 'Two-dimensional PCA projection of the Matcher’s embeddings. Retrieval uses the full space, not the projection.',
    scenes: ['embedding'],
  },
  {
    term: 'Small general LLM',
    plain: 'A 0.5-billion-parameter general chat model (Qwen2.5-0.5B), used as our own, runnable stand-in for the paper’s large LLMs.',
    phd: 'Compared three ways: zero-shot, few-shot, and LoRA fine-tuned on the same train split as the specialists.',
    scenes: ['showdown'],
  },
  {
    term: 'Synthetic data',
    plain: 'Real bank descriptors are confidential, so our merchant directory and receipt noise are generated. Every such number is labelled.',
    phd: 'A 5,000-merchant registry and a POS-noise engine at the “realistic” difficulty, seeded for reproducibility.',
    scenes: ['build', 'limits'],
  },
];
