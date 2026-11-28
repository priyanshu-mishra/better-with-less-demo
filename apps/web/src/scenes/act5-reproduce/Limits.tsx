import { useState, type ReactNode } from 'react';
import {
  CREDITS_LINE,
  PAPER_AFFILIATION,
  PAPER_AUTHORS,
  PAPER_TITLE,
  businessMetrics,
  getEval,
  int,
  llmMeta,
  ms,
  paperMeta,
  paperPct,
  paperProprietary,
  paperRows,
  params,
  pct,
  times,
  usd,
  useBundle,
} from '@/data';
import { Glyph, ProvenanceTag, SceneFrame } from '@/design';
import type { PictogramName } from '@/design/pictograms';
import type { Prov, SceneProps } from '@/types';

interface LimitItem {
  id: string;
  glyph: PictogramName;
  prov: Prov[];
  title: string;
  body: ReactNode;
}

function LimitsList() {
  const { traces } = useBundle();
  const catalogSize = traces.meta.catalog_size;
  const biz = businessMetrics();
  const rows = paperRows();
  const prop = paperProprietary();

  const llama = rows?.find((r) => r.id === 'llama3_ft');
  const t2Matcher = rows?.find((r) => r.id === 'prop_encoder');
  const t3Matcher = prop?.find((r) => r.model === 'Encoder-Only');
  const pWriter = prop?.find((r) => r.model === 'Decoder-Only');
  const pTranslator = prop?.find((r) => r.model === 'Encoder-Decoder');

  const writer = getEval('prop_decoder');
  const translator = getEval('prop_encdec');
  const lora = getEval('small_llm_lora');

  const translatorAhead = !!(writer && translator && translator.acc_raw > writer.acc_raw);
  const loraAhead = !!(writer && lora && lora.acc_raw > writer.acc_raw);

  const sampleN = Number(llmMeta()?.note.match(/n\s*=\s*(\d+)/)?.[1]) || undefined;
  const se = (p: number, n: number) => Math.sqrt((p * (1 - p)) / n);

  const items: LimitItem[] = [
    {
      id: 'synthetic',
      glyph: 'lock',
      prov: ['live', 'synthetic'],
      title: 'synthetic data, not JPMorgan’s',
      body: (
        <>
          Real bank descriptors are confidential. Our {catalogSize ? int(catalogSize) : '5,000'}-merchant registry and POS-noise engine are synthetic.
        </>
      ),
    },
    {
      id: 'llama-not-gpt4',
      glyph: 'llm',
      prov: ['paper'],
      title: `the paper’s "large" model was Llama-3 ${llama ? params(llama.params_m) : '8B'}, not GPT-4`,
      body: 'Closed frontier APIs were excluded for bank data privacy and latency budget.',
    },
    ...(sampleN && writer
      ? [
          {
            id: 'sample',
            glyph: 'flask' as PictogramName,
            prov: ['live', 'synthetic'] as Prov[],
            title: `one seed, ${int(sampleN)} rows per split`,
            body: `One training seed, no repeats. At ${int(sampleN)} rows an accuracy near ${pct(writer.acc_raw, 0)} carries about ±${(se(writer.acc_raw, sampleN) * 100).toFixed(1)} points of standard error, so gaps under that are noise.`,
          },
        ]
      : []),
    {
      id: 'one-bank',
      glyph: 'catalogue',
      prov: ['paper'],
      title: 'one bank and one task',
      body: 'Results cover US card-transaction merchant normalisation at one institution, not general-purpose language tasks.',
    },
    {
      id: 'estimate',
      glyph: 'balance',
      prov: ['paper'],
      title: `${biz ? usd(biz.after.annual_savings_usd, true) : '$13.2M'}/yr is the authors’ estimate`,
      body: 'Reported by Ding et al. from call-centre inquiry reductions; not an audited external figure.',
    },
    {
      id: 'deviations',
      glyph: 'flask',
      prov: ['live', 'synthetic'],
      title: 'our replication deviates in two places',
      body: (
        <>
          {translatorAhead && translator && writer ? (
            <>
              Our Translator ({pct(translator.acc_raw)}) beats our Writer ({pct(writer.acc_raw)}) on Rawcleansed
              {pWriter && pTranslator ? ` (paper: Writer ${pct(pWriter.acc_raw, 0)} > Translator ${pct(pTranslator.acc_raw, 0)})` : ''}.
            </>
          ) : (
            'Our Translator and Writer sit within noise on Rawcleansed.'
          )}
          {loraAhead && lora && writer && (
            <>
              {' '}Our LoRA-tuned Qwen2.5-0.5B ({pct(lora.acc_raw)}) also beats our Writer ({pct(writer.acc_raw)}) on accuracy.
            </>
          )}
        </>
      ),
    },
    {
      id: 'discrepancy',
      glyph: 'paper',
      prov: ['paper'],
      title: 'within-paper Matcher discrepancy',
      body: (
        <>
          Table 2 reports The Matcher at {t2Matcher ? `${params(t2Matcher.params_m)} / ${ms(t2Matcher.infer_ms)}` : '11.3M / 7.62 ms'}, while Table 3 reports{' '}
          {t3Matcher ? `${params(t3Matcher.params_m)} / ${ms(t3Matcher.infer_ms)}` : '11.03M / 11.62 ms'}.
        </>
      ),
    },
  ];

  return (
    <ul className="grid min-h-0 flex-1 grid-cols-1 gap-m2 @q-l/scene:grid-cols-2 @q-xl/scene:grid-cols-3 @q-xl/scene:auto-rows-fr">
      {items.map((item) => (
        <li key={item.id} className="flex items-start gap-m2 border-2 border-ink p-m2 present:py-m1">
          <div className="grid h-m6 w-m6 shrink-0 place-items-center border-2 border-ink text-ink">
            <Glyph name={item.glyph} size={24} />
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
            <div className="flex flex-wrap items-center justify-between gap-m1">
              <h3 className="text-body font-semibold leading-tight text-ink">{item.title}</h3>
              <span className="flex items-center gap-[4px]">
                {item.prov.map((p) => (
                  <ProvenanceTag key={p} prov={p} />
                ))}
              </span>
            </div>
            <p className="text-[19px] leading-snug text-ink-muted">{item.body}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

function CreditsClose() {
  const pm = paperMeta();
  const arxiv = pm?.arxiv_id ?? 'arXiv:2509.25803v1';
  const writer = getEval('prop_decoder');
  const translator = getEval('prop_encdec');
  const lora = getEval('small_llm_lora');
  const qwenParams = lora?.params_m ?? llmMeta()?.params_m;
  const llama = paperRows()?.find((r) => r.id === 'llama3_ft');

  const insights = [
    {
      num: '01',
      label: 'size & cost',
      text: `Compact ${translator ? params(translator.params_m) : '1.5M'}–${writer ? params(writer.params_m) : '1.7M'} specialists match or approach ${
        writer && qwenParams ? times(qwenParams, writer.params_m) : '≈290×'
      }–${writer && llama ? times(llama.params_m, writer.params_m) : '≈4,700×'} larger LLMs at a fraction of size and operating cost.`,
    },
    {
      num: '02',
      label: 'safety & grounding',
      text: 'ZIP-scoped directory snapping plus dual confidence and similarity gating turn noisy generations into production-safe enrichments.',
    },
    {
      num: '03',
      label: 'the real trade-off',
      text: 'Fine-tuned LLMs can edge ahead on raw accuracy, making the real deployment decision latency, memory, and operating cost.',
    },
  ];

  return (
    <div className="flex min-h-0 flex-1 flex-col justify-between gap-m2">
      <div className="grid grid-cols-1 gap-m2 @q-l/scene:grid-cols-2">
        <section className="flex flex-col gap-m1 border-2 border-ink p-m2">
          <p className="label text-muted">replication &amp; analysis</p>
          <p className="text-lead font-semibold leading-snug text-ink">{CREDITS_LINE}</p>
          <p className="text-[19px] leading-snug text-ink-muted">
            Independent PyTorch replication, working demo, and empirical analysis derived from Ding et al. (2025).
          </p>
        </section>

        <section className="flex flex-col gap-m1 border-2 border-ink p-m2">
          <div className="flex items-center justify-between gap-m2">
            <p className="label text-muted">original paper</p>
            <ProvenanceTag prov="paper" />
          </div>
          <p className="text-[20px] font-semibold leading-snug text-ink">{PAPER_TITLE}</p>
          <p className="text-[18px] leading-snug text-ink-muted">{PAPER_AUTHORS.join(', ')}</p>
          <p className="label text-muted">
            {PAPER_AFFILIATION} · {pm?.venue_year ?? 2025} · <span className="font-mono text-[16px] present:text-[18px]">{arxiv}</span>
          </p>
        </section>
      </div>

      <section className="flex flex-col gap-m1 border-2 border-ink p-m2">
        <div className="flex items-center justify-between gap-m2">
          <p className="label text-ink">key insights &amp; implications</p>
          <span className="flex items-center gap-m1">
            <ProvenanceTag prov="live" />
            <ProvenanceTag prov="paper" />
          </span>
        </div>
        <ol className="grid grid-cols-1 divide-y-2 divide-ink border-t-2 border-ink pt-m1 @q-l/scene:grid-cols-3 @q-l/scene:divide-x-2 @q-l/scene:divide-y-0">
          {insights.map((ins) => (
            <li key={ins.num} className="flex flex-col gap-[4px] py-m1 first:pt-0 last:pb-0 @q-l/scene:px-m2 @q-l/scene:py-0 @q-l/scene:first:pl-0 @q-l/scene:last:pr-0">
              <span className="label text-muted">
                {ins.label}
              </span>
              <p className="text-[18px] leading-snug text-ink">{ins.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <div className="flex items-end justify-between border-t-2 border-ink pt-m2">
        <p className="text-title lowercase text-ink">thank you · questions</p>
        <Glyph name="balance" size={48} />
      </div>
    </div>
  );
}

function SkepticPhd() {
  const rows = paperRows();
  const prop = paperProprietary();
  const pWriter = prop?.find((r) => r.model === 'Decoder-Only');
  const pTranslator = prop?.find((r) => r.model === 'Encoder-Decoder');
  const t2Matcher = rows?.find((r) => r.id === 'prop_encoder');
  const t3Matcher = prop?.find((r) => r.model === 'Encoder-Only');
  const sbert = rows?.find((r) => r.id === 'sbert_ootb');

  const critiques = [
    {
      id: 'rule_paradox',
      title: 'The headline metric is dominated by the easy split',
      body: `Table 3: The Writer reaches ${pWriter ? pct(pWriter.acc_erd, 0) : '95%'} on ESD_RD and ${pWriter ? pct(pWriter.acc_ezs, 0) : '91%'} on ESD_ZS, but ${pWriter ? pct(pWriter.acc_rule, 0) : '66%'} on Rulebased, which carries weight 0.63 in weighted accuracy, even though regexes already bypass it in production.`,
      fix: 'Report production-conditioned metrics (Rawcleansed accuracy, selective precision at fixed coverage).',
    },
    {
      id: 'tail_latency',
      title: `${pWriter ? ms(pWriter.infer_ms) : '95.0 ms'} leaves ~5 ms headroom, with no tail latencies`,
      body: 'Autoregressive latency grows with output length. With a mean near 95 ms, p95/p99 under production contention likely cross 100 ms, and gate thresholds rely on uncalibrated softmax probabilities.',
      fix: 'Publish p50/p95/p99, test INT8 quantisation or speculative decoding, and calibrate thresholds (split-conformal risk control).',
    },
    {
      id: 'missing_baseline',
      title: 'No ZIP-BM25 + cross-encoder baseline',
      body: 'The paper contrasts a bi-encoder (dense ANN, 80 h re-index) with generation + BM25, skipping retrieve-then-rerank with a tiny cross-encoder (no index drift, one parallel forward pass).',
      fix: 'Evaluate retrieve-then-rerank on the same splits and hardware (implemented in Act 4 on synthetic data).',
    },
    {
      id: 'sbert_drop',
      title: `Fine-tuning SBERT made it worse (${sbert?.ft_delta ?? -4} pt), unexplained`,
      body: `Llama-3 gains 9 points and Flan-T5 gains 13, yet SBERT drops from ${sbert ? paperPct(sbert.weighted_acc, 2) : '54.63%'} OOTB with no ablation of negative hardness, temperature, or tokenizer mismatch.`,
      fix: 'Ablate hard ZIP-local negatives and MultipleNegativesRankingLoss before ruling out pretrained bi-encoders.',
    },
    {
      id: 'replicability',
      title: 'Private data and a Table 2 / Table 3 mismatch',
      body: `No synthetic benchmark is released. The Matcher is ${t2Matcher ? `${params(t2Matcher.params_m)} / ${ms(t2Matcher.infer_ms)}` : '11.3M / 7.62 ms'} in Table 2 but ${t3Matcher ? `${params(t3Matcher.params_m)} / ${ms(t3Matcher.infer_ms)}` : '11.03M / 11.62 ms'} in Table 3.`,
      fix: 'Release a synthetic POS benchmark (this studio) and reconcile the reported checkpoints.',
    },
  ];

  const qa = [
    {
      q: 'Why not distil Llama-3 8B into the 1.72M Writer?',
      a: 'Vocabularies differ (128K vs 500), so it requires sequence-level rather than logit-level distillation, focused on the Rawcleansed tail.',
    },
    {
      q: 'How does ZIP-BM25 handle online merchants like Google Ads?',
      a: 'Card-not-present transactions usually carry a headquarters or processor ZIP (Table 1); production falls back to a national e-commerce index when local recall is empty.',
    },
    {
      q: 'Why did The Matcher need ~11M params while The Writer needed 1.72M?',
      a: 'A bi-encoder compresses 7.8M merchant identities into one vector (D=512). A decoder only learns local denoising rules over subwords (D=128).',
    },
    {
      q: 'The Translator is 3.6× faster in the paper. Why deploy The Writer?',
      a: `Regex and ESD absorb 80% of traffic, so the model serves the hard 20% tail where The Writer beats The Translator (${pWriter ? pct(pWriter.acc_raw, 0) : '72%'} vs ${pTranslator ? pct(pTranslator.acc_raw, 0) : '66%'}).`,
    },
    {
      q: 'Does this mean scaling laws are wrong?',
      a: 'No. Scaling laws assume open-domain, high-entropy text. On ~25-character noisy receipts, extra width memorises random hashes and shifts the optimum downward.',
    },
  ];

  const [openCrit, setOpenCrit] = useState<string | null>(critiques[0].id);
  const [openQa, setOpenQa] = useState<number | null>(null);

  return (
    <div className="flex flex-col gap-m3">
      <div className="flex flex-col gap-m1">
        <p className="label text-muted">skeptic review · five methodological critiques</p>
        <div className="flex flex-col divide-y-2 divide-ink border-2 border-ink">
          {critiques.map((c, i) => {
            const on = openCrit === c.id;
            return (
              <div key={c.id}>
                <button
                  type="button"
                  aria-expanded={on}
                  onClick={() => setOpenCrit(on ? null : c.id)}
                  className="flex w-full items-center gap-m2 p-m2 text-left transition-colors duration-d1 hover:bg-sage hover:text-navy"
                >
                  <span className="label tabular-nums text-muted">0{i + 1}</span>
                  <span className="flex-1 text-body font-semibold text-ink">{c.title}</span>
                  <span className="label text-muted">{on ? 'hide' : 'open'}</span>
                </button>
                {on && (
                  <div className="flex flex-col gap-m1 border-t-2 border-ink/20 px-m3 py-m2">
                    <p className="text-body text-ink">{c.body}</p>
                    <p className="text-body text-ink-muted">
                      <span className="font-semibold text-ink">Fix: </span>
                      {c.fix}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-m1">
        <p className="label text-muted">questions the room will ask</p>
        <div className="grid grid-cols-1 gap-m2 @q-l/scene:grid-cols-2">
          {qa.map((x, i) => {
            const on = openQa === i;
            return (
              <button
                key={x.q}
                type="button"
                aria-expanded={on}
                onClick={() => setOpenQa(on ? null : i)}
                className="flex flex-col gap-m1 border-2 border-ink p-m2 text-left transition-colors duration-d1 hover:bg-sage hover:text-navy"
              >
                <span className="text-body font-semibold text-ink">{x.q}</span>
                {on && <span className="text-body text-ink-muted">{x.a}</span>}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function Limits({ step }: SceneProps) {
  const leads: ReactNode[] = [
    'What is synthetic, what the paper did not test, and where our numbers differ.',
    'Key takeaways, replication credits, and full citation.',
  ];

  return (
    <SceneFrame lead={leads[Math.min(step, leads.length - 1)]} phd={<SkepticPhd />}>
      {step === 0 ? <LimitsList /> : <CreditsClose />}
    </SceneFrame>
  );
}
