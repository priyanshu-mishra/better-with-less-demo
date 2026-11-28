import { useMemo, useState } from 'react';
import { EmptyModule, Mark, Metric, ModelMark, ProvenanceTag, SceneFrame, Segmented } from '@/design';
import { DescriptorField } from '@/design/assembly';
import { BarChart, type BarDatum } from '@/design/charts';
import { Pictogram } from '@/design/pictograms';
import { crossEncoderExample, getEval, modelInfo, ms, params, pct, useBundle } from '@/data';
import type { SceneProps } from '@/types';
import { displayRawText, featuredPresets, shortPresetLabel } from './local/attention';

const SPLIT_LABELS: Record<string, string> = {
  rulebased: 'Rulebased',
  esd_rd: 'ESD-RD',
  esd_zs: 'ESD-ZS',
  rawcleansed: 'Rawcleansed',
};

export default function Rerank({ step }: SceneProps) {
  const { traces } = useBundle();
  const presets = useMemo(
    () => featuredPresets(traces.presets, (p) => !!crossEncoderExample(p.id)?.bm25_top5?.length),
    [traces.presets],
  );
  const [pid, setPid] = useState<string>(() => presets.find((p) => p.id === 'quiz_nflx')?.id ?? presets[0]?.id ?? '');

  const preset = presets.find((p) => p.id === pid) ?? presets[0];
  const ex = preset ? crossEncoderExample(preset.id) : undefined;
  const ce = getEval('bm25_cross_encoder');
  const writer = getEval('prop_decoder');
  const matcher = getEval('prop_encoder');

  const bm25Sorted = useMemo(() => {
    if (!ex) return [];
    return [...ex.bm25_top5].sort((a, b) => b.bm25_score - a.bm25_score);
  }, [ex]);

  const bm25RankOf = useMemo(() => {
    const map = new Map<string, number>();
    bm25Sorted.forEach((c, i) => map.set(c.merchant_id, i + 1));
    return map;
  }, [bm25Sorted]);

  const ceSorted = useMemo(() => {
    if (!ex) return [];
    return [...ex.bm25_top5].sort((a, b) => b.ce_score - a.ce_score);
  }, [ex]);

  const maxBm25 = Math.max(1e-6, ...bm25Sorted.map((c) => c.bm25_score));
  const bm25Top1 = bm25Sorted[0];
  const bm25Top1Ok = !!preset && !!bm25Top1 && bm25Top1.merchant_id === preset.ground_truth_id;
  const ceWinner = ex?.bm25_top5.find((c) => c.merchant_id === ex.winner_id);
  const ceWinnerOk = !!preset && !!ceWinner && ceWinner.merchant_id === preset.ground_truth_id;

  const leadText =
    step === 0
      ? preset && bm25Top1
        ? `bm25 alone ranks ${bm25Top1.merchant_name} first: ${bm25Top1Ok ? 'right' : `wrong, truth is ${preset.ground_truth_name}`}.`
        : 'the baseline Ding et al. (2025) skipped · stage 1: ZIP-BM25 retrieves the top 5 lexical candidates in the transaction ZIP.'
      : step === 1
        ? preset && ceWinner
          ? `the cross-encoder puts ${ceWinner.merchant_name} first: ${ceWinnerOk ? 'right' : `wrong, truth is ${preset.ground_truth_name}`}.`
          : 'stage 2 (joint cross-attention): our tiny cross-encoder re-scores all 5 candidates in one parallel forward pass.'
        : ce && writer && matcher
          ? `retrieve-then-rerank vs the paper: BM25 recall@5 is ${pct(ce.bm25_recall_at5)} at ${ms(ce.infer_ms_p50)} with no dense re-index; rawcleansed accuracy reaches ${pct(ce.acc_raw)} vs ${pct(writer.acc_raw)} (Writer) and ${pct(matcher.acc_raw)} (Matcher).`
          : 'evaluation of the retrieve-then-rerank baseline against the paper models.';

  const recallBySplit = ce?.bm25_recall_at5_by_split;
  const phdContent = (
    <div className="flex flex-col gap-m3">
      <p className="max-w-[76ch] text-body">
        <strong>architecture:</strong> WordPiece-1000 vocabulary, 4-layer 128-d bidirectional encoder (
        {ce ? params(ce.params_m) : '–'} parameters) over{' '}
        <code className="font-mono">[CLS] raw [SEP] candidate [SEP]</code> with full token-level cross-attention and a scalar relevance head.
        all 5 ZIP-BM25 candidates are scored in one batched forward pass (p95 {ce ? ms(ce.infer_ms_p95) : '–'}, index build {ce ? `${ce.index_time_s.toFixed(2)} s` : '–'}).
      </p>
      {recallBySplit && (
        <div className="border-2 border-ink bg-paper p-m2">
          <div className="mb-m1 flex items-center justify-between gap-m2">
            <span className="label">stage-1 zip-bm25 recall@5 by split</span>
            <ProvenanceTag prov="extension" />
          </div>
          <dl className="m-0 grid grid-cols-2 gap-m2 @q-m/scene:grid-cols-4">
            {Object.entries(recallBySplit).map(([k, v]) => (
              <div key={k} className="border-2 border-ink px-m2 py-m1">
                <dt className="label text-muted">{SPLIT_LABELS[k] ?? k}</dt>
                <dd className="figure m-0 tabular-nums">{pct(v)}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  );

  const compareIds = ['prop_decoder', 'prop_encoder', 'bm25_cross_encoder'] as const;
  const compareRows = compareIds.map((id) => ({ id, row: getEval(id), info: modelInfo(id) }));

  const rawChartRows: BarDatum[] = compareRows.map(({ id, row, info }) => ({
    id,
    label: info.short,
    value: row?.acc_raw ?? 0,
    valueLabel: row ? pct(row.acc_raw) : undefined,
    modelId: id,
    pending: !row,
    pendingLabel: 'missing',
  }));

  const weightedChartRows: BarDatum[] = compareRows.map(({ id, row, info }) => ({
    id,
    label: info.short,
    value: row?.weighted_acc ?? 0,
    valueLabel: row ? pct(row.weighted_acc) : undefined,
    modelId: id,
    pending: !row,
    pendingLabel: 'missing',
  }));

  const latencyChartRows: BarDatum[] = compareRows.map(({ id, row, info }) => ({
    id,
    label: info.short,
    value: row?.infer_ms_p50 ?? 0,
    valueLabel: row ? ms(row.infer_ms_p50) : undefined,
    modelId: id,
    pending: !row,
    pendingLabel: 'missing',
  }));

  return (
    <SceneFrame lead={leadText} phd={phdContent}>
      <div className="flex min-h-0 flex-1 flex-col gap-m3">
        {/* Preset picker for steps 0 and 1 */}
        {step < 2 && presets.length > 0 && preset && (
          <div className="flex flex-wrap items-center justify-between gap-m2">
            <Segmented
              label="Pick a receipt for BM25 and cross-encoder reranking"
              value={preset.id}
              onChange={setPid}
              options={presets.map((p) => ({ value: p.id, label: shortPresetLabel(p) }))}
              className="flex-wrap"
            />
            <ModelMark modelId="bm25_cross_encoder" size="sm" paramsM={ce?.params_m} />
          </div>
        )}

        {/* Step 0: Stage 1 — ZIP-BM25 top-5 candidates */}
        {step === 0 && (
          preset && ex ? (
            <div className="flex min-h-0 flex-1 flex-col justify-center gap-m3">
              <div className="min-w-0 overflow-x-auto">
                <DescriptorField text={displayRawText(preset)} zip={preset.zip_code} size="md" showIntensity={false} />
              </div>
              <div className="min-w-0 border-2 border-ink bg-paper p-m2">
                <div className="mb-m1 flex flex-wrap items-center justify-between gap-m2">
                  <div className="flex items-center gap-m2">
                    <Pictogram name="rerank" size={32} decorative />
                    <h3 className="text-body font-semibold">stage 1 · zip-bm25 top {bm25Sorted.length} candidates</h3>
                  </div>
                  <ProvenanceTag prov="extension" />
                </div>
                <ol className="m-0 flex list-none flex-col gap-[4px] p-0" aria-label="ZIP-BM25 top candidates">
                  {bm25Sorted.map((c, idx) => {
                    const isTruth = c.merchant_id === preset.ground_truth_id;
                    const isTop1 = idx === 0;
                    return (
                      <li
                        key={c.merchant_id}
                        className={`grid grid-cols-[2rem_minmax(0,1fr)_auto_auto] items-center gap-m2 border-2 px-m2 py-[2px] @q-m/scene:grid-cols-[2.5rem_minmax(0,1.2fr)_minmax(0,1fr)_auto_auto] ${
                          isTop1 ? 'border-ink bg-sage text-navy' : 'border-ink bg-paper'
                        }`}
                      >
                        <span className="label tabular-nums">#{idx + 1}</span>
                        <div className="min-w-0">
                          <span className="block break-words text-body font-semibold">{c.merchant_name}</span>
                          {isTruth && <span className="label text-writer-ink">true merchant</span>}
                        </div>
                        <span className="hidden h-[18px] w-full border-2 border-ink bg-paper @q-m/scene:block" aria-hidden="true">
                          <span
                            className="block h-full bg-baseline"
                            style={{ width: `${Math.max(2, (c.bm25_score / maxBm25) * 100)}%` }}
                          />
                        </span>
                        <span className="label tabular-nums">{c.bm25_score.toFixed(2)}</span>
                        {isTop1 ? (
                          <Mark ok={isTruth} size={32} label={isTruth ? 'BM25 #1 is right' : 'BM25 #1 is wrong'} />
                        ) : (
                          <span className="inline-block w-[32px]" aria-hidden="true" />
                        )}
                      </li>
                    );
                  })}
                </ol>
              </div>
            </div>
          ) : (
            <EmptyModule label="cross-encoder examples missing" reason="no cross_encoder_examples found in precomputed_traces.json" className="flex-1" />
          )
        )}

        {/* Step 1: Stage 2 — Tiny cross-encoder re-scores the 5 candidates */}
        {step === 1 && (
          preset && ex ? (
            <div className="flex min-h-0 flex-1 flex-col justify-center gap-m3">
              <div className="min-w-0 overflow-x-auto">
                <DescriptorField text={displayRawText(preset)} zip={preset.zip_code} size="md" showIntensity={false} />
              </div>
              <div className="min-w-0 border-2 border-ink bg-paper p-m2">
                <div className="mb-m1 flex flex-wrap items-center justify-between gap-m2">
                  <h3 className="text-body font-semibold">stage 2 · bm25 vs tiny cross-encoder score</h3>
                  <ProvenanceTag prov="extension" />
                </div>
                <div className="mb-m1 grid grid-cols-[minmax(0,1fr)_auto_auto_auto] gap-m2 px-m2 @q-m/scene:grid-cols-[minmax(0,1.25fr)_minmax(0,0.9fr)_minmax(0,1fr)_auto]">
                  <span className="label text-muted">candidate (bm25 → ce)</span>
                  <span className="label text-right text-muted @q-m/scene:text-left">bm25</span>
                  <span className="label text-right text-muted @q-m/scene:text-left">cross-enc</span>
                  <span className="label text-muted">pick</span>
                </div>
                <ol className="m-0 flex list-none flex-col gap-[4px] p-0" aria-label="Cross-encoder re-ranked candidates">
                  {ceSorted.map((c, idx) => {
                    const isWin = c.merchant_id === ex.winner_id;
                    const isTruth = c.merchant_id === preset.ground_truth_id;
                    const oldRank = bm25RankOf.get(c.merchant_id) ?? idx + 1;
                    return (
                      <li
                        key={c.merchant_id}
                        className={`grid grid-cols-[minmax(0,1fr)_auto_auto_auto] items-center gap-m2 border-2 px-m2 py-[2px] @q-m/scene:grid-cols-[minmax(0,1.25fr)_minmax(0,0.9fr)_minmax(0,1fr)_auto] ${
                          isWin ? 'border-ink bg-extension text-navy' : 'border-ink bg-paper'
                        }`}
                      >
                        <div className="min-w-0">
                          <span className="block break-words text-body font-semibold">{c.merchant_name}</span>
                          <span className="label text-muted">
                            #{oldRank} → #{idx + 1}
                            {isTruth ? ' · true merchant' : ''}
                          </span>
                        </div>
                        <div className="flex items-center gap-m1">
                          <span className="hidden h-[16px] flex-1 border-2 border-ink bg-paper @q-m/scene:block" aria-hidden="true">
                            <span
                              className="block h-full bg-baseline"
                              style={{ width: `${Math.max(2, (c.bm25_score / maxBm25) * 100)}%` }}
                            />
                          </span>
                          <span className="label w-[3.2rem] text-right tabular-nums">{c.bm25_score.toFixed(2)}</span>
                        </div>
                        <div className="flex items-center gap-m1">
                          <span className="hidden h-[16px] flex-1 border-2 border-ink bg-paper @q-m/scene:block" aria-hidden="true">
                            <span
                              className="block h-full bg-ink"
                              style={{ width: `${Math.max(2, Math.min(100, c.ce_score * 100))}%` }}
                            />
                          </span>
                          <span className="label w-[3.2rem] text-right tabular-nums">{c.ce_score.toFixed(2)}</span>
                        </div>
                        {isWin ? (
                          <Mark ok={isTruth} size={32} label={isTruth ? 'Reranker pick: right' : 'Reranker pick: wrong'} />
                        ) : (
                          <span className="inline-block w-[32px]" aria-hidden="true" />
                        )}
                      </li>
                    );
                  })}
                </ol>
              </div>
            </div>
          ) : (
            <EmptyModule label="cross-encoder examples missing" reason="no cross_encoder_examples found in precomputed_traces.json" className="flex-1" />
          )
        )}

        {/* Step 2: Eval row bm25_cross_encoder compared alongside Writer and Matcher */}
        {step >= 2 && (
          ce ? (
            <div className="flex min-h-0 flex-1 flex-col justify-start gap-m2 pt-m1">
              <div className="grid grid-cols-1 gap-m2 border-2 border-ink bg-paper p-m2 @q-m/scene:grid-cols-3">
                <Metric value={pct(ce.bm25_recall_at5)} prov="extension" label="stage-1 bm25 recall@5" />
                <Metric value={params(ce.params_m)} prov="extension" label="cross-encoder parameters" />
                <Metric value={ms(ce.infer_ms_p50)} prov="extension" label="median latency · no dense re-index" />
              </div>

              <div className="grid grid-cols-1 gap-m2 @q-l/scene:grid-cols-3">
                <div className="min-w-0 border-2 border-ink bg-paper p-m2">
                  <div className="mb-m1 flex items-center justify-between gap-m1">
                    <h3 className="text-lead font-semibold">rawcleansed (hard 20%)</h3>
                    <ProvenanceTag prov="live" />
                  </div>
                  <BarChart
                    rows={rawChartRows}
                    min={0}
                    max={1}
                    ticks={[0, 0.5, 1]}
                    tickFormat={(v) => `${Math.round(v * 100)}%`}
                    labelWidth={144}
                    valueWidth={76}
                    rowHeight={38}
                    summary="Rawcleansed accuracy of The Writer, The Matcher, and BM25 plus tiny cross-encoder."
                  />
                </div>

                <div className="min-w-0 border-2 border-ink bg-paper p-m2">
                  <div className="mb-m1 flex items-center justify-between gap-m1">
                    <h3 className="text-lead font-semibold">weighted accuracy</h3>
                    <ProvenanceTag prov="live" />
                  </div>
                  <BarChart
                    rows={weightedChartRows}
                    min={0}
                    max={1}
                    ticks={[0, 0.5, 1]}
                    tickFormat={(v) => `${Math.round(v * 100)}%`}
                    labelWidth={144}
                    valueWidth={76}
                    rowHeight={38}
                    summary="Weighted accuracy of The Writer, The Matcher, and BM25 plus tiny cross-encoder."
                  />
                </div>

                <div className="min-w-0 border-2 border-ink bg-paper p-m2">
                  <div className="mb-m1 flex items-center justify-between gap-m1">
                    <h3 className="text-lead font-semibold">p50 latency</h3>
                    <ProvenanceTag prov="synthetic" />
                  </div>
                  <BarChart
                    rows={latencyChartRows}
                    min={0}
                    max={Math.max(50, ...compareRows.map((r) => (r.row?.infer_ms_p50 ?? 0) * 1.15))}
                    ticks={[0, 25, 50]}
                    tickFormat={(v) => `${v} ms`}
                    labelWidth={144}
                    valueWidth={84}
                    rowHeight={38}
                    summary="Median inference latency in milliseconds of The Writer, The Matcher, and BM25 plus tiny cross-encoder."
                  />
                </div>
              </div>
            </div>
          ) : (
            <EmptyModule label="bm25_cross_encoder eval missing" reason="eval_metrics row bm25_cross_encoder not found in precomputed_traces.json" className="flex-1" />
          )
        )}
      </div>
    </SceneFrame>
  );
}
