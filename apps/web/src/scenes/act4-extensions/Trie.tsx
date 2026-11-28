import { useEffect, useMemo, useState } from 'react';
import { EmptyModule, Mark, MathBlock, ModelMark, ProvenanceTag, SceneFrame, Segmented, Slider } from '@/design';
import { DescriptorField } from '@/design/assembly';
import { BarChart, type BarDatum } from '@/design/charts';
import { Pictogram } from '@/design/pictograms';
import { isCorrect, ms, paperProprietary, pct, presetModel, rescoring, useBundle } from '@/data';
import type { SceneProps, TopTok } from '@/types';
import { displayRawText, featuredPresets, shortPresetLabel, showToken } from './local/attention';
import { norm } from './local/paths';

const shortMethodLabel = (id: string, fallback: string): string => {
  if (id === 'greedy_snap') return 'greedy + snap';
  if (id === 'greedy_trie') return 'greedy + trie';
  if (id === 'rescore') return 'zip rescoring';
  return fallback.toLowerCase();
};

const methodPattern = (id: string): 'outline' | 'solid' | 'hatch' => {
  if (id === 'greedy_snap') return 'outline';
  if (id === 'greedy_trie') return 'solid';
  return 'hatch';
};

function TokenCandidateList({ items, picked }: { items: Array<TopTok & { dead: boolean }>; picked: string }) {
  return (
    <ul className="m-0 flex list-none flex-col gap-[4px] p-0">
      {items.map((c, i) => {
        const chosen = !c.dead && c.token === picked;
        return (
          <li
            key={`${c.token}-${i}`}
            className={`grid grid-cols-[minmax(0,5.5rem)_minmax(0,1fr)_auto_auto] items-center gap-m2 border-2 px-m2 py-[2px] @q-s/scene:grid-cols-[minmax(0,7rem)_minmax(0,1fr)_auto_auto] ${
              c.dead ? 'border-dashed border-fail-ink bg-paper' : chosen ? 'border-ink bg-writer text-navy' : 'border-ink bg-paper'
            }`}
          >
            <span
              className={`truncate font-mono text-mono ${c.dead ? 'text-fail-ink line-through' : ''}`}
              title={showToken(c.token)}
            >
              {showToken(c.token)}
            </span>
            <span className="block h-[12px] w-full border-2 border-ink bg-paper" aria-hidden="true">
              <span
                className={`block h-full ${c.dead ? 'hatch' : 'bg-ink'}`}
                style={{ width: `${Math.max(2, Math.min(100, c.prob * 100))}%` }}
              />
            </span>
            <span className={`label tabular-nums ${c.dead ? 'text-fail-ink' : ''}`}>{pct(c.prob, 0)}</span>
            {c.dead ? (
              <span className="inline-flex items-center gap-[4px] label text-fail-ink" aria-label="masked to minus infinity">
                <Pictogram name="cross" size={24} decorative />
                <span>−∞</span>
              </span>
            ) : chosen ? (
              <span className="inline-flex items-center" aria-label="chosen token">
                <Pictogram name="check" size={24} decorative />
              </span>
            ) : (
              <span className="inline-block w-[24px]" aria-hidden="true" />
            )}
          </li>
        );
      })}
    </ul>
  );
}

