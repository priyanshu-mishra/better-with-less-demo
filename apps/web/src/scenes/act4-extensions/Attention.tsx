import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { EmptyModule, Mark, MathBlock, ModelMark, ProvenanceTag, SceneFrame, Segmented } from '@/design';
import { DescriptorField, LeaderLines, alignTokens, cellsFromAttention, type LeaderLink } from '@/design/assembly';
import { HeatGrid, useWidth } from '@/design/charts';
import { Pictogram } from '@/design/pictograms';
import { isCorrect, pct, presetModel, useBundle } from '@/data';
import type { SceneProps } from '@/types';
import { computeStemBreakdown, displayRawText, featuredPresets, noiseTagsForPreset, shortPresetLabel, showToken } from './local/attention';

const MIN_LINK_WEIGHT = 0.08;
/** one track per generated piece: its single strongest source */
const MAX_LINKS_PER_GEN = 1;
const LEADER_H = 84;
const LANE_STEP = 12;

export default function Attention({ step, theme }: SceneProps) {
  const { traces, paper } = useBundle();
  const presets = useMemo(() => featuredPresets(traces.presets, (p) => !!p.attention?.src_tokens?.length && !!p.attention?.gen_tokens?.length), [traces.presets]);

  const [pid, setPid] = useState<string>(() => presets.find((p) => p.id === 'quiz_blmgrb')?.id ?? presets[0]?.id ?? '');
  const [layerKey, setLayerKey] = useState<string>('avg');
  const [headKey, setHeadKey] = useState<string>('avg');
  const [pinnedGen, setPinnedGen] = useState<number | null>(null);
  const [gridSel, setGridSel] = useState<{ r: number; c: number } | null>({ r: 0, c: 0 });

  useEffect(() => {
    setPinnedGen(null);
    setGridSel({ r: 0, c: 0 });
  }, [pid]);

  const preset = presets.find((p) => p.id === pid) ?? presets[0];
  const attention = preset?.attention;
  const writerTrace = preset ? presetModel(preset.id, 'prop_decoder', 'base') : undefined;

  const activeMatrix = useMemo<number[][]>(() => {
    if (!attention) return [];
    if (headKey !== 'avg') {
      const h = Number(headKey);
      if (attention.heads_last[h]) return attention.heads_last[h];
    }
    if (layerKey !== 'avg') {
      const l = Number(layerKey);
      if (attention.layers[l]) return attention.layers[l];
    }
    return attention.layer_avg;
  }, [attention, layerKey, headKey]);

  const rawText = preset ? displayRawText(preset) : '';
  const tags = preset ? noiseTagsForPreset(preset, paper) : undefined;
  const focusGen = step === 2 ? (gridSel?.r ?? null) : pinnedGen;

  const activeAttention = useMemo(
    () => (attention ? { ...attention, layer_avg: activeMatrix } : undefined),
    [attention, activeMatrix],
  );

  const cells = useMemo(() => {
    if (!activeAttention || !rawText || step === 0) return undefined;
    return cellsFromAttention(rawText, activeAttention, focusGen != null ? { gen: focusGen } : undefined);
  }, [activeAttention, rawText, step, focusGen]);

  const breakdown = useMemo(() => {
    if (!attention || !activeMatrix.length) return null;
    return computeStemBreakdown(rawText, attention, activeMatrix, tags, focusGen);
  }, [rawText, attention, activeMatrix, tags, focusGen]);

  /* ---- Measure LeaderLines from DescriptorField cells to gen_tokens buttons (Step 1) ---- */
  const [stageRef, stageW] = useWidth<HTMLDivElement>(900);
  const fieldRef = useRef<HTMLDivElement>(null);
  const genRowRef = useRef<HTMLDivElement>(null);
  const [links, setLinks] = useState<LeaderLink[]>([]);
  const [leaderH, setLeaderH] = useState(LEADER_H);
  const [fontReady, setFontReady] = useState(0);

  useEffect(() => {
    let live = true;
    document.fonts?.ready.then(() => live && setFontReady((n) => n + 1));
    return () => {
      live = false;
    };
  }, []);

  useLayoutEffect(() => {
    if (step !== 1 || !attention || !activeMatrix.length) {
      setLinks([]);
      return;
    }
    const wrap = stageRef.current;
    const field = fieldRef.current;
    const genRow = genRowRef.current;
    if (!wrap || !field || !genRow) {
      setLinks([]);
      return;
    }
    if (field.querySelector('[data-stacked]')) {
      // a phone-width field wraps to two rows: lines would cross the second row, so the intensity bars carry the evidence
      setLinks([]);
      return;
    }
    const base = wrap.getBoundingClientRect();
    const sc = base.width / (wrap.offsetWidth || base.width) || 1; // the presenter stage scales with a CSS transform
    const spans = alignTokens(rawText, attention.src_tokens);
    const cellEl = (i: number) => field.querySelector<HTMLElement>(`[data-descriptor] [data-cell="${i}"]`);
    const genEls = [...genRow.querySelectorAll<HTMLElement>('[data-gen]')];
    const raw: Array<{ g: number; s: number; w: number; x1: number; x2: number; w1: number; w2: number }> = [];

    const gens = Math.min(activeMatrix.length, genEls.length);
    for (let g = 0; g < gens; g++) {
      if (pinnedGen != null && g !== pinnedGen) continue;
      const row = activeMatrix[g] ?? [];
      const ranked = row
        .map((w, s) => ({ w, s }))
        .filter((r) => r.w >= MIN_LINK_WEIGHT && spans[r.s])
        .sort((a, b) => b.w - a.w)
        .slice(0, pinnedGen != null ? 4 : MAX_LINKS_PER_GEN);
      const te = genEls[g].getBoundingClientRect();
      for (const r of ranked) {
        const sp = spans[r.s]!;
        const a = cellEl(sp.start)?.getBoundingClientRect();
        const b = cellEl(sp.end - 1)?.getBoundingClientRect();
        if (!a || !b) continue;
        raw.push({
          g,
          s: r.s,
          w: r.w,
          x1: ((a.left + b.right) / 2 - base.left) / sc,
          x2: (te.left + te.width / 2 - base.left) / sc,
          w1: (b.right - a.left) / sc,
          w2: te.width / sc,
        });
      }
    }
    const mx = Math.max(1e-9, ...raw.map((r) => r.w));
    const lh = Math.max(LEADER_H, 40 + raw.length * LANE_STEP);
    setLeaderH(lh);
    setLinks(raw.map((r) => ({ id: `${r.g}-${r.s}`, from: { x: r.x1, y: 0, w: r.w1 }, to: { x: r.x2, y: lh, w: r.w2 }, weight: r.w / mx })));
  }, [step, attention, activeMatrix, rawText, pinnedGen, stageW, fontReady, stageRef]);

  if (!preset || !attention) {
    return (
      <SceneFrame>
        <EmptyModule label="writer attention missing" reason="no preset with exported attention weights was found in precomputed_traces.json" className="flex-1" />
      </SceneFrame>
    );
  }

  const writerOk = isCorrect(writerTrace, preset);
  const viewLabel =
    headKey !== 'avg'
      ? `final layer · head ${Number(headKey) + 1}`
      : layerKey !== 'avg'
        ? `layer ${Number(layerKey) + 1} · head avg`
        : 'last-2 layers avg';

  // Computed claim line — NEVER asserts "looks at the merchant, not the noise" unless stemShare >= 0.65
  const claimLine = breakdown
    ? breakdown.mostlyStem
      ? `looks at the merchant, not the noise: ${pct(breakdown.stemShare, 0)} of attention lands on ${breakdown.stemLabel}, vs ${pct(breakdown.noiseShare, 0)} on ${breakdown.noiseLabel}.`
      : `only ${pct(breakdown.stemShare, 0)} of attention lands on ${breakdown.stemLabel}; ${pct(breakdown.noiseShare, 0)} lands on ${breakdown.noiseLabel}. attention is spread across the receipt, not locked to the stem.`
    : 'attention weights from the Writer over the receipt tokens.';

  const leadText =
    step === 0
      ? `the writer writes ${attention.gen_tokens.length} pieces for this receipt. ${theme === 'theatre' ? 'brighter' : 'darker'} underline, more attention.`
      : step === 1
        ? 'each line runs from a receipt cell to a piece the writer wrote.'
        : `every written piece against every receipt token (${viewLabel}).`;

  const phdContent = (
    <div className="flex flex-col gap-m3">
      <div className="flex flex-wrap items-center gap-m3">
        <div className="flex flex-wrap items-center gap-m2">
          <span className="label text-muted">layer</span>
          <Segmented
            label="Attention layer"
            value={headKey !== 'avg' ? 'avg' : layerKey}
            onChange={(v) => {
              setHeadKey('avg');
              setLayerKey(v);
            }}
            options={[
              { value: 'avg', label: 'last-2 avg' },
              ...attention.layers.map((_, i) => ({ value: String(i), label: `L${i + 1}` })),
            ]}
            className="flex-wrap"
          />
        </div>
        <div className="flex flex-wrap items-center gap-m2">
          <span className="label text-muted">final-layer head</span>
          <Segmented
            label="Final-layer attention head"
            value={headKey}
            onChange={(v) => {
              setHeadKey(v);
              if (v !== 'avg') setLayerKey('avg');
            }}
            options={[
              { value: 'avg', label: 'head avg' },
              ...attention.heads_last.map((_, i) => ({ value: String(i), label: `H${i + 1}` })),
            ]}
            className="flex-wrap"
          />
        </div>
      </div>
      <MathBlock tex={String.raw`\begin{aligned}\mathrm{Attn}(Q,K,V)&=\operatorname{softmax}\!\left(\frac{QK^{\top}}{\sqrt{d_k}}\right)V\\ a_{j,i}&=\frac{\bar\alpha_{j,i}}{\sum_{i'\in\mathrm{src}}\bar\alpha_{j,i'}}\end{aligned}`} />
      <p className="max-w-[74ch] text-body">
        causal decoder attention over previous generated tokens is excluded and the remaining weights are renormalised across source receipt tokens so each row sums to 1.
        the default view averages heads across the last two decoder layers (<code className="font-mono">layer_avg</code>).
      </p>
    </div>
  );

  const selectedVal = gridSel ? activeMatrix[gridSel.r]?.[gridSel.c] : undefined;

  return (
    <SceneFrame lead={leadText} phd={phdContent}>
      <div className="flex min-h-0 flex-1 flex-col gap-m3">
        {/* Preset picker + model badge */}
        <div className="flex flex-wrap items-center justify-between gap-m2">
          <Segmented
            label="Pick a receipt for attention"
            value={preset.id}
            onChange={setPid}
            options={presets.map((p) => ({ value: p.id, label: shortPresetLabel(p) }))}
            className="flex-wrap"
          />
          <div className="flex items-center gap-m2">
            <ModelMark modelId="prop_decoder" size="sm" showParams={false} />
            <span className="label border-2 border-ink bg-paper px-m1 py-[4px]">{viewLabel}</span>
          </div>
        </div>

        {/* Step 0: Raw descriptor + generated tokens */}
        {step === 0 && (
          <div className="flex flex-1 flex-col justify-center gap-m4">
            <div className="min-w-0 overflow-x-auto">
              <DescriptorField text={rawText} zip={preset.zip_code} size="hero" showIntensity={false} />
            </div>
            <div className="grid grid-cols-1 gap-m3 @q-l/scene:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
              <div className="min-w-0 border-2 border-ink bg-paper p-m3">
                <h3 className="text-heading">generated bpe pieces</h3>
                <ol className="mt-m2 flex flex-wrap gap-m1 list-none p-0" aria-label="Generated BPE tokens">
                  {attention.gen_tokens.map((tok, i) => (
                    <li key={i} className="border-2 border-ink bg-writer px-m2 py-[6px] font-mono text-mono text-navy">
                      {showToken(tok)}
                    </li>
                  ))}
                </ol>
              </div>
              <div className="flex min-w-0 items-center justify-between gap-m3 border-2 border-ink bg-paper p-m3">
                <div className="min-w-0">
                  <h3 className="text-heading">writer output</h3>
                  <p className="mt-m1 break-words font-mono text-mono">
                    {writerTrace?.predicted_name || '(nothing)'}
                  </p>
                  <p className="mt-[4px] break-words text-body text-muted">
                    → {writerTrace?.matched_merchant_name ?? 'no match'} (truth: {preset.ground_truth_name})
                  </p>
                </div>
                <Mark ok={writerOk} size={48} label={writerOk ? 'The Writer matched correctly' : 'The Writer missed'} />
              </div>
            </div>
          </div>
        )}

        {/* Step 1: Descriptor intensities + LeaderLines + computed stem vs noise breakdown */}
        {step === 1 && (
          <div className="flex min-h-0 flex-1 flex-col gap-m3">
            <div ref={stageRef} className="min-w-0 overflow-x-auto border-2 border-ink bg-paper p-m3">
              <DescriptorField ref={fieldRef} text={rawText} zip={preset.zip_code} cells={cells} size="md" model="prop_decoder" showIntensity />
              <div className="w-full" style={{ height: leaderH }}>
                {links.length > 0 && <LeaderLines links={links} width={Math.max(200, stageW - 48)} height={leaderH} progress={1} weightScale={0.85} />}
              </div>
              <div ref={genRowRef} className="flex flex-wrap items-center gap-m1" role="group" aria-label="Generated tokens, click to focus attention">
                {attention.gen_tokens.map((tok, i) => {
                  const active = pinnedGen === i;
                  return (
                    <button
                      key={i}
                      type="button"
                      data-gen={i}
                      aria-pressed={active}
                      onClick={() => setPinnedGen((cur) => (cur === i ? null : i))}
                      className={`min-h-[44px] border-2 border-ink px-m2 py-[6px] font-mono text-mono transition-colors duration-d1 ease-programme ${
                        active ? 'bg-ink text-paper' : 'bg-paper text-ink hover:bg-sage hover:text-navy'
                      }`}
                    >
                      {showToken(tok)}
                    </button>
                  );
                })}
                {pinnedGen != null && (
                  <button
                    type="button"
                    onClick={() => setPinnedGen(null)}
                    className="label ml-auto min-h-[44px] border-2 border-ink bg-paper px-m2 py-[6px] hover:bg-sage hover:text-navy"
                  >
                    show all pieces
                  </button>
                )}
              </div>
            </div>

            {breakdown && (
              <div className="grid grid-cols-1 gap-m3 @q-l/scene:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
                <div className="flex items-start gap-m2 border-2 border-ink bg-paper p-m3">
                  <Pictogram name="eye" size={32} decorative className="mt-[2px] shrink-0" />
                  <div className="min-w-0">
                    <h3 className="text-heading">
                      {breakdown.mostlyStem ? 'looks at the merchant, not the noise' : 'attention is split across stem and noise'}
                    </h3>
                    <p className="mt-m1 text-body">{claimLine}</p>
                  </div>
                </div>
                <div className="flex flex-col justify-center gap-m2 border-2 border-ink bg-paper p-m3">
                  <div className="flex items-center justify-between gap-m2">
                    <span className="label">stem vs noise share</span>
                    <ProvenanceTag prov="extension" />
                  </div>
                  <div className="flex h-[32px] w-full border-2 border-ink" role="img" aria-label={`Stem ${pct(breakdown.stemShare, 0)}, noise ${pct(breakdown.noiseShare, 0)}`}>
                    <div className="h-full bg-writer" style={{ width: `${breakdown.stemShare * 100}%` }} />
                    <div className="hatch h-full flex-1 border-l-2 border-ink" />
                  </div>
                  <div className="flex flex-wrap justify-between gap-m2 text-body">
                    <span>
                      <strong className="tabular-nums">{pct(breakdown.stemShare, 0)}</strong> on <code className="font-mono">{breakdown.stemLabel}</code>
                    </span>
                    <span className="text-muted">
                      <strong className="tabular-nums">{pct(breakdown.noiseShare, 0)}</strong> on {breakdown.noiseLabel}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Step 2: Token-by-token heatmap inspection */}
        {step >= 2 && (
          <div className="grid min-h-0 flex-1 grid-cols-1 gap-m3 @q-l/scene:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
            <div
              tabIndex={0}
              role="region"
              aria-label="token-by-token attention heatmap"
              className="min-w-0 overflow-x-auto border-2 border-ink bg-paper p-m3"
            >
              <div className="mb-m2 flex flex-wrap items-center justify-between gap-m2">
                <h3 className="text-heading">token-by-token attention</h3>
                <span className="label text-muted">rows = generated · cols = receipt</span>
              </div>
              <HeatGrid
                values={activeMatrix}
                rowLabels={attention.gen_tokens.map(showToken)}
                colLabels={attention.src_tokens.map(showToken)}
                maxCell={34}
                format={(v) => `${Math.round(v * 100)}`}
                selected={gridSel}
                onSelect={setGridSel}
                summary={`Attention heatmap for ${rawText} (${viewLabel}), rows are generated tokens and columns are receipt tokens.`}
              />
            </div>

            <div className="flex min-w-0 flex-col gap-m3">
              <div className="min-w-0 border-2 border-ink bg-paper p-m3">
                <h3 className="text-heading">
                  {gridSel ? `writing “${showToken(attention.gen_tokens[gridSel.r] ?? '')}”` : 'selected piece'}
                </h3>
                <p className="mt-m1 text-body">
                  {gridSel && selectedVal != null ? (
                    <>
                      attends <strong className="tabular-nums">{pct(selectedVal, 1)}</strong> to receipt piece{' '}
                      <code className="border-2 border-ink bg-writer px-[6px] py-[2px] font-mono text-navy">
                        {showToken(attention.src_tokens[gridSel.c] ?? '')}
                      </code>
                      . click or use arrow keys on the grid to inspect other pairs.
                    </>
                  ) : (
                    'select a cell in the heatmap to inspect one generated piece.'
                  )}
                </p>
                <div className="mt-m2 min-w-0 overflow-x-auto">
                  <DescriptorField text={rawText} zip={preset.zip_code} cells={cells} size="sm" model="prop_decoder" showIntensity />
                </div>
              </div>

              {breakdown && (
                <div className="border-2 border-ink bg-paper p-m3">
                  <div className="flex items-center justify-between gap-m2">
                    <span className="label">
                      {gridSel ? `piece “${showToken(attention.gen_tokens[gridSel.r] ?? '')}” stem share` : 'overall stem share'}
                    </span>
                    <ProvenanceTag prov="extension" />
                  </div>
                  <p className="mt-m1 text-body">{claimLine}</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </SceneFrame>
  );
}
