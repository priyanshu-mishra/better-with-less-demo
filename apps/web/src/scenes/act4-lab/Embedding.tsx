import { useEffect, useMemo, useState } from 'react';
import { EmptyModule, Metric, SceneFrame } from '@/design';
import { embedding, pct, int } from '@/data';
import { useSceneKeys } from '@/stage/useKeys';
import type { EmbeddingPoint, EmbeddingSpace, SceneProps } from '@/types';
import { EmbeddingPlot } from './local/EmbeddingPlot';

/** the export carries a few fields the shared type does not list yet */
type Space = EmbeddingSpace & { n_anchors?: number; n_txns?: number; nearest_accuracy?: number };

const DEFAULT_GROUP = 'southwest';

export default function Embedding({ step, mode }: SceneProps) {
  const space = embedding() as Space | undefined;
  const present = mode === 'present';
  const [picked, setPicked] = useState<string | null>(null);
  const [sel, setSel] = useState<EmbeddingPoint | null>(null);

  const stats = useMemo(() => {
    if (!space?.points?.length) return null;
    const anchors = space.points.filter((p) => p.kind === 'canonical');
    const receipts = space.points.filter((p) => p.kind === 'txn');
    const wrong = receipts.filter((p) => p.correct === false);
    const byGroup = new Map<string, { total: number; wrong: number }>();
    for (const p of receipts) {
      const g = byGroup.get(p.group) ?? { total: 0, wrong: 0 };
      g.total += 1;
      if (p.correct === false) g.wrong += 1;
      byGroup.set(p.group, g);
    }
    return { anchors, receipts, wrong, byGroup };
  }, [space]);

  const groups = space?.groups ?? [];
  const hasGroup = (id: string) => groups.some((g) => g.id === id);
  const group = picked && hasGroup(picked) ? picked : hasGroup(DEFAULT_GROUP) ? DEFAULT_GROUP : groups[0]?.id ?? null;
  const groupIdx = groups.findIndex((g) => g.id === group);
  const cycle = (d: number) => {
    if (!groups.length) return;
    setPicked(groups[(groupIdx + d + groups.length) % groups.length].id);
  };
  useSceneKeys({ ArrowUp: () => cycle(-1), ArrowDown: () => cycle(1) });
  useEffect(() => setSel(null), [step]);

  if (!space || !stats) {
    return (
      <SceneFrame>
        <EmptyModule label="embedding map" reason="no embedding_space in the bundle" className="flex-1" />
      </SceneFrame>
    );
  }

  const ev = space.explained_variance ?? [];
  const evSum = ev.reduce((a, b) => a + b, 0);
  const nAnchors = space.n_anchors ?? stats.anchors.length;
  const nTxns = space.n_txns ?? stats.receipts.length;
  const wrongShare = stats.receipts.length ? stats.wrong.length / stats.receipts.length : 0;
  const g = group ? stats.byGroup.get(group) : undefined;
  const gLabel = groups.find((x) => x.id === group)?.label ?? '';

  const lead =
    step === 0
      ? `${int(stats.anchors.length)} merchant names, each one a square. this is where the matcher files a name.`
      : step === 1
        ? `${int(stats.receipts.length)} messy receipts land on the same map. ${pct(wrongShare, 0)} of them sit closest to the wrong name.`
        : `${gLabel.toLowerCase()}: ${g?.wrong ?? 0} of ${g?.total ?? 0} receipts land beside the wrong name.`;

  const xLabel = `PC1${ev[0] != null ? ` · ${pct(ev[0])} of variance` : ''}`;
  const yLabel = `PC2${ev[1] != null ? ` · ${pct(ev[1])}` : ''}`;
  const summary = `Two-dimensional PCA of the Matcher's embedding space: ${stats.anchors.length} merchant anchors${
    step >= 1 ? ` and ${stats.receipts.length} receipts, ${stats.wrong.length} of them nearest to the wrong merchant` : ''
  }.`;

  return (
    <SceneFrame
      lead={lead}
      phd={
        <dl className="grid max-w-[64ch] grid-cols-[auto_1fr] gap-x-m3 gap-y-m1 text-body">
          <dt className="label text-muted">method</dt>
          <dd>{space.method.toUpperCase()}, two components, fitted on anchors and receipts together</dd>
          <dt className="label text-muted">explained variance</dt>
          <dd className="tabular-nums">{ev.length ? ev.map((v, i) => `PC${i + 1} ${pct(v)}`).join(' · ') : 'not exported'}</dd>
          <dt className="label text-muted">n anchors / n receipts</dt>
          <dd className="tabular-nums">{int(nAnchors)} / {int(nTxns)}</dd>
          <dt className="label text-muted">misplaced</dt>
          <dd className="tabular-nums">
            {int(stats.wrong.length)} of {int(stats.receipts.length)}, counted from each point's own <span className="font-mono text-mono">correct</span> flag
          </dd>
        </dl>
      }
    >
      <div className={`grid min-h-0 flex-1 gap-m3 ${present ? 'grid-cols-[1fr_440px]' : 'grid-cols-1 @q-l/scene:grid-cols-[1fr_360px]'}`}>
        <div className="flex min-h-0 min-w-0 flex-col gap-m1">
          <div className="min-h-0 min-w-0 flex-1" style={present ? { height: '100%' } : { aspectRatio: '4 / 3', maxHeight: '70vh' }}>
            <EmbeddingPlot
              points={space.points}
              showReceipts={step >= 1}
              focus={step >= 2 ? group : null}
              selected={sel}
              onSelect={setSel}
              xLabel={xLabel}
              yLabel={yLabel}
              present={present}
              summary={summary}
            />
          </div>
        </div>

        <div className={`flex min-h-0 flex-col ${present ? 'gap-m2' : 'gap-m3'}`}>
          {step === 1 && (
            <Metric
              large
              prov="extension"
              value={pct(wrongShare, 0)}
              label={`receipts nearest the wrong name · ${stats.wrong.length} of ${stats.receipts.length}`}
            />
          )}
          {step >= 2 && (
            <div className="flex flex-col gap-m1">
              <div className="grid grid-cols-2 gap-m2">
                <Metric
                  prov="extension"
                  value={pct(wrongShare, 0)}
                  label={`wrong nearest · ${stats.wrong.length}/${stats.receipts.length}`}
                />
                {ev.length > 0 && (
                  <Metric prov="extension" value={pct(evSum)} label="PC1 + PC2 variance" />
                )}
              </div>
              {ev.length > 0 && evSum >= 0.9 && (
                <p className="text-body leading-snug text-ink">pc1 + pc2 explain {pct(evSum)}: the space has nearly collapsed.</p>
              )}
            </div>
          )}
          {step >= 2 && (
            <div role="radiogroup" aria-label="highlighted family" className="flex flex-col">
              {groups.map((gr, i) => {
                const on = gr.id === group;
                const c = stats.byGroup.get(gr.id);
                return (
                  <button
                    key={gr.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    tabIndex={on ? 0 : -1}
                    onClick={() => setPicked(gr.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
                        e.preventDefault();
                        cycle(1);
                      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
                        e.preventDefault();
                        cycle(-1);
                      }
                    }}
                    className={`flex items-baseline justify-between gap-m2 border-2 border-ink px-m2 ${present ? 'py-[4px] leading-snug' : 'py-[8px]'} text-left text-body transition-colors duration-d1 ease-programme ${i > 0 ? '-mt-[2px]' : ''} ${
                      on ? 'relative z-10 bg-ink text-paper' : 'bg-paper text-ink hover:bg-sage hover:text-navy'
                    }`}
                  >
                    <span className="min-w-0 truncate" title={gr.label}>{gr.label}</span>
                    {c && <span className="label shrink-0 tabular-nums">{c.wrong}/{c.total}</span>}
                  </button>
                );
              })}
            </div>
          )}
          {step >= 1 && (
            <div className={`${present ? 'min-h-[34px] leading-snug' : 'min-h-[72px]'} text-body`}>
              {sel ? (
                <p>
                  <span className="font-mono text-mono">{sel.raw_text ?? sel.label}</span>
                  <span className="text-muted"> is nearest to </span>
                  <span className="font-semibold">{sel.nearest_label ?? 'no anchor'}</span>
                  {sel.correct === false ? <span className="text-fail-ink">, not {sel.label}.</span> : <span>, which is right.</span>}
                </p>
              ) : (
                <p className="text-muted">click a dot to read its receipt.</p>
              )}
            </div>
          )}
          {step === 0 && (
            <p className="max-w-[34ch] text-body text-ink">
              {int(stats.anchors.length)} anchors, two axes. receipts arrive on the next step.
            </p>
          )}
        </div>
      </div>
    </SceneFrame>
  );
}
