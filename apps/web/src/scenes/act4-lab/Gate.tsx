import { useEffect, useMemo, useState } from 'react';
import { EmptyModule, Mark, MathBlock, Metric, SceneFrame, Segmented, Slider } from '@/design';
import { HeatGrid, ScatterPlot } from '@/design/charts';
import { Glyph } from '@/design';
import { gateSweep, isCorrect, pct, presetModel, quizPresets } from '@/data';
import type { GateRow, SceneProps } from '@/types';

type View = 'grid' | 'tradeoff';
const near = (taus: number[], v: number) => {
  let best = 0;
  taus.forEach((t, i) => {
    if (Math.abs(t - v) < Math.abs(taus[best] - v)) best = i;
  });
  return best;
};
const t2 = (v: number) => v.toFixed(2);

export default function Gate({ step, mode, active, theme }: SceneProps) {
  const sweep = gateSweep();
  const present = mode === 'present';
  const eff = active ? step : 2;
  const [view, setView] = useState<View>('grid');

  const grid = useMemo(() => {
    if (!sweep?.length) return null;
    const confs = [...new Set(sweep.map((r) => r.tau_conf))].sort((a, b) => a - b);
    const sims = [...new Set(sweep.map((r) => r.tau_sim))].sort((a, b) => a - b);
    const by = new Map<string, GateRow>(sweep.map((r) => [`${r.tau_conf}:${r.tau_sim}`, r]));
    const rowAt = (ci: number, si: number) => by.get(`${confs[ci]}:${sims[si]}`);
    const values = confs.map((_, ci) => sims.map((_, si) => rowAt(ci, si)?.selective_precision ?? null));
    const flat = values.flat().filter((v): v is number => v != null);
    return { confs, sims, rowAt, values, domain: [Math.min(...flat), Math.max(...flat)] as [number, number] };
  }, [sweep]);

  const [ci, setCi] = useState(0);
  const [si, setSi] = useState(0);
  useEffect(() => {
    if (!grid) return;
    if (eff === 0) { setCi(near(grid.confs, 0.5)); setSi(near(grid.sims, 0.5)); }
    else if (eff === 1) { setCi(near(grid.confs, 0.8)); setSi(near(grid.sims, 0.8)); }
  }, [eff, grid]);

  const row = grid?.rowAt(ci, si);
  const quiz = useMemo(
    () =>
      (quizPresets() ?? []).flatMap((p) => {
        const m = presetModel(p.id, 'prop_decoder');
        return m ? [{ p, m }] : [];
      }),
    [],
  );

  if (!sweep?.length || !grid || !row) {
    return (
      <SceneFrame>
        <EmptyModule label="dual safety gate" reason="no gate_sweep in the bundle" className="flex-1" />
      </SceneFrame>
    );
  }

  const lead =
    eff === 2
      ? 'stricter gate: fewer answers, more of them right.'
      : `${t2(row.tau_conf)} and ${t2(row.tau_sim)}: ${pct(row.coverage)} answered, ${pct(row.selective_precision)} of those right.`;

  const pts = sweep.map((r, i) => ({ id: String(i), x: r.coverage, y: r.selective_precision, kind: 'ring' as const }));
  const selId = String(sweep.findIndex((r) => r.tau_conf === row.tau_conf && r.tau_sim === row.tau_sim));
  const ptsSel = pts.map((p) => (p.id === selId ? { ...p, kind: 'fill' as const } : p));

  return (
    <SceneFrame
      lead={lead}
      phd={
        <div className="flex max-w-[80ch] flex-col gap-m2">
          <MathBlock tex={String.raw`\begin{aligned}\text{enrich}(x)\iff{}&P_\theta(\hat y\mid x)\ge\tau_{\mathrm{conf}}\\ {}\wedge{}&\mathrm{Sim}_{\mathrm{BM25}}(\hat y,\mathcal M_{\mathrm{ZIP}})\ge\tau_{\mathrm{sim}}\end{aligned}`} />
          <MathBlock tex={String.raw`\begin{aligned}\mathrm{Cov}&=\Pr[\text{enrich}]\\ \mathrm{SelPrec}&=\Pr[\hat y=y\mid\text{enrich}]\\ \mathrm{FER}&=\Pr[\text{enrich}\wedge\hat y\ne y]\end{aligned}`} />
          <p className="text-body text-muted">
            sweep of {sweep.length} threshold pairs on our synthetic test set. the paper's Fig. 5 describes this gate; the thresholds and the sweep are our implementation.
          </p>
        </div>
      }
    >
      <div className={`grid min-h-0 flex-1 gap-m4 ${present ? 'grid-cols-[640px_1fr]' : 'grid-cols-1 @q-xl/scene:grid-cols-[minmax(0,620px)_1fr]'}`}>
        <div className="flex min-h-0 min-w-0 flex-col gap-m1">
          <div className="min-h-0 flex-1 overflow-x-auto overflow-y-hidden">
            {view === 'grid' ? (
              <HeatGrid
                values={grid.values}
                rowLabels={grid.confs.map(t2)}
                colLabels={grid.sims.map(t2)}
                domain={grid.domain}
                maxCell={48}
                showValues={false}
                format={(v) => pct(v)}
                selected={{ r: ci, c: si }}
                onSelect={({ r, c }) => { setCi(r); setSi(c); }}
                summary={`Selective precision for each pair of thresholds, tau_conf by tau_sim. At ${t2(row.tau_conf)} and ${t2(row.tau_sim)}: ${pct(row.selective_precision)} precision at ${pct(row.coverage)} coverage.`}
              />
            ) : (
              <ScatterPlot
                points={ptsSel}
                xDomain={[Math.floor(Math.min(...sweep.map((r) => r.coverage)) * 20) / 20, 1]}
                yDomain={[Math.floor(Math.min(...sweep.map((r) => r.selective_precision)) * 50) / 50, 1]}
                xLabel="coverage"
                yLabel="selective precision"
                height={present ? 560 : 360}
                r={present ? 6 : 5}
                selectedId={selId}
                onSelect={(id) => {
                  const r = id != null ? sweep[Number(id)] : undefined;
                  if (r) { setCi(grid.confs.indexOf(r.tau_conf)); setSi(grid.sims.indexOf(r.tau_sim)); }
                }}
                summary={`Coverage against selective precision for ${sweep.length} threshold pairs; the selected pair gives ${pct(row.coverage)} coverage and ${pct(row.selective_precision)} precision.`}
              />
            )}
          </div>
        </div>

        <div className={`flex min-h-0 min-w-0 flex-col ${present ? 'gap-m2' : 'gap-m4'}`}>
          <div className="flex flex-wrap items-center justify-between gap-m2">
            <Segmented
              label="chart view"
              value={view}
              onChange={setView}
              options={[
                { value: 'grid', label: 'grid' },
                { value: 'tradeoff', label: 'trade-off' },
              ]}
            />
            <span className="text-label font-semibold text-muted">
              {view === 'grid' ? `rows τ_conf, columns τ_sim, ${theme === 'theatre' ? 'lighter' : 'darker'} is more precise` : 'one dot per threshold pair'}
            </span>
          </div>
          <div className="grid gap-m3 @q-m/scene:grid-cols-2">
            <Slider label="confidence threshold" min={0} max={grid.confs.length - 1} step={1} value={ci} onChange={setCi} format={(i) => t2(grid.confs[i])} />
            <Slider label="similarity threshold" min={0} max={grid.sims.length - 1} step={1} value={si} onChange={setSi} format={(i) => t2(grid.sims[i])} />
          </div>

          <div className="grid grid-cols-1 gap-m3 border-t-2 border-ink pt-m1 @q-s/scene:grid-cols-3">
            <Metric prov="live" value={pct(row.coverage)} label="coverage" />
            <Metric prov="live" value={pct(row.selective_precision)} label="selective precision" />
            <Metric prov="live" value={pct(row.false_enrichment_rate, 2)} label="false enrichment" />
          </div>

          <div className="flex min-h-0 flex-col gap-[4px] border-t-2 border-ink pt-m1">
            <div className="flex items-center gap-m2">
              <span className="inline-grid h-[40px] w-[40px] place-items-center border-2 border-ink bg-ink text-paper"><Glyph name="gate" size={24} /></span>
              <span className="text-body">the writer on the four quiz receipts, at these thresholds</span>
            </div>
            {quiz.map(({ p, m }) => {
              const pass = m.confidence >= row.tau_conf && m.similarity >= row.tau_sim;
              const right = isCorrect(m, p);
              return (
                <div key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-m2 border-t border-ink/20 py-0 text-body leading-none">
                  <span className="min-w-0 truncate font-mono text-mono">{p.raw_text}</span>
                  <span className="flex items-center gap-m1">
                    {pass ? (
                      <>
                        <span>{m.matched_merchant_name}</span>
                        <Mark ok={right} size={24} label={right ? 'enriched, right' : 'enriched, wrong'} />
                      </>
                    ) : (
                      <span className="label text-muted">shows the raw text instead</span>
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </SceneFrame>
  );
}
