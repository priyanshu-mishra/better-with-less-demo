import { EmptyModule, Mark, Metric, ProvenanceTag, SceneFrame } from '@/design';
import { Dumbbell, LogRuler, type DumbbellRow, type RulerMark } from '@/design/charts';
import { ms, paperMeta, paperPct, paperProprietary, paperRows, params, times, usd } from '@/data';
import type { SceneProps, Table2Model } from '@/types';

/**
 * Act 1, scene 3: the paper's headline result (table_2_speed_cost & table_3_proprietary).
 * Step 0: size-accuracy Dumbbell on log params axis per family.
 * Step 1: LogRuler of latency against the 100 ms budget.
 * Step 2: takeaway + honest note that fine-tuned Llama-3 8B is 0.8 pp more accurate.
 */
export default function Headline({ step, mode }: SceneProps) {
  const present = mode === 'present';
  const rows = paperRows();
  const propT3 = paperProprietary();
  const slaMs = paperMeta()?.production_scale.latency_sla_ms ?? 100;

  const byId = (id: string): Table2Model | undefined => rows?.find((r) => r.id === id);
  const llama = byId('llama3_ft');
  const writer = byId('prop_decoder');
  const flan = byId('flan_t5_ft');
  const translator = byId('prop_encdec');
  const sbert = byId('sbert_ootb');
  const matcher = byId('prop_encoder');
  const t3Matcher = propT3?.find((r) => r.model === 'Encoder-Only');

  const ready = !!(rows && llama && writer && flan && translator && sbert && matcher);

  const leads = [
    'across all three families, the tiny specialist shrinks parameter count by orders of magnitude while holding accuracy.',
    `on latency, only the tiny specialists stay inside the ${slaMs} ms production budget.`,
    'comparable accuracy at a fraction of the size, latency and cost.',
  ];

  const dumbbellRows: DumbbellRow[] = ready
    ? [
        {
          id: 'decoder',
          label: 'decoder-only',
          a: writer.params_m,
          b: llama.params_m,
          aModel: 'prop_decoder',
          bModel: 'llama3_ft',
          aLabel: `${params(writer.params_m)} · ${paperPct(writer.weighted_acc, 2)}`,
          bLabel: `${params(llama.params_m)} · ${paperPct(llama.weighted_acc, 2)}`,
          gapLabel: times(llama.params_m, writer.params_m),
        },
        {
          id: 'encdec',
          label: 'encoder-decoder',
          a: translator.params_m,
          b: flan.params_m,
          aModel: 'prop_encdec',
          bModel: 'flan_t5_ft',
          aLabel: `${params(translator.params_m)} · ${paperPct(translator.weighted_acc, 2)}`,
          bLabel: `${params(flan.params_m)} · ${paperPct(flan.weighted_acc, 2)}`,
          gapLabel: times(flan.params_m, translator.params_m),
        },
        {
          id: 'encoder',
          label: 'encoder-only',
          a: matcher.params_m,
          b: sbert.params_m,
          aModel: 'prop_encoder',
          bModel: 'sbert_ootb',
          aLabel: `${params(matcher.params_m)} · ${paperPct(matcher.weighted_acc, 2)}`,
          bLabel: `${params(sbert.params_m)} · ${paperPct(sbert.weighted_acc, 2)}`,
        },
      ]
    : [];

  const rulerMarks: RulerMark[] = ready
    ? [
        { id: sbert.id, label: 'sbert 22.7m', value: sbert.infer_ms, modelId: sbert.id },
        { id: matcher.id, label: 'the matcher', value: matcher.infer_ms, modelId: matcher.id },
        { id: translator.id, label: 'the translator', value: translator.infer_ms, modelId: translator.id },
        { id: writer.id, label: 'the writer', value: writer.infer_ms, modelId: writer.id },
        { id: flan.id, label: 'flan-t5 220m', value: flan.infer_ms, modelId: flan.id },
        { id: llama.id, label: 'llama-3 8b', value: llama.infer_ms, modelId: llama.id },
      ]
    : [];

  const accDiff = ready ? llama.weighted_acc - writer.weighted_acc : 0;

  return (
    <SceneFrame
      lead={leads[Math.min(step, 2)]}
      phd={
        rows ? (
          <div className="flex flex-col gap-m3">
            <div>
              <p className="mb-m2">
                table 2: training and inference cost per 1M transactions, plus per-transaction latency on AWS g4dn GPUs:
              </p>
              <div tabIndex={0} role="region" aria-label="table 2 training and inference cost per 1M transactions" className="overflow-x-auto">
                <table className="w-full border-collapse border-2 border-ink text-left text-body">
                  <thead>
                    <tr className="border-b-2 border-ink bg-ink text-paper">
                      <th className="label px-m2 py-m1">model</th>
                      <th className="label px-m2 py-m1 text-right">params</th>
                      <th className="label px-m2 py-m1 text-right">weighted acc</th>
                      <th className="label px-m2 py-m1 text-right">train $/1M</th>
                      <th className="label px-m2 py-m1 text-right">infer ms</th>
                      <th className="label px-m2 py-m1 text-right">infer $/1M</th>
                      <th className="label px-m2 py-m1 text-center">sla</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.id} className="border-b-2 border-ink last:border-b-0">
                        <td className="px-m2 py-m1 font-semibold">{r.model}</td>
                        <td className="px-m2 py-m1 text-right tabular-nums">{params(r.params_m)}</td>
                        <td className="px-m2 py-m1 text-right tabular-nums">{paperPct(r.weighted_acc, 2)}</td>
                        <td className="px-m2 py-m1 text-right tabular-nums">{usd(r.train_cost_per_1m)}</td>
                        <td className="px-m2 py-m1 text-right tabular-nums">{ms(r.infer_ms)}</td>
                        <td className="px-m2 py-m1 text-right tabular-nums">{usd(r.infer_cost_per_1m)}</td>
                        <td className="px-m2 py-m1 text-center">
                          <span className="inline-flex justify-center">
                            <Mark ok={r.meets_sla} size={24} />
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            {matcher && t3Matcher && (
              <p className="border-l-4 border-ink pl-m2 text-body">
                <span className="label mr-m1 text-ink">within-paper discrepancy</span>
                Encoder-Only: {params(matcher.params_m)} / {ms(matcher.infer_ms)} (Table 2) vs {params(t3Matcher.params_m)} /{' '}
                {ms(t3Matcher.infer_ms)} (Table 3).
              </p>
            )}
          </div>
        ) : (
          <EmptyModule label="paper cost table" reason="table_2_speed_cost missing" />
        )
      }
    >
      {!ready ? (
        <EmptyModule label="paper headline numbers" reason="paper_data.json is missing table_2_speed_cost rows" className="flex-1" />
      ) : step === 0 ? (
        <div className="flex flex-1 flex-col justify-center gap-m4">
          <Dumbbell
            rows={dumbbellRows}
            log
            si
            domain={[1, 10000]}
            labelWidth={present ? 220 : 160}
            rowHeight={present ? 84 : 72}
            axisLabel="parameters, millions"
            summary={`Parameter size and weighted accuracy by family. Decoder-only: The Writer ${params(writer.params_m)} at ${paperPct(writer.weighted_acc, 2)} vs Llama-3 ${params(llama.params_m)} at ${paperPct(llama.weighted_acc, 2)}. Encoder-decoder: The Translator ${params(translator.params_m)} at ${paperPct(translator.weighted_acc, 2)} vs Flan-T5 ${params(flan.params_m)} at ${paperPct(flan.weighted_acc, 2)}. Encoder-only: The Matcher ${params(matcher.params_m)} at ${paperPct(matcher.weighted_acc, 2)} vs SBERT ${params(sbert.params_m)} at ${paperPct(sbert.weighted_acc, 2)}.`}
          />
          <div className="grid grid-cols-1 gap-m2 border-t-2 border-ink pt-m2 @q-m/scene:grid-cols-3">
            {[
              { family: 'decoder-only', small: writer, big: llama },
              { family: 'encoder-decoder', small: translator, big: flan },
              { family: 'encoder-only', small: matcher, big: sbert },
            ].map(({ family, small, big }) => {
              const delta = small.weighted_acc - big.weighted_acc;
              return (
                <div key={family} className="flex items-baseline justify-between gap-m2 border-2 border-ink px-m2 py-m1">
                  <span className="label text-muted">{family}</span>
                  <span className="text-body font-semibold tabular-nums">
                    {delta >= 0 ? `+${delta.toFixed(2)}` : delta.toFixed(2)} pp
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      ) : step === 1 ? (
        <div className="flex flex-1 flex-col justify-center gap-m6">
          <LogRuler
            marks={rulerMarks}
            domain={[1, 1000]}
            sla={slaMs}
            slaLabel={`${slaMs} ms budget`}
            labelPx={present ? 18 : 14}
            summary={`Paper inference latency per transaction on a log scale against the ${slaMs} ms budget. Llama-3 8B ${ms(llama.infer_ms)} (fails SLA), Flan-T5 220M ${ms(flan.infer_ms)} (fails SLA), The Writer ${ms(writer.infer_ms)} (passes SLA), The Translator ${ms(translator.infer_ms)} (passes SLA), The Matcher ${ms(matcher.infer_ms)} (passes SLA), SBERT 22.7M ${ms(sbert.infer_ms)} (passes SLA).`}
          />
          <div className="grid grid-cols-1 gap-m4 @q-m/scene:grid-cols-2">
            <div className="flex items-center justify-between gap-m3 border-2 border-ink px-m3 py-m2">
              <div className="min-w-0">
                <p className="label text-llm-ink">llama-3 8b (fine-tuned)</p>
                <p className="figure tabular-nums">{ms(llama.infer_ms)}</p>
                <p className="text-body text-fail-ink">
                  {times(llama.infer_ms, slaMs)} over the {slaMs} ms budget
                </p>
              </div>
              <Mark ok={llama.meets_sla} size={48} />
            </div>
            <div className="flex items-center justify-between gap-m3 border-2 border-ink bg-writer px-m3 py-m2 text-navy">
              <div className="min-w-0">
                <p className="label text-navy">the writer ({params(writer.params_m)})</p>
                <p className="figure tabular-nums text-navy">{ms(writer.infer_ms)}</p>
                <p className="text-body font-semibold text-navy">
                  inside budget · {times(llama.infer_ms, writer.infer_ms)} faster
                </p>
              </div>
              <Mark ok={writer.meets_sla} size={48} />
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-1 flex-col justify-center gap-m6">
          <div className="grid grid-cols-1 gap-m4 @q-m/scene:grid-cols-3">
            <div className="border-t-2 border-ink pt-m3">
              <Metric
                value={times(llama.params_m, writer.params_m)}
                label={`smaller (${params(llama.params_m)} → ${params(writer.params_m)})`}
                prov="paper"
                large
              />
            </div>
            <div className="border-t-2 border-ink pt-m3">
              <Metric
                value={times(llama.infer_ms, writer.infer_ms)}
                label={`faster (${ms(llama.infer_ms)} → ${ms(writer.infer_ms)})`}
                prov="paper"
                large
              />
            </div>
            <div className="border-t-2 border-ink pt-m3">
              <Metric
                value={times(llama.infer_cost_per_1m, writer.infer_cost_per_1m)}
                label={`cheaper to run (${usd(llama.infer_cost_per_1m)} → ${usd(writer.infer_cost_per_1m)} / 1M)`}
                prov="paper"
                large
              />
            </div>
          </div>
          <div className="flex flex-col gap-m1 border-t-2 border-ink pt-m2">
            <div className="flex flex-wrap items-center justify-between gap-m2">
              <span className="label text-ink">honest note on accuracy</span>
              <ProvenanceTag prov="paper" />
            </div>
            <p className="max-w-[60ch] text-lead text-ink">
              the paper's fine-tuned Llama-3 8B is{' '}
              <span className="font-semibold tabular-nums">{accDiff.toFixed(1)} points</span> more accurate (
              <span className="tabular-nums">{paperPct(llama.weighted_acc, 2)}</span> vs{' '}
              <span className="tabular-nums">{paperPct(writer.weighted_acc, 2)}</span>) · but at{' '}
              <span className="tabular-nums">{ms(llama.infer_ms)}</span> it misses the {slaMs} ms budget and costs{' '}
              <span className="tabular-nums">{times(llama.train_cost_per_1m, writer.train_cost_per_1m)}</span> more to train.
            </p>
          </div>
        </div>
      )}
    </SceneFrame>
  );
}
