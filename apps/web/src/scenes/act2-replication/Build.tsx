import { useState } from 'react';
import { EmptyModule, MathBlock, ModelMark, ProvenanceTag, SceneFrame } from '@/design';
import { DescriptorField } from '@/design/assembly';
import { Pictogram } from '@/design/pictograms';
import { useBundle } from '@/data/BundleProvider';
import { int, pct } from '@/data/format';
import { merchantGlyph } from '@/data/merchants';
import { SPECIALIST_IDS } from '@/data/models';
import { QUIZ } from '@/data/quiz';
import { getPreset, rescoring, splits, stress } from '@/data/selectors';
import { useSceneKeys } from '@/stage/useKeys';
import { useReducedMotion } from '@/stage/useReducedMotion';
import type { SceneProps } from '@/types';

/**
 * Act 2. We built a bank that doesn't exist.
 * Step 0: the synthetic 5,000-merchant catalogue and why (real descriptors are confidential).
 * Step 1: noise anatomy as an edition: one merchant at stress levels 0 to 5, identical fields growing noisier.
 * Step 2: training facts from the trace bundle; the training duration is an EmptyModule because it is not exported.
 */
export default function Build({ step, mode, depth }: SceneProps) {
  const present = mode === 'present';
  const dense = present && depth === 'phd';
  const reduced = useReducedMotion();
  const { traces } = useBundle();
  const stressData = stress();
  const merchants = stressData?.merchants ?? [];
  const splitRows = splits();
  const meta = traces.meta;
  const rowsPerSplit = rescoring()?.meta?.rows_per_split;

  /* default merchant: the slide-3 Bloomberg Terminal, the story's anchor */
  const anchorId = getPreset(QUIZ[1].presetId)?.ground_truth_id;
  const [mi, setMi] = useState<number | null>(null);
  const defaultIdx = Math.max(0, merchants.findIndex((m) => m.merchant_id === anchorId));
  const idx = mi ?? defaultIdx;
  const merchant = merchants[idx];
  const cycle = (d: number) => merchants.length && setMi((((idx + d) % merchants.length) + merchants.length) % merchants.length);
  useSceneKeys({ '[': () => cycle(-1), ']': () => cycle(1) });

  const fade = `${reduced ? '' : 'transition-opacity duration-d3 ease-programme'}`;

  return (
    <SceneFrame
      figureClassName={present ? 'gap-m3' : 'gap-m4'}
      phd={
        <div className="flex flex-col gap-m3">
          <div>
            <div className="mb-m1 flex flex-wrap items-center gap-m1">
              <span className="label">the four test splits</span>
              <ProvenanceTag prov="paper" />
            </div>
            {splitRows && splitRows.length > 0 ? (
              <ul className="border-b-2 border-ink">
                {splitRows.map((s) => (
                  <li key={s.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-m3 gap-y-[2px] border-t-2 border-ink py-[4px] @q-xl/scene:grid-cols-[200px_minmax(0,1fr)_170px_180px]">
                    <span className="label">{s.label}</span>
                    <span className="order-last col-span-2 text-body @q-xl/scene:order-none @q-xl/scene:col-span-1">{s.description}</span>
                    <span className="label tabular-nums text-muted">{pct(s.weight, 1)} of traffic</span>
                    <span className="label tabular-nums text-muted">
                      {s.seen_in_train ? 'seen' : 'unseen'} · {int(s.test_txns)} test
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyModule label="dataset splits" reason="split definitions missing from paper_data" />
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-m4 gap-y-m1">
            <div className="flex items-center gap-m1">
              <span className="label">jaccard hard negatives</span>
              <ProvenanceTag prov="synthetic" />
            </div>
            <MathBlock tex="0.75 < J(A, B) = \frac{|A \cap B|}{|A \cup B|} < 1" />
          </div>
        </div>
      }
    >
      {step === 0 && (
        <div className={`flex min-h-0 flex-1 flex-col ${present ? 'gap-m4' : 'gap-m4'} ${fade}`}>
          <div className="grid grid-cols-1 items-center gap-m4 @q-l/scene:grid-cols-[auto_minmax(0,1fr)]">
            <span className="hidden text-ink @q-l/scene:block" aria-hidden>
              <Pictogram name="catalogue" size={present ? 200 : 280} decorative />
            </span>
            <div className="flex min-w-0 flex-col gap-m2">
              {meta.catalog_size != null ? (
                <div className="flex flex-wrap items-baseline gap-x-m3 gap-y-m1">
                  <span className="figure-lg">{int(meta.catalog_size)}</span>
                  <span className="text-heading">merchants that don&apos;t exist</span>
                </div>
              ) : (
                <EmptyModule label="catalogue size" reason="missing from traces.meta" />
              )}
              <div className="flex flex-wrap items-center gap-m1">
                <ProvenanceTag prov="synthetic" />
                <ProvenanceTag prov="live" />
              </div>
              <div className="flex items-center gap-m2 border-t-2 border-ink pt-m2">
                <span className="shrink-0" aria-hidden>
                  <Pictogram name="lock" size={48} decorative />
                </span>
                <p className="max-w-[40ch] text-lead">real bank descriptors are confidential, so we built our own.</p>
              </div>
            </div>
          </div>
          {merchants.length > 0 && (
            <div>
              <div className="mb-m1 flex flex-wrap items-center gap-m1">
                <span className="label">a few of them</span>
                <ProvenanceTag prov="synthetic" />
              </div>
              <ul className="grid grid-cols-2 border-b-2 border-ink @q-m/scene:grid-cols-3 @q-l/scene:grid-cols-5">
                {merchants.slice(0, 10).map((m) => (
                  <li key={m.merchant_id} className="flex items-center gap-m1 border-t-2 border-ink py-[6px] pr-m1">
                    <Pictogram name={merchantGlyph(m.canonical_name)} size={present ? 32 : 32} decorative />
                    <span className="min-w-0 truncate text-body">{m.canonical_name}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {step === 1 && (
        <div className={`flex min-h-0 flex-1 flex-col gap-m2 ${fade}`}>
          <div className="flex flex-wrap items-center gap-x-m2 gap-y-m1">
            {merchant && <Pictogram name={merchantGlyph(merchant.canonical_name)} size={32} decorative />}
            <h3 className="text-heading">{merchant ? merchant.canonical_name : 'one merchant'}</h3>
            {merchant && <span className="font-mono text-label text-muted">zip {merchant.zip_code}</span>}
            <ProvenanceTag prov="synthetic" />
            <span className="label text-muted">[ ] another merchant</span>
          </div>
          {merchant && merchant.levels.length > 0 ? (
            <ol className="border-b-2 border-ink" aria-label="the same merchant at six noise levels">
              {merchant.levels.map((lvl) => {
                const label = stressData?.levels.find((l) => l.level === lvl.level)?.label ?? `level ${lvl.level}`;
                return (
                  <li
                    key={lvl.level}
                    className="grid grid-cols-1 items-center gap-x-m3 gap-y-[4px] border-t-2 border-ink py-[6px] @q-l/scene:grid-cols-[260px_minmax(0,1fr)]"
                    style={reduced ? undefined : { animation: `fadein 420ms ${lvl.level * 80}ms both` }}
                  >
                    <div className="flex items-center gap-m1">
                      <span className="label tabular-nums">L{lvl.level}</span>
                      <span className="label text-muted">{label}</span>
                    </div>
                    <DescriptorField text={lvl.raw_text} size="md" showIntensity={false} />
                  </li>
                );
              })}
            </ol>
          ) : (
            <EmptyModule label="noise anatomy" reason="stress_test levels missing from the trace bundle" className="flex-1" />
          )}
          <style>{`@keyframes fadein{from{opacity:0}to{opacity:1}}`}</style>
        </div>
      )}

      {step >= 2 && (
        <div className={`flex min-h-0 flex-1 flex-col gap-m4 ${fade}`}>
          <dl className="grid grid-cols-2 gap-x-m4 gap-y-m3 border-t-2 border-ink pt-m2 @q-l/scene:grid-cols-4">
            {[
              ['device', meta.device ?? '–', true],
              ['seed', meta.seed != null ? String(meta.seed) : '–', true],
              ['difficulty', meta.difficulty ?? '–', true],
              ['test rows per split', rowsPerSplit != null ? int(rowsPerSplit) : '–', false],
            ].map(([k, v, mono]) => (
              <div key={String(k)} className="flex flex-col gap-[4px]">
                <dt className="label text-muted">{k}</dt>
                <dd className={mono ? 'font-mono text-heading' : 'text-heading tabular-nums'}>{v}</dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-wrap items-center gap-m1">
            <ProvenanceTag prov="live" />
            <ProvenanceTag prov="synthetic" />
          </div>
          {!dense && <div>
            <p className="label mb-m1 text-muted">three architectures, trained from scratch</p>
            <ul className="grid grid-cols-1 gap-m2 @q-l/scene:grid-cols-3">
              {SPECIALIST_IDS.map((id) => (
                <li key={id}>
                  <ModelMark modelId={id} size="lg" />
                </li>
              ))}
            </ul>
          </div>}
          {!dense && <EmptyModule label="training time" reason="not exported in the trace bundle, so we do not quote it" className="!min-h-0" />}
        </div>
      )}
    </SceneFrame>
  );
}