export default function Trie({ step }: SceneProps) {
  const { traces } = useBundle();
  const presets = useMemo(
    () =>
      featuredPresets(traces.presets, (p) =>
        Boolean(p.models_trie?.some((m) => m.id === 'prop_decoder' && m.token_steps?.length)),
      ),
    [traces.presets],
  );
  const [pid, setPid] = useState<string>(() => presets.find((p) => p.id === 'quiz_blmgrb')?.id ?? presets[0]?.id ?? '');
  const [tokIdx, setTokIdx] = useState<number>(0);

  useEffect(() => {
    setTokIdx(0);
  }, [pid]);

  const preset = presets.find((p) => p.id === pid) ?? presets[0];
  const evalData = rescoring();

  if (!preset) {
    return (
      <SceneFrame>
        <EmptyModule label="zip-trie traces missing" reason="no preset with models_trie token steps was found in precomputed_traces.json" className="flex-1" />
      </SceneFrame>
    );
  }

  const rawText = displayRawText(preset);
  const baseTrace = presetModel(preset.id, 'prop_decoder', 'base');
  const trieTrace = presetModel(preset.id, 'prop_decoder', 'trie');
  const tokenSteps = trieTrace?.token_steps ?? [];
  const safeIdx = Math.min(tokIdx, Math.max(0, tokenSteps.length - 1));
  const curStep = tokenSteps[safeIdx];
  const vocab = paperProprietary()?.find((t) => t.model === 'Decoder-Only')?.vocab_size ?? '?';

  const baseOk = isCorrect(baseTrace, preset);
  const trieOk = isCorrect(trieTrace, preset);

  const keptTokens = new Set((curStep?.top5 ?? []).filter((c) => !c.masked).map((c) => c.token));
  const beforeMask = curStep
    ? (curStep.unconstrained_top5 ?? curStep.top5).map((c) => ({
        ...c,
        dead: curStep.unconstrained_top5 ? !keptTokens.has(c.token) : !!c.masked,
      }))
    : [];
  const afterMask = curStep ? curStep.top5.map((c) => ({ ...c, dead: !!c.masked })) : [];

  const methods = evalData?.methods ?? [];
  const bestWeighted = methods.length ? methods.reduce((a, b) => (b.weighted_acc > a.weighted_acc ? b : a)) : undefined;
  const fastest = methods.length ? methods.reduce((a, b) => (b.infer_ms_p50 < a.infer_ms_p50 ? b : a)) : undefined;

  const leadText =
    step === 0
      ? `beyond Ding et al. (2025)'s post-hoc BM25 snap, our ZIP-trie masks The Writer at every step so it can only spell merchants in ZIP ${preset.zip_code}.`
      : step === 1
        ? curStep?.allowed_count != null
          ? `step ${safeIdx + 1} of ${tokenSteps.length}: only ${curStep.allowed_count} of ${vocab} BPE pieces are legal in ZIP ${preset.zip_code}; the rest are masked.`
          : `step ${safeIdx + 1} of ${tokenSteps.length}: illegal tokens are masked to −∞ before softmax.`
        : bestWeighted && fastest
          ? `full-split ablation: ${shortMethodLabel(bestWeighted.id, bestWeighted.name)} leads weighted accuracy (${pct(bestWeighted.weighted_acc)}) while ${shortMethodLabel(fastest.id, fastest.name)} stays fastest (${ms(fastest.infer_ms_p50)}) · showing the accuracy vs latency trade-off.`
          : 'decoding ablation across the four test splits.';

  const flips = evalData?.flips;
  const phdContent = (
    <div className="flex flex-col gap-m3">
      <MathBlock tex={String.raw`\begin{aligned}p_{\text{trie}}(v\mid y_{<t},x)&=\frac{\exp(z_{t,v})\,\mathbb{1}[v\in A_t]}{\sum_{u\in A_t}\exp(z_{t,u})}\\ A_t&=\mathrm{Next}(\mathrm{Trie}_{\mathrm{ZIP}},y_{<t})\end{aligned}`} />
      <p className="max-w-[74ch] text-body">
        the prefix trie is built from the BPE-${vocab} encodings of every merchant in that ZIP code
        {evalData?.meta?.avg_catalog_size != null ? ` (mean ${evalData.meta.avg_catalog_size} names per ZIP, max ${evalData.meta.max_catalog_size ?? '–'})` : ''}.
        out-of-catalogue hallucinations are impossible by construction, at the cost of never predicting a merchant missing from that ZIP.
      </p>
      {flips && (
        <p className="max-w-[74ch] text-body">
          <strong>flips on the full splits{evalData?.meta?.n_total ? ` (n = ${evalData.meta.n_total})` : ''}:</strong>{' '}
          against greedy+trie, whole-name rescoring fixes <strong className="tabular-nums">{flips.trie_wrong_rescore_right}</strong> receipts and breaks{' '}
          <strong className="tabular-nums">{flips.trie_right_rescore_wrong}</strong>
          {flips.snap_wrong_rescore_right != null && flips.snap_right_rescore_wrong != null
            ? ` (against greedy+snap: fixes ${flips.snap_wrong_rescore_right}, breaks ${flips.snap_right_rescore_wrong}).`
            : '.'}
        </p>
      )}
    </div>
  );

  const rawRows: BarDatum[] = methods.map((m) => ({
    id: m.id,
    label: shortMethodLabel(m.id, m.name),
    value: m.acc_raw,
    valueLabel: pct(m.acc_raw),
    color: 'writer',
    pattern: methodPattern(m.id),
  }));

  const weightedRows: BarDatum[] = methods.map((m) => ({
    id: m.id,
    label: shortMethodLabel(m.id, m.name),
    value: m.weighted_acc,
    valueLabel: pct(m.weighted_acc),
    color: 'writer',
    pattern: methodPattern(m.id),
  }));

  const latencyRows: BarDatum[] = methods.map((m) => ({
    id: m.id,
    label: shortMethodLabel(m.id, m.name),
    value: m.infer_ms_p50,
    valueLabel: ms(m.infer_ms_p50),
    color: 'extension',
    pattern: methodPattern(m.id),
  }));

  return (
    <SceneFrame lead={leadText} phd={phdContent}>
      <div className="flex min-h-0 flex-1 flex-col gap-m3">
        {/* Preset picker (steps 0 and 1) */}
        {step < 2 && (
          <div className="flex flex-wrap items-center justify-between gap-m2">
            <Segmented
              label="Pick a receipt for Zip-Trie decoding"
              value={preset.id}
              onChange={setPid}
              options={presets.map((p) => ({ value: p.id, label: shortPresetLabel(p) }))}
              className="flex-wrap"
            />
            <ModelMark modelId="prop_decoder" size="sm" showParams={false} />
          </div>
        )}

        {/* Step 0: The idea — ZIP + catalogue pictograms + without vs with trie */}
        {step === 0 && (
          <div className="flex min-h-0 flex-1 flex-col justify-center gap-m3">
            <div className="min-w-0 overflow-x-auto">
              <DescriptorField text={rawText} zip={preset.zip_code} size="md" showIntensity={false} />
            </div>
            <div className="grid grid-cols-1 gap-m3 @q-l/scene:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
              <div className="flex min-w-0 flex-col gap-m2 border-2 border-ink bg-paper p-m3">
                <div className="flex items-center gap-m2">
                  <Pictogram name="zip" size={32} decorative />
                  <Pictogram name="catalogue" size={32} decorative />
                  <h3 className="text-heading">only names in zip {preset.zip_code}</h3>
                </div>
                {preset.trie_rescore?.length ? (
                  <ul className="m-0 flex list-none flex-col gap-[6px] p-0" aria-label={`Catalogue names in ZIP ${preset.zip_code}`}>
                    {preset.trie_rescore.map((c) => {
                      const isTruth = norm(c.name) === norm(preset.ground_truth_name);
                      return (
                        <li
                          key={c.name}
                          className={`flex items-center justify-between gap-m2 border-2 px-m2 py-[6px] text-body ${
                            isTruth ? 'border-ink bg-writer text-navy font-semibold' : 'border-ink bg-paper'
                          }`}
                        >
                          <span className="min-w-0 break-words">{c.name}</span>
                          {isTruth && <span className="label shrink-0">truth</span>}
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <EmptyModule label="zip catalogue sample missing" reason="trie_rescore not exported for this preset" h={100} />
                )}
              </div>

              <div className="flex min-w-0 flex-col gap-m3">
                <div className="flex items-center justify-between gap-m3 border-2 border-ink bg-paper p-m3">
                  <div className="min-w-0">
                    <h3 className="text-heading">without trie (production)</h3>
                    <p className="mt-m1 break-words font-mono text-mono">{baseTrace?.predicted_name || '(nothing)'}</p>
                    <p className="mt-[4px] break-words text-body text-muted">
                      → {baseTrace?.matched_merchant_name ?? 'no match'}
                    </p>
                  </div>
                  <Mark ok={baseOk} size={48} label={baseOk ? 'Without trie: right' : 'Without trie: wrong'} />
                </div>

                <div className="flex items-center justify-between gap-m3 border-2 border-ink bg-paper p-m3">
                  <div className="min-w-0">
                    <h3 className="text-heading">with zip-trie</h3>
                    <p className="mt-m1 break-words font-mono text-mono">{trieTrace?.predicted_name || '(nothing)'}</p>
                    <p className="mt-[4px] break-words text-body text-muted">
                      → {trieTrace?.matched_merchant_name ?? 'no match'}
                    </p>
                  </div>
                  <Mark ok={trieOk} size={48} label={trieOk ? 'With Zip-Trie: right' : 'With Zip-Trie: wrong'} />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 1: Step-by-step decoding with allowed_count and unconstrained vs masked top5 */}
        {step === 1 && (
          curStep ? (
            <div className="flex min-h-0 flex-1 flex-col gap-m3">
              <div className="flex flex-col gap-m1 border-2 border-ink bg-paper p-m2">
                <div className="grid grid-cols-1 items-center gap-m3 @q-l/scene:grid-cols-[minmax(0,1fr)_auto]">
                  <Slider
                    label="decoding step"
                    min={0}
                    max={Math.max(0, tokenSteps.length - 1)}
                    step={1}
                    value={safeIdx}
                    onChange={setTokIdx}
                    format={(v) => `${v + 1} / ${tokenSteps.length}`}
                  />
                  <div className="flex items-center gap-m2">
                    <span className="label border-2 border-ink bg-extension px-m2 py-[6px] text-navy tabular-nums">
                      {curStep.allowed_count != null ? `${curStep.allowed_count} / ${vocab} legal` : 'masked'}
                    </span>
                    <ProvenanceTag prov="extension" />
                  </div>
                </div>
                <ol className="m-0 flex flex-wrap gap-[6px] list-none p-0" aria-label="Zip-Trie generated tokens">
                  {tokenSteps.map((s, i) => (
                    <li key={i}>
                      <button
                        type="button"
                        onClick={() => setTokIdx(i)}
                        aria-pressed={i === safeIdx}
                        className={`min-h-[32px] border-2 border-ink px-m1 py-[2px] font-mono text-mono transition-colors duration-d1 ease-programme ${
                          i === safeIdx ? 'bg-ink text-paper' : i < safeIdx ? 'bg-writer text-navy' : 'bg-paper text-ink hover:bg-sage hover:text-navy'
                        }`}
                      >
                        {showToken(s.token)}
                      </button>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="grid min-h-0 flex-1 grid-cols-1 gap-m3 @q-l/scene:grid-cols-2">
                <div className="border-2 border-ink bg-paper p-m2">
                  <h3 className="mb-m1 text-body font-semibold">before masking (unconstrained top 5)</h3>
                  <TokenCandidateList items={beforeMask} picked={curStep.token} />
                </div>
                <div className="border-2 border-ink bg-paper p-m2">
                  <h3 className="mb-m1 text-body font-semibold">after masking (renormalised)</h3>
                  <TokenCandidateList items={afterMask} picked={curStep.token} />
                </div>
              </div>
            </div>
          ) : (
            <EmptyModule label="trie token steps missing" reason={`no token_steps exported for ${preset.raw_text}`} className="flex-1" />
          )
        )}

        {/* Step 2: Decoding ablation BarChart from rescoring_eval.methods */}
        {step >= 2 && (
          methods.length > 0 ? (
            <div className="flex min-h-0 flex-1 flex-col justify-start gap-m2 pt-m1">
              <div className="grid grid-cols-1 gap-m2 @q-l/scene:grid-cols-2">
                <div className="min-w-0 border-2 border-ink bg-paper p-m2">
                  <div className="mb-m1 flex items-center justify-between gap-m2">
                    <h3 className="text-lead font-semibold">rawcleansed accuracy (hard 20%)</h3>
                    <ProvenanceTag prov="extension" />
                  </div>
                  <BarChart
                    rows={rawRows}
                    min={0}
                    max={1}
                    ticks={[0, 0.25, 0.5, 0.75, 1]}
                    tickFormat={(v) => `${Math.round(v * 100)}%`}
                    labelWidth={148}
                    valueWidth={84}
                    rowHeight={34}
                    summary="Rawcleansed accuracy of Writer decoding methods: greedy+snap, greedy+trie, and ZIP rescoring."
                  />
                </div>

                <div className="min-w-0 border-2 border-ink bg-paper p-m2">
                  <div className="mb-m1 flex items-center justify-between gap-m2">
                    <h3 className="text-lead font-semibold">weighted accuracy (all 4 splits)</h3>
                    <ProvenanceTag prov="extension" />
                  </div>
                  <BarChart
                    rows={weightedRows}
                    min={0}
                    max={1}
                    ticks={[0, 0.25, 0.5, 0.75, 1]}
                    tickFormat={(v) => `${Math.round(v * 100)}%`}
                    labelWidth={148}
                    valueWidth={84}
                    rowHeight={34}
                    summary="Weighted accuracy across all 4 test splits for greedy+snap, greedy+trie, and ZIP rescoring."
                  />
                </div>
              </div>

              <div className="min-w-0 border-2 border-ink bg-paper p-m2">
                <div className="mb-m1 flex flex-wrap items-center justify-between gap-m2">
                  <h3 className="text-lead font-semibold">median latency (p50 per receipt)</h3>
                  <div className="flex items-center gap-m1">
                    <ProvenanceTag prov="extension" />
                    <ProvenanceTag prov="synthetic" />
                  </div>
                </div>
                <BarChart
                  rows={latencyRows}
                  min={0}
                  max={Math.max(60, ...methods.map((m) => m.infer_ms_p50 * 1.15))}
                  ticks={[0, 20, 40, 60]}
                  tickFormat={(v) => `${v} ms`}
                  labelWidth={148}
                  valueWidth={96}
                  rowHeight={32}
                  summary="Median inference latency in milliseconds for greedy+snap, greedy+trie, and ZIP rescoring."
                />
              </div>
            </div>
          ) : (
            <EmptyModule label="rescoring ablation missing" reason="rescoring_eval.methods not found in precomputed_traces.json" className="flex-1" />
          )
        )}
      </div>
    </SceneFrame>
  );
}
