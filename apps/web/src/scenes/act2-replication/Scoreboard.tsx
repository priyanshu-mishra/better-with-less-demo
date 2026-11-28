import { EmptyModule, ModelMark, ProvenanceTag, SceneFrame } from '@/design';
import { rampInk } from '@/design/charts';
import { useBundle } from '@/data/BundleProvider';
import { int, ms, paperPct, pct } from '@/data/format';
import { modelInfo, SMALL_LLM_IDS } from '@/data/models';
import { evalRows, paperProprietary, paperRows, rescoring } from '@/data/selectors';
import { useReducedMotion } from '@/stage/useReducedMotion';
import type { EvalModel, SceneProps, Table2Model, Table3Model } from '@/types';

const ORDER = ['prop_decoder', 'prop_encdec', 'prop_encoder', 'bm25_cross_encoder', 'esd', 'rulebased'] as const;
const PAPER_FAMILIES: Array<{ id: string; family: Table3Model['model'] }> = [
  { id: 'prop_decoder', family: 'Decoder-Only' },
  { id: 'prop_encdec', family: 'Encoder-Decoder' },
  { id: 'prop_encoder', family: 'Encoder-Only' },
];
const PAPER_LLMS = ['llama3_ft', 'flan_t5_ft', 'sbert_ootb'];

const OUR_COLS = 'grid-cols-[minmax(0,1fr)_56px_56px_64px] gap-x-m1 @q-m/scene:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_84px] @q-m/scene:gap-x-m2';
const PAPER_COLS = 'grid-cols-[minmax(0,1fr)_48px_56px_72px] gap-x-m1 @q-m/scene:grid-cols-[minmax(0,1.5fr)_56px_72px_84px] @q-m/scene:gap-x-m2';

function formatIndexTime(seconds: number | null | undefined): string {
  if (seconds == null || Number.isNaN(seconds)) return '–';
  if (seconds === 0) return '0 s';
  if (seconds < 1) return `${(seconds * 1000).toFixed(0)} ms`;
  return `${seconds.toFixed(2)} s`;
}

/** a measured accuracy: ink bar on the one ramp plus the number */
function AccCell({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-m1">
      <span className="hidden h-[16px] w-[64px] shrink-0 border-2 border-ink @q-xl/scene:inline-block" aria-hidden>
        <span className="block h-full bg-ink" style={{ width: `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%`, opacity: rampInk(value) }} />
      </span>
      <span className="label tabular-nums">{pct(value)}</span>
    </div>
  );
}

