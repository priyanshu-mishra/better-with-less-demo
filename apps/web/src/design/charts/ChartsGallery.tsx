/** DEV ONLY. Charts rendered from the real bundles (shared/*.json), nothing invented. */
import { useEffect, useState } from 'react';
import { BarChart, Dumbbell, HeatGrid, LogRuler, ScatterPlot, type BarDatum } from './index';
import { modelInfo } from '@/data/models';
import { ms, params, pct, times } from '@/data/format';

interface Row { id: string; name: string; params_m: number; weighted_acc: number; infer_ms_p50: number; infer_ms_p95: number }

const h2: React.CSSProperties = { font: '600 28px/1.1 Archivo Variable, Arial', letterSpacing: '-.01em', margin: '40px 0 4px' };
const cap: React.CSSProperties = { font: '600 14px system-ui', textTransform: 'uppercase', letterSpacing: '.04em', color: 'rgb(var(--ink-muted))', margin: '0 0 12px' };

export default function ChartsGallery() {
  const [data, setData] = useState<{ traces: any; paper: any } | null>(null); // eslint-disable-line @typescript-eslint/no-explicit-any
  const [sel, setSel] = useState<{ r: number; c: number } | null>({ r: 0, c: 0 });
  const [pt, setPt] = useState<string | null>(null);
  const [canvas, setCanvas] = useState(false);
  useEffect(() => {
    Promise.all([import('@shared/precomputed_traces.json'), import('@shared/paper_data.json')]).then(([t, p]) => setData({ traces: t.default, paper: p.default }));
  }, []);
  if (!data) return <div>loading data</div>;
  const rows: Row[] = data.traces.eval_metrics.models;
  const bars: BarDatum[] = rows.map((m) => ({
    id: m.id,
    label: modelInfo(m.id, m.name).short,
    value: m.weighted_acc * 100,
    valueLabel: pct(m.weighted_acc),
    modelId: m.id,
  }));
  bars.push({ id: 'pending-demo', label: 'a pending run', value: 0, pending: true, pendingLabel: 'run pending' });
  const marks = rows.map((m) => ({ id: m.id, label: modelInfo(m.id, m.name).short, value: m.infer_ms_p50, modelId: m.id, valueLabel: ms(m.infer_ms_p50) }));
  const paper = data.paper.table_2_speed_cost as Array<{ id: string; model: string; params_m: number }>;
  const find = (id: string) => paper.find((r) => r.id === id)!;
  const dumbs = [
    { id: 'a', label: 'decoder-only', a: find('prop_decoder').params_m, b: find('llama3_ft').params_m, aModel: 'prop_decoder', bModel: 'llama3_ft', aLabel: params(find('prop_decoder').params_m), bLabel: params(find('llama3_ft').params_m), gapLabel: times(find('llama3_ft').params_m, find('prop_decoder').params_m) },
    { id: 'b', label: 'encoder-decoder', a: find('prop_encdec').params_m, b: find('flan_t5_ft').params_m, aModel: 'prop_encdec', bModel: 'flan_t5_ft', aLabel: params(find('prop_encdec').params_m), bLabel: params(find('flan_t5_ft').params_m), gapLabel: times(find('flan_t5_ft').params_m, find('prop_encdec').params_m) },
    { id: 'c', label: 'encoder-only', a: find('prop_encoder').params_m, b: find('sbert_ootb').params_m, aModel: 'prop_encoder', bModel: 'sbert_ootb', aLabel: params(find('prop_encoder').params_m), bLabel: params(find('sbert_ootb').params_m), gapLabel: times(find('sbert_ootb').params_m, find('prop_encoder').params_m) },
  ];
  const preset = data.traces.presets.find((p: any) => p.id === 'quiz_blmgrb'); // eslint-disable-line @typescript-eslint/no-explicit-any
  const att = preset.attention;
  const emb = data.traces.embedding_space;
  const colors = ['writer', 'translator', 'matcher', 'llm', 'extension', 'baseline', 'writer'];
  const gi = new Map<string, number>(emb.groups.map((g: { id: string }, i: number) => [g.id, i]));
  const pts = emb.points.map((p: any, i: number) => ({ // eslint-disable-line @typescript-eslint/no-explicit-any
    id: String(i), x: p.x, y: p.y, label: p.label, kind: p.kind === 'canonical' ? 'ring' : 'fill', color: colors[(gi.get(p.group) as number) % colors.length],
  }));

  return (
    <div style={{ maxWidth: 1100 }}>
      <h2 style={h2}>bar chart: weighted accuracy, nine models</h2>
      <p style={cap}>solid / outline / hatch carry the Qwen variants. the last row is a pending slot.</p>
      <BarChart rows={bars} max={100} ticks={[0, 25, 50, 75, 100]} tickFormat={(v) => `${v}%`} axisLabel="weighted accuracy" labelWidth={220} summary="Weighted accuracy of nine models from our evaluation, from 55.6 percent for rules to 96 percent for the Translator." />

      <h2 style={h2}>log ruler: latency p50</h2>
      <p style={cap}>log scale, 100 ms budget as a fail tick</p>
      <LogRuler marks={marks} summary="Median inference latency of nine models on a log axis from 0.01 to 1000 milliseconds, with the 100 millisecond budget marked." />

      <h2 style={h2}>dumbbell: parameters, log x</h2>
      <p style={cap}>paper table 2</p>
      <Dumbbell rows={dumbs} si axisLabel="parameters" labelWidth={170} summary="Parameters of the paper's three specialist models against their general LLM counterparts, on a log scale." />

      <h2 style={h2}>heat grid: attention, generated token by source token</h2>
      <p style={cap}>one ramp, crosshair, arrow keys; click a cell</p>
      <HeatGrid values={att.layer_avg} rowLabels={att.gen_tokens} colLabels={att.src_tokens} selected={sel} onSelect={setSel} summary="Attention of each generated token over the source tokens for GOOGLE * BLMGRB 71X." maxCell={56} />
      <HeatGrid values={[[0.1, 0.5, null, 0.9], [0.3, null, 0.7, 1]]} rowLabels={['a', 'b']} colLabels={['one', 'two', 'three', 'four']} summary="Test grid with two empty cells." />

      <h2 style={h2}>scatter: the matcher's embedding space</h2>
      <p style={cap}>rings = canonical merchants, dots = noisy transactions. <button onClick={() => setCanvas((c) => !c)} style={{ font: 'inherit', border: '2px solid rgb(var(--ink))', background: 'none', color: 'inherit', cursor: 'pointer' }}>{canvas ? 'svg' : 'force canvas'}</button></p>
      <ScatterPlot points={pts} xDomain={[-1.2, 1.2]} yDomain={[-1.2, 1.2]} xLabel="pc 1" yLabel="pc 2" selectedId={pt} onSelect={setPt} canvasAbove={canvas ? 10 : 500} summary="Two-dimensional projection of 198 transaction and merchant embeddings." />
    </div>
  );
}
