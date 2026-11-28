import { useEffect, useMemo, useState } from 'react';
import { Button, EmptyModule, Glyph, Mark, ModelMark, ProvenanceTag, SceneFrame } from '@/design';
import { DescriptorField } from '@/design/assembly';
import { fetchStressLive, int, merchantGlyph, modelInfo, ms, pct, stress, useLive } from '@/data';
import { useSceneKeys } from '@/stage/useKeys';
import type { SceneProps, StressLevel, StressMerchant } from '@/types';

/** display order; a model missing from the results simply has no row */
const MODEL_ORDER = [
  'prop_decoder',
  'prop_encdec',
  'prop_encoder',
  'bm25_cross_encoder',
  'esd',
  'rulebased',
  'small_llm_zeroshot',
  'small_llm_fewshot',
  'small_llm_lora',
];

interface Cell { modelId: string; level: number }

export default function Stress({ step, mode, active }: SceneProps) {
  const data = stress();
  const present = mode === 'present';
  const live = useLive();
  const merchants: StressMerchant[] = data?.merchants ?? [];
  const levelDefs = data?.levels ?? [];
  const maxLevel = Math.max(0, levelDefs.length - 1);
  const level = Math.max(0, Math.min(maxLevel, active ? step : maxLevel));

  const [pickedId, setPickedId] = useState('');
  const [cell, setCell] = useState<Cell | null>(null);
  const [liveRuns, setLiveRuns] = useState<Record<string, StressLevel[]>>({});
  const [running, setRunning] = useState(false);

  const merchant = merchants.find((m) => m.merchant_id === pickedId) ?? merchants[0];
  const mIdx = merchant ? merchants.indexOf(merchant) : -1;
  const cycle = (d: number) => {
    if (merchants.length) setPickedId(merchants[(mIdx + d + merchants.length) % merchants.length].merchant_id);
  };
  useSceneKeys({ ArrowUp: () => cycle(-1), ArrowDown: () => cycle(1) });
  useEffect(() => setCell(null), [merchant?.merchant_id, level]);

  const levelsOf = (m: StressMerchant): StressLevel[] => liveRuns[m.merchant_id] ?? m.levels;
  const levelMap = useMemo(() => new Map((merchant ? levelsOf(merchant) : []).map((l) => [l.level, l])), [merchant, liveRuns]); // eslint-disable-line react-hooks/exhaustive-deps

  const modelIds = useMemo(() => {
    const seen = new Set<string>();
    for (const m of merchants) for (const l of m.levels) for (const k of Object.keys(l.results ?? {})) seen.add(k);
    return MODEL_ORDER.filter((id) => seen.has(id));
  }, [merchants]);

  /** right / total across every merchant, from the data's own `correct` flags */
  const tallyAt = (id: string, lv: number) => {
    let right = 0;
    let total = 0;
    for (const m of merchants) {
      const r = m.levels.find((l) => l.level === lv)?.results?.[id];
      if (!r) continue;
      total += 1;
      if (r.correct) right += 1;
    }
    return { right, total };
  };

  const summary = useMemo(() => {
    if (!merchants.length || !modelIds.length) return null;
    const rows = modelIds.map((id) => ({ id, name: modelInfo(id).name, now: tallyAt(id, level), start: tallyAt(id, 0) }));
    const usable = rows.filter((r) => r.now.total > 0);
    if (!usable.length) return null;
    const rate = (r: { now: { right: number; total: number } }) => r.now.right / r.now.total;
    const best = Math.max(...usable.map(rate));
    const worst = Math.min(...usable.map(rate));
    const drop = (r: (typeof rows)[number]) => r.start.right / (r.start.total || 1) - rate(r);
    const maxDrop = Math.max(...usable.map(drop));
    return {
      holds: usable.filter((r) => rate(r) === best),
      lowest: usable.filter((r) => rate(r) === worst),
      drops: maxDrop > 0 ? usable.filter((r) => drop(r) === maxDrop) : [],
      maxDrop,
    };
  }, [merchants, modelIds, level]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!data || !merchant || !levelDefs.length || !modelIds.length) {
    return (
      <SceneFrame>
        <EmptyModule label="stress test" reason="no stress_test in the bundle" className="flex-1" />
      </SceneFrame>
    );
  }

  const cur = levelMap.get(level);
  const curDef = levelDefs.find((d) => d.level === level) ?? levelDefs[level];
  const names = (rs: Array<{ name: string }>) => {
    const n = rs.map((r) => r.name.toLowerCase());
    return n.length <= 2 ? n.join(' and ') : `${n[0]}, ${n[1]} and ${n.length - 2} more`;
  };
  const fmt = (r: { now: { right: number; total: number } }) => `${r.now.right} of ${r.now.total}`;

  const lead =
    level === 0
      ? `level 0: ${curDef?.label.toLowerCase()}. every receipt is still readable.`
      : `level ${level}: ${curDef?.label.toLowerCase()}, on top of every level before it.`;

  const runLive = async () => {
    setRunning(true);
    const out: StressLevel[] = [];
    for (const d of levelDefs) {
      const r = await fetchStressLive(live.baseUrl, merchant.canonical_name, merchant.zip_code, d.level);
      if (r) out.push(r);
    }
    setRunning(false);
    if (out.length === levelDefs.length) setLiveRuns((p) => ({ ...p, [merchant.merchant_id]: out }));
  };

  const sel = cell ?? { modelId: modelIds[0], level };
  const selRes = levelMap.get(sel.level)?.results?.[sel.modelId];
  const markSize = present ? 24 : 32;

  return (
    <SceneFrame
      lead={lead}
      phd={
        <div className="grid gap-m4 @q-l/scene:grid-cols-2">
          <div className="flex flex-col gap-m2">
            <p className="label text-muted">
              {modelInfo(sel.modelId).name} · level {sel.level} · {merchant.canonical_name}
            </p>
            {selRes ? (
              <dl className="grid grid-cols-[auto_1fr] gap-x-m3 gap-y-m1 text-body">
                <dt className="label text-muted">prediction</dt>
                <dd className="font-mono text-mono">{selRes.prediction || '(no answer)'}</dd>
                <dt className="label text-muted">verdict</dt>
                <dd>{selRes.correct ? 'matches the ground truth' : 'wrong or empty'}</dd>
                <dt className="label text-muted">confidence</dt>
                <dd className="tabular-nums">{pct(selRes.confidence)}</dd>
                <dt className="label text-muted">latency</dt>
                <dd className="tabular-nums">{selRes.latency_ms != null ? ms(selRes.latency_ms) : 'not exported'}</dd>
              </dl>
            ) : (
              <p className="text-body text-muted">no result for this model at this level.</p>
            )}
            <p className="text-body text-muted">click a revealed cell to inspect it.</p>
          </div>
          <div className="flex flex-col gap-m1">
            <p className="label text-muted">noise added at each level, cumulative</p>
            <ol className="flex flex-col gap-[4px] text-body">
              {levelDefs.map((d) => (
                <li key={d.level} className={d.level === level ? 'font-semibold text-ink' : 'text-muted'}>
                  <span className="label mr-m1 tabular-nums">L{d.level}</span>
                  {d.label.toLowerCase()}
                  {levelMap.get(d.level) && <span className="ml-m1 font-mono text-mono">{levelMap.get(d.level)!.raw_text}</span>}
                </li>
              ))}
            </ol>
          </div>
        </div>
      }
    >
      <div className={`grid min-h-0 flex-1 gap-m4 ${present ? 'grid-cols-[1fr_400px]' : 'grid-cols-1 @q-xl/scene:grid-cols-[1fr_380px]'}`}>
        <div className="flex min-h-0 min-w-0 flex-col gap-m2">
          <div className="flex min-w-0 flex-col gap-m1">
            <div className="flex flex-wrap items-center gap-m2">
              <span className="label text-ink">truth: {merchant.canonical_name}</span>
              <ProvenanceTag prov="synthetic" />
              {liveRuns[merchant.merchant_id] && <ProvenanceTag prov="live" />}
            </div>
            <div className="max-w-full overflow-x-auto"><DescriptorField text={cur?.raw_text ?? merchant.canonical_name} zip={merchant.zip_code} size={present ? 'sm' : 'md'} /></div>
          </div>

          <div className="min-h-0 flex-1 overflow-auto border-t-2 border-ink pt-m1">
            <table className="w-full border-collapse" aria-label={`${merchant.canonical_name}: pass or fail for each model at noise levels 0 to ${level}`}>
              <thead>
                <tr>
                  <th scope="col" className="label pb-[4px] text-left text-muted">model</th>
                  {levelDefs.map((d) => (
                    <th key={d.level} scope="col" className={`label pb-[4px] text-center tabular-nums ${d.level === level ? 'text-ink' : d.level < level ? 'text-muted' : 'text-muted/60'}`}>
                      L{d.level}
                    </th>
                  ))}
                  <th scope="col" className="label pb-[4px] pl-m2 text-right text-muted">all {merchants.length}</th>
                </tr>
              </thead>
              <tbody>
                {modelIds.map((id) => {
                  const t = tallyAt(id, level);
                  return (
                    <tr key={id} className="border-t border-ink/20">
                      <th scope="row" className="py-0 pr-m2 text-left font-normal">
                        <ModelMark modelId={id} size="sm" showFamily={false} showParams={false} />
                      </th>
                      {levelDefs.map((d) => {
                        const res = d.level <= level ? levelMap.get(d.level)?.results?.[id] : undefined;
                        const on = sel.modelId === id && sel.level === d.level && cell != null;
                        return (
                          <td key={d.level} className="py-0 text-center leading-none">
                            {res ? (
                              <button
                                type="button"
                                onClick={() => setCell({ modelId: id, level: d.level })}
                                aria-pressed={on}
                                aria-label={`${modelInfo(id).name}, level ${d.level}: ${res.correct ? 'right' : 'wrong'}, answered ${res.prediction || 'nothing'}`}
                                className={`inline-grid place-items-center align-middle leading-none ${on ? 'outline outline-[3px] outline-offset-2 outline-ink' : ''}`}
                              >
                                <Mark ok={res.correct} size={markSize} />
                              </button>
                            ) : (
                              <span aria-hidden className="inline-block border-2 border-dashed border-muted/50 align-middle" style={{ width: markSize + 16, height: markSize + 16 }} />
                            )}
                          </td>
                        );
                      })}
                      <td className="py-0 pl-m2 text-right text-body leading-none tabular-nums">{t.total ? `${t.right}/${t.total}` : '–'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex min-h-0 flex-col gap-m3">
          <div role="radiogroup" aria-label="merchant" className="flex flex-wrap gap-[8px]">
            {merchants.map((m) => {
              const on = m.merchant_id === merchant.merchant_id;
              return (
                <button
                  key={m.merchant_id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  aria-label={m.canonical_name}
                  title={m.canonical_name}
                  tabIndex={on ? 0 : -1}
                  onClick={() => setPickedId(m.merchant_id)}
                  className={`inline-grid h-[56px] w-[56px] place-items-center border-2 border-ink transition-colors duration-d1 ease-programme ${on ? 'bg-ink text-paper' : 'bg-paper text-ink hover:bg-sage hover:text-navy'}`}
                >
                  <Glyph name={merchantGlyph(m.canonical_name)} size={32} />
                </button>
              );
            })}
          </div>

          {summary && (
            <div className="flex flex-col gap-m2 border-t-2 border-ink pt-m2 text-body">
              {level === 0 ? (
                <p>
                  clean text, all {merchants.length} merchants: {names(summary.holds)} read {fmt(summary.holds[0])}; {names(summary.lowest)} read {fmt(summary.lowest[0])}.
                </p>
              ) : (
                <>
                  <p>
                    <span className="label mr-m1 text-fail-ink">drops most</span>
                    {summary.drops.length ? `${names(summary.drops)}: ${summary.drops[0].start.right} to ${summary.drops[0].now.right} of ${summary.drops[0].now.total}.` : 'nobody has dropped yet.'}
                  </p>
                  <p>
                    <span className="label mr-m1">holds best</span>
                    {names(summary.holds)}, {fmt(summary.holds[0])}.
                  </p>
                </>
              )}
              <p className="text-muted">counted across {int(merchants.length)} merchants at level {level}.</p>
            </div>
          )}

          {live.online && (
            <Button variant="secondary" onClick={runLive} disabled={running}>
              {running ? 'running live' : 'run this merchant live'}
            </Button>
          )}
        </div>
      </div>
    </SceneFrame>
  );
}