function BlockHead({ title, tags, cols, heads }: { title: string; tags: import("react").ReactNode; cols: string; heads: Array<[string, string]> }) {
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-m1 border-b-2 border-ink pb-[6px]">
        <h3 className="label">{title}</h3>
        <div className="flex items-center gap-m1">{tags}</div>
      </div>
      <div className={`grid ${cols} py-[4px]`} aria-hidden>
        {heads.map((h, i) => (
          <span key={h[0]} className={`label text-muted ${i > 0 && cols === PAPER_COLS ? 'text-right' : i === heads.length - 1 ? 'text-right' : ''}`}>
            <span className="@q-m/scene:hidden">{h[1]}</span>
            <span className="hidden @q-m/scene:inline">{h[0]}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * Act 2. Our numbers, next to the paper's, in two separate blocks that never share a column.
 * Step 0: the Writer in each block. Step 1: every model. Step 2: the honest deviation, computed from the two data sets.
 */
export default function Scoreboard({ step, mode, depth }: SceneProps) {
  const present = mode === 'present';
  /* presenter at phd depth: the stage has no room for both, so the secondary groups step aside for the phd table */
  const dense = present && depth === 'phd';
  const reduced = useReducedMotion();
  const { traces } = useBundle();

  const catalogSize = traces.meta.catalog_size;
  const rowsPerSplit = rescoring()?.meta?.rows_per_split;
  const all = evalRows() ?? [];
  const ours: EvalModel[] = ORDER.map((id) => all.find((m) => m.id === id)).filter((m): m is EvalModel => !!m);
  const llms: EvalModel[] = SMALL_LLM_IDS.map((id) => all.find((m) => m.id === id)).filter((m): m is EvalModel => !!m);

  const t2 = paperRows();
  const t3 = paperProprietary();
  const writer = ours.find((m) => m.id === 'prop_decoder');
  const translator = ours.find((m) => m.id === 'prop_encdec');
  const paperWriter = t3?.find((r) => r.model === 'Decoder-Only');
  const paperTranslator = t3?.find((r) => r.model === 'Encoder-Decoder');

  const oursInverted = !!(translator && writer && translator.acc_raw > writer.acc_raw);
  const paperWriterAhead = !!(paperWriter && paperTranslator && paperWriter.acc_raw > paperTranslator.acc_raw);
  const deviates = oursInverted && paperWriterAhead;
  const se = writer && rowsPerSplit ? Math.sqrt((writer.acc_raw * (1 - writer.acc_raw)) / rowsPerSplit) : undefined;

  const encoderDiscrepancy = t2?.find((r) => r.id === 'prop_encoder')?.discrepancy_note;
  const showAll = step >= 1;
  const showCallout = step >= 2;
  const fade = (on: boolean) => `${reduced ? '' : 'transition-opacity duration-d3 ease-programme'} ${on ? 'opacity-100' : 'opacity-0'}`;

  if (ours.length === 0) {
    return (
      <SceneFrame>
        <EmptyModule label="evaluation scoreboard" reason="eval_metrics.models missing from trace bundle" className="flex-1" />
      </SceneFrame>
    );
  }

  const rowPad = dense ? 'py-[2px]' : present ? 'py-[4px]' : 'py-[8px]';
  const hot = (id: string) => showCallout && deviates && (id === 'prop_decoder' || id === 'prop_encdec');

  return (
    <SceneFrame
      figureClassName={present ? 'gap-m2' : 'gap-m4'}
      phd={
        <div className="flex flex-col gap-m2">
          <div className="flex flex-wrap items-center justify-between gap-m2">
            <div className="flex flex-wrap items-center gap-m1">
              <span className="label text-ink">per-split accuracy, tail latency &amp; index time</span>
              <ProvenanceTag prov="live" />
              <ProvenanceTag prov="synthetic" />
            </div>
            <span className="label text-muted">{se != null && rowsPerSplit != null ? `±${(se * 100).toFixed(1)} pt standard error at ${int(rowsPerSplit)} rows per split (the writer's rawcleansed)` : ''}</span>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-label="per-split accuracy, tail latency, and index time"
            data-field="paper"
            className="overflow-x-auto border-2 border-ink bg-paper"
          >
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b-2 border-ink">
                  <th className="label px-m2 py-[4px] text-muted">model</th>
                  <th className="label px-m2 py-[4px] text-muted">rulebased</th>
                  <th className="label px-m2 py-[4px] text-muted">esd_rd</th>
                  <th className="label px-m2 py-[4px] text-muted">esd_zs</th>
                  <th className="label px-m2 py-[4px] text-muted">rawcleansed</th>
                  <th className="label px-m2 py-[4px] text-muted">p95</th>
                  <th className="label px-m2 py-[4px] text-muted">index</th>
                </tr>
              </thead>
              <tbody>
                {ours.map((m) => (
                  <tr key={m.id} className="border-b border-ink last:border-b-0">
                    <td className="px-m2 py-[2px] text-label font-semibold text-ink">{modelInfo(m.id).short}</td>
                    <td className="label px-m2 py-[2px] tabular-nums text-ink">{pct(m.acc_rule)}</td>
                    <td className="label px-m2 py-[2px] tabular-nums text-ink">{pct(m.acc_erd)}</td>
                    <td className="label px-m2 py-[2px] tabular-nums text-ink">{pct(m.acc_ezs)}</td>
                    <td className="label px-m2 py-[2px] tabular-nums text-ink">{pct(m.acc_raw)}</td>
                    <td className="label px-m2 py-[2px] tabular-nums text-ink">{ms(m.infer_ms_p95)}</td>
                    <td className="label px-m2 py-[2px] tabular-nums text-ink">{formatIndexTime(m.index_time_s)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {encoderDiscrepancy && (
            <div className="flex flex-wrap items-center gap-m1">
              <ProvenanceTag prov="paper" />
              <span className="text-body text-muted">within-paper note: {encoderDiscrepancy}</span>
            </div>
          )}
        </div>
      }
    >
      <div className={`grid min-h-0 grid-cols-1 gap-x-m4 gap-y-m4 @q-xl/scene:grid-cols-[1.5fr_1fr]`}>
        {/* OUR block */}
        <section aria-label="our replication">
          <BlockHead
            title={`our replication${catalogSize != null ? ` · ${int(catalogSize)} synthetic merchants` : ''}`}
            tags={<><ProvenanceTag prov="live" /><ProvenanceTag prov="synthetic" /></>}
            cols={OUR_COLS}
            heads={[['model', 'model'], ['rawcleansed', 'raw'], ['weighted', 'wtd'], ['p50', 'p50']]}
          />
          <ul className="border-b-2 border-ink">
            {ours.map((m) => {
              const visible = m.id === 'prop_decoder' || showAll;
              return (
                <li
                  key={m.id}
                  aria-hidden={!visible}
                  data-field={hot(m.id) ? 'paper' : undefined}
                  className={`grid ${OUR_COLS} items-center border-t-2 border-ink px-[4px] ${rowPad} ${fade(visible)} ${hot(m.id) ? 'bg-paper' : ''}`}
                >
                  <ModelMark modelId={m.id} size="sm" showFamily={false} showParams={false} />
                  <AccCell value={m.acc_raw} />
                  <AccCell value={m.weighted_acc} />
                  <span className="label text-right tabular-nums">{ms(m.infer_ms_p50)}</span>
                </li>
              );
            })}
          </ul>
          {!dense && llms.length > 0 && (
            <div className={`mt-m1 ${fade(showAll)}`} aria-hidden={!showAll}>
              <p className="label py-[2px] text-muted">small general llm, same rows. the full story is in the showdown.</p>
              <ul className="border-b-2 border-ink">
                {llms.map((m) => (
                  <li key={m.id} className={`grid ${OUR_COLS} items-center border-t-2 border-ink px-[4px] py-[2px]`}>
                    <span className="label truncate">{modelInfo(m.id).short}</span>
                    <AccCell value={m.acc_raw} />
                    <AccCell value={m.weighted_acc} />
                    <span className="label text-right tabular-nums">{ms(m.infer_ms_p50)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* PAPER block, never in the same column as ours */}
        <section aria-label="the paper" className="@q-xl/scene:border-l-2 @q-xl/scene:border-ink @q-xl/scene:pl-m4">
          <BlockHead
            title="the paper · jpmorgan traffic"
            tags={<ProvenanceTag prov="paper" />}
            cols={PAPER_COLS}
            heads={[['model', 'model'], ['raw', 'raw'], ['wtd.', 'wtd'], ['latency', 'ms']]}
          />
          {t3 && t3.length > 0 ? (
            <>
              <ul className="border-b-2 border-ink">
                {PAPER_FAMILIES.map(({ id, family }) => {
                  const row3 = t3.find((r) => r.model === family);
                  const row2: Table2Model | undefined = t2?.find((r) => r.id === id);
                  if (!row3) return null;
                  const visible = id === 'prop_decoder' || showAll;
                  return (
                    <li
                      key={id}
                      aria-hidden={!visible}
                      data-field={hot(id) ? 'paper' : undefined}
                      className={`grid ${PAPER_COLS} items-center border-t-2 border-ink px-[4px] ${rowPad} ${fade(visible)} ${hot(id) ? 'bg-paper' : ''}`}
                    >
                      <ModelMark modelId={id} size="sm" paramsM={row3.params_m} showFamily={false} showParams={false} />
                      <span className="label text-right tabular-nums">{pct(row3.acc_raw, 0)}</span>
                      <span className="label text-right tabular-nums">{row2 ? paperPct(row2.weighted_acc, 1) : pct(row3.acc_wt, 0)}</span>
                      <span className="label text-right tabular-nums">{ms(row3.infer_ms)}</span>
                    </li>
                  );
                })}
              </ul>
              {!dense && <div className={`mt-m1 ${fade(showAll)}`} aria-hidden={!showAll}>
                <p className="label py-[2px] text-muted">the paper's general llms. no raw split reported.</p>
                <ul className="border-b-2 border-ink">
                  {PAPER_LLMS.map((id) => {
                    const r = t2?.find((x) => x.id === id);
                    if (!r) return null;
                    return (
                      <li key={id} className={`grid ${PAPER_COLS} items-center border-t-2 border-ink px-[4px] py-[2px]`}>
                        <span className="label truncate">{modelInfo(id).short}</span>
                        <span className="label text-right text-muted">–</span>
                        <span className="label text-right tabular-nums">{paperPct(r.weighted_acc, 1)}</span>
                        <span className="label text-right tabular-nums">{ms(r.infer_ms)}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>}
            </>
          ) : (
            <EmptyModule label="paper tables" reason="table_3_proprietary missing from paper_data" />
          )}
        </section>
      </div>

      {/* step 2: the honest deviation, decided by the data */}
      {!dense && translator && writer && (
        <div role="note" aria-hidden={!showCallout} className={`border-t-2 border-ink pt-m1 ${fade(showCallout)}`}>
          <p className="max-w-[78ch] text-lead">
            {deviates ? (
              <>
                our translator beats our writer on the hard 20%: <span className="font-semibold tabular-nums">{pct(translator.acc_raw, 0)}</span> to{' '}
                <span className="font-semibold tabular-nums">{pct(writer.acc_raw, 0)}</span>. the paper has it the other way round: writer{' '}
                <span className="font-semibold tabular-nums">{pct(paperWriter!.acc_raw, 0)}</span>, translator{' '}
                <span className="font-semibold tabular-nums">{pct(paperTranslator!.acc_raw, 0)}</span>.
              </>
            ) : (
              <>
                on the hard 20%, our writer ({pct(writer.acc_raw, 0)}) and translator ({pct(translator.acc_raw, 0)}) rank the way the paper's do.
              </>
            )}
            {se != null && rowsPerSplit != null && (
              <span className="text-muted"> our rows carry about ±{(se * 100).toFixed(1)} points of error at {int(rowsPerSplit)} rows.</span>
            )}
          </p>
        </div>
      )}
    </SceneFrame>
  );
}
