import type { CSSProperties, ReactNode } from 'react';
import { modelInfo, ms, params, paperPct, pct, times, tally } from '@/data';
import { EmptyModule, Mark, Metric, ModelMark, SceneFrame } from '@/design';
import { BarChart, LogRuler, type BarDatum } from '@/design/charts';
import type { SceneProps } from '@/types';
import { Monolith3D } from './local/Monolith3D';
import { Panel } from './local/Panel';
import { receiptCells, receiptFacts, se, showdownData, type ShowdownData } from './derive';

const WRITER = 'prop_decoder';
const TRANSLATOR = 'prop_encdec';

/* ---------- small helpers ---------- */

const Pending = ({ what, reason = 'not in this bundle' }: { what: string; reason?: string }) => (
  <EmptyModule label={what} reason={reason} className="flex-1" />
);

/* ---------- step 0: the contenders ---------- */

function Contenders({ d }: { d: ShowdownData }) {
  const { writer, lora, zero, few, meta } = d;
  const llmParams = lora?.params_m ?? meta?.params_m ?? zero?.params_m ?? few?.params_m;
  if (!writer || llmParams == null) return <Pending what="the contenders" />;

  return (
    <div className="grid min-h-0 flex-1 grid-cols-1 gap-m3 @q-l/scene:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] @q-l/scene:grid-rows-[minmax(0,1fr)]">
      <Panel title="drawn to true volume" tags={['live']} className="!gap-m2">
        <Monolith3D llmParams={llmParams} writerParams={writer.params_m} />
        <p className="text-[19px] leading-snug">
          One monolith is {times(llmParams, writer.params_m)} the volume of the other. Same receipts, same ZIP-scoped directory snap.
        </p>
      </Panel>
      <Panel title="three ways to run the general model" tags={['live', 'synthetic']} className="!gap-m2">
        {meta ? (
          <ul className="flex flex-col gap-m2">
            {meta.variants.map((v) => (
              <li key={v.id} className="flex flex-col gap-[4px]">
                <ModelMark modelId={v.id} showParams={false} showFamily={false} />
                <p className="text-[19px] leading-snug text-ink-muted">{v.description}</p>
              </li>
            ))}
          </ul>
        ) : (
          <Pending what="llm variants" />
        )}
      </Panel>
    </div>
  );
}

/* ---------- steps 1-2: accuracy ---------- */

function accRows(d: ShowdownData, field: 'acc_raw' | 'weighted_acc', withLora: boolean, withTranslator: boolean): BarDatum[] {
  const mk = (id: string, e: ShowdownData['writer']): BarDatum => ({
    id,
    label: modelInfo(id).short,
    value: e ? e[field] : 0,
    valueLabel: e ? pct(e[field]) : undefined,
    modelId: id,
    pending: !e,
    pendingLabel: 'pending',
  });
  const rows: BarDatum[] = [mk(WRITER, d.writer)];
  if (withTranslator) rows.push(mk(TRANSLATOR, d.translator));
  rows.push(mk('small_llm_zeroshot', d.zero), mk('small_llm_fewshot', d.few));
  if (withLora) rows.push(mk('small_llm_lora', d.lora));
  return rows;
}

function Accuracy({ d, tuned }: { d: ShowdownData; tuned: boolean }) {
  const rowH = tuned ? 30 : 52;
  const pair = (field: 'acc_raw' | 'weighted_acc', title: string) => {
    const rows = accRows(d, field, tuned, tuned);
    return (
      <Panel title={title} tags={['live', 'synthetic']} className={tuned ? '!gap-m1' : ''}>
        <BarChart
          rows={rows}
          max={1}
          ticks={[0, 0.25, 0.5, 0.75, 1]}
          tickFormat={(v) => `${Math.round(v * 100)}%`}
          labelWidth={220}
          valueWidth={96}
          rowHeight={rowH}
          summary={`${title}: ${rows
            .map((r) => `${r.label} ${r.pending ? 'pending' : r.valueLabel}`)
            .join(', ')}`}
        />
      </Panel>
    );
  };
  return (
    <div className={`flex min-h-0 flex-1 flex-col ${tuned ? 'gap-m2' : 'gap-m3'}`}>
      <div className="grid grid-cols-1 gap-m3 @q-l/scene:grid-cols-2">
        {pair('acc_raw', 'rawcleansed accuracy, after the snap')}
        {pair('weighted_acc', 'weighted accuracy, four splits')}
      </div>
      {tuned && <TunedNote d={d} />}
    </div>
  );
}

function TunedNote({ d }: { d: ShowdownData }) {
  const { writer, lora, translator, llama, paperWriter, n } = d;
  if (!writer || !lora) return <EmptyModule label="LoRA run pending" reason="run make eval-llm to include Qwen2.5-0.5B + LoRA" />;
  const ahead = lora.acc_raw > writer.acc_raw;
  const paperAhead = !!llama && !!paperWriter && llama.weighted_acc > paperWriter.weighted_acc;
  const level = !!translator && !!n && Math.abs(lora.acc_raw - translator.acc_raw) <= se(translator.acc_raw, n);
  return (
    <Panel tags={['live', 'synthetic', 'paper']} className="!gap-m1">
      <p className="max-w-[96ch] text-[19px] leading-snug">
        {ahead ? (
          <>
            The fine-tuned LLM is more accurate: {pct(lora.acc_raw)} against The Writer's {pct(writer.acc_raw)} on Rawcleansed
            {' '}({pct(lora.weighted_acc)} vs {pct(writer.weighted_acc)} weighted)
            {paperAhead && llama && paperWriter ? (
              <>
                , just as the paper's fine-tuned Llama-3 8B was ({paperPct(llama.weighted_acc, 2)} vs {paperPct(paperWriter.weighted_acc, 2)}).
              </>
            ) : (
              '.'
            )}
          </>
        ) : (
          <>The fine-tuned LLM does not beat The Writer here: {pct(lora.acc_raw)} against {pct(writer.acc_raw)} on Rawcleansed.</>
        )}
        {level && translator && <> It is statistically level with The Translator ({pct(translator.acc_raw)}), within one standard error.</>}
      </p>
      <p className="text-[19px] font-semibold leading-snug">
        Comparable accuracy at a fraction of the size, latency and cost, not "small is always more accurate".
      </p>
    </Panel>
  );
}

/* ---------- step 3: it leans on the directory ---------- */

function Snap({ d }: { d: ShowdownData }) {
  const rows: BarDatum[] = [];
  const add = (id: string, e: ShowdownData['zero']) => {
    const info = modelInfo(id);
    rows.push({
      id: `${id}-exact`,
      label: `${info.short.replace('qwen2.5-0.5b ', '')} · string exact`,
      value: e?.acc_raw_exact ?? 0,
      valueLabel: e?.acc_raw_exact != null ? pct(e.acc_raw_exact, 0) : undefined,
      modelId: id,
      pattern: 'outline',
      pending: !e || e.acc_raw_exact == null,
      pendingLabel: !e ? 'pending' : 'not measured',
    });
    rows.push({
      id: `${id}-snap`,
      label: `${info.short.replace('qwen2.5-0.5b ', '')} · after snap`,
      value: e?.acc_raw ?? 0,
      valueLabel: e ? pct(e.acc_raw) : undefined,
      modelId: id,
      pending: !e,
      pendingLabel: 'pending',
    });
  };
  add('small_llm_zeroshot', d.zero);
  add('small_llm_fewshot', d.few);
  add('small_llm_lora', d.lora);
  if (d.writer) rows.push({ id: 'writer', label: 'the writer · after snap', value: d.writer.acc_raw, valueLabel: pct(d.writer.acc_raw), modelId: WRITER });
  const exactLora = d.lora?.acc_raw_exact;
  return (
    <div className="grid min-h-0 flex-1 grid-cols-1 gap-m3 @q-l/scene:grid-cols-[minmax(0,7fr)_minmax(0,4fr)]">
      <Panel title="rawcleansed: exact string before the snap, then after" tags={['live', 'synthetic']} className="!gap-m1">
        <BarChart
          rows={rows}
          max={1}
          ticks={[0, 0.25, 0.5, 0.75, 1]}
          tickFormat={(v) => `${Math.round(v * 100)}%`}
          labelWidth={260}
          valueWidth={96}
          rowHeight={34}
          summary="Exact string match before the directory snap versus accuracy after it, for the three Qwen variants and The Writer."
        />
      </Panel>
      <Panel title="what the snap does" tags={['live']} className="!gap-m1">
        <p className="text-[22px] font-semibold leading-snug">Every model's raw guess is snapped to a real merchant in that ZIP. The general model needs the snap far more.</p>
        {d.zero && d.few && (
          <p className="text-[19px] leading-snug">
            Zero-shot and few-shot get {pct(d.zero.acc_raw_exact ?? 0, 0)} of Rawcleansed rows exactly right as written.
            {exactLora != null && d.lora && <> Even LoRA is exact on only {pct(exactLora, 0)}; the snap lifts it to {pct(d.lora.acc_raw)}.</>}
          </p>
        )}
        <p className="text-[19px] leading-snug text-ink-muted">
          It often writes a plausible brand ("Walmart Supercenter") that the ZIP directory then corrects.
        </p>
      </Panel>
    </div>
  );
}

/* ---------- step 4: size, speed, and honest latency note ---------- */

function logParams(pm: number): number {
  return Math.log10(pm * 1e6) - 5;
}

function SizeSpeed({ d, part }: { d: ShowdownData; part: 'charts' | 'honest' }) {
  const { writer, translator, lora, zero, few, llama, paperWriter } = d;
  const llmParams = lora?.params_m ?? d.meta?.params_m ?? zero?.params_m;
  if (!writer || llmParams == null) return <Pending what="size and speed" />;

  const sizeRows: BarDatum[] = [
    { id: 'w', label: 'the writer', value: logParams(writer.params_m), valueLabel: params(writer.params_m), modelId: WRITER },
    ...(translator ? [{ id: 't', label: 'the translator', value: logParams(translator.params_m), valueLabel: params(translator.params_m), modelId: TRANSLATOR }] : []),
    { id: 'q', label: 'qwen2.5-0.5b', value: logParams(llmParams), valueLabel: params(llmParams), modelId: 'small_llm_lora' },
    ...(llama ? [{ id: 'l', label: 'llama-3 8b (paper)', value: logParams(llama.params_m), valueLabel: params(llama.params_m), modelId: 'llama3_ft' }] : []),
  ];

  const marks = [
    { id: 'w', label: 'writer', value: writer.infer_ms_p50, modelId: WRITER },
    ...(translator ? [{ id: 't', label: 'translator', value: translator.infer_ms_p50, modelId: TRANSLATOR }] : []),
    ...(zero ? [{ id: 'z', label: 'zero-shot', value: zero.infer_ms_p50, modelId: 'small_llm_zeroshot' }] : []),
    ...(few ? [{ id: 'f', label: 'few-shot', value: few.infer_ms_p50, modelId: 'small_llm_fewshot' }] : []),
    ...(lora ? [{ id: 'l', label: 'lora', value: lora.infer_ms_p50, modelId: 'small_llm_lora' }] : []),
  ];

  const ourGap = lora ? lora.infer_ms_p50 / writer.infer_ms_p50 : undefined;
  const paperGap = llama && paperWriter ? llama.infer_ms / paperWriter.infer_ms : undefined;
  const bothTrain = writer.train_s != null && lora?.train_s != null;
  const compactMetricStyle = { '--t-figure': '56px' } as CSSProperties;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-m2">
      {part === 'charts' && <div className="grid min-h-0 flex-1 grid-cols-1 gap-m3 @q-l/scene:grid-cols-2 @q-l/scene:grid-rows-[minmax(0,1fr)]">
        <Panel title={`parameters, log scale · ${times(llmParams, writer.params_m)}`} tags={['live', 'synthetic', 'paper']} className="!gap-m1">
          <BarChart
            rows={sizeRows}
            max={5}
            ticks={[0, 1, 2, 3, 4, 5]}
            tickFormat={(v) => params(10 ** (v + 5) / 1e6)}
            labelWidth={190}
            valueWidth={88}
            rowHeight={56}
            summary={`Parameter counts on a log scale: ${sizeRows.map((r) => `${r.label} ${r.valueLabel}`).join(', ')}.`}
          />
        </Panel>
        <Panel title="median latency per receipt, log scale" tags={['live', 'synthetic']} className="!gap-m1">
          <LogRuler
            marks={marks}
            domain={[10, 1000]}
            sla={100}
            labelPx={16}
            summary={`Median latency per receipt: ${marks.map((m) => `${m.label} ${ms(m.value)}`).join(', ')}. The budget is 100 ms.`}
          />
        </Panel>
      </div>}

      {part === 'honest' && <div className="grid min-h-0 flex-1 grid-cols-1 gap-m3 @q-l/scene:grid-cols-2 @q-l/scene:grid-rows-[minmax(0,1fr)]">
        <Panel title="honest latency note · our m4 laptop" tags={['live', 'synthetic']} className="!gap-m1">
          {lora ? (
            <>
              <div style={compactMetricStyle} className="flex flex-wrap items-baseline gap-x-m4 gap-y-m1">
                <Metric value={ms(lora.infer_ms_p50)} prov="live" label="qwen lora p50" />
                <Metric value={ms(writer.infer_ms_p50)} prov="live" label="the writer p50" />
                {bothTrain && (
                  <Metric value={`${Math.round(lora.train_s!)}s vs ${Math.round(writer.train_s!)}s`} prov="live" label="train time" />
                )}
              </div>
              <p className="text-lead font-semibold">
                {ourGap != null && paperGap != null && ourGap < paperGap ? `The gap is only ${ourGap.toFixed(1)}× here.` : `The gap is ${ourGap?.toFixed(1)}× here.`}
              </p>
              {ourGap != null && paperGap != null && ourGap < paperGap && (
                <ul className="flex list-none flex-col gap-[4px] text-body">
                  <li>Batch size one on a single laptop's MPS GPU.</li>
                  <li>A 0.5B model, not 8B.</li>
                  <li>No production load.</li>
                </ul>
              )}
            </>
          ) : (
            <EmptyModule label="LoRA latency pending" reason="run make eval-llm to measure Qwen2.5-0.5B + LoRA latency" />
          )}
        </Panel>
        <Panel title="the paper · g4dn.2xlarge, llama-3 8b" tags={['paper']} className="!gap-m1">
          {llama && paperWriter ? (
            <>
              <div style={compactMetricStyle} className="flex flex-wrap items-baseline gap-x-m4 gap-y-m1">
                <Metric value={ms(llama.infer_ms)} prov="paper" label="llama-3 8b" />
                <Metric value={ms(paperWriter.infer_ms)} prov="paper" label="the writer" />
              </div>
              <p className="text-body">
                {paperGap?.toFixed(1)}× slower ({ms(llama.infer_ms)}{llama.infer_ms > 100 ? ', over the 100 ms SLA' : ''}) · run ${llama.infer_cost_per_1m} vs ${paperWriter.infer_cost_per_1m}/1M.
              </p>
            </>
          ) : (
            <Pending what="paper latency and cost" />
          )}
        </Panel>
      </div>}
    </div>
  );
}

/* ---------- step 5: per receipt ---------- */

const RECEIPT_IDS = [WRITER, 'small_llm_zeroshot', 'small_llm_fewshot', 'small_llm_lora'] as const;

function Receipts({ d }: { d: ShowdownData }) {
  const presets = d.presets;
  if (!presets || presets.length === 0) return <Pending what="quiz receipts" />;
  const facts = receiptFacts(presets);
  const cols = '@q-l/scene:grid-cols-[minmax(0,1.15fr)_repeat(4,minmax(0,1fr))]';
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-m1">
      <Panel tags={['live', 'synthetic']} className="!gap-m1">
        <div
          tabIndex={0}
          role="region"
          aria-label="per-receipt comparison table"
          className="overflow-x-auto overflow-y-hidden focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-ink"
        >
          <div className={`hidden gap-m2 @q-l/scene:grid ${cols}`}>
            <span />
            {RECEIPT_IDS.map((id) => {
              const t = tally(id, presets);
              return (
                <div key={id} className="flex items-center justify-between gap-m1 border-b-2 border-ink pb-[2px]">
                  <span className="text-[19px] font-semibold leading-tight">{modelInfo(id).short.replace('qwen2.5-0.5b ', 'qwen ')}</span>
                  <span className="label tabular-nums">{t.total > 0 ? `${t.right} of ${t.total}` : 'pending'}</span>
                </div>
              );
            })}
          </div>
          <ol className="flex flex-col divide-y-2 divide-ink">
            {presets.map((p, qi) => (
              <li key={p.id} className={`grid grid-cols-1 gap-m1 py-[4px] first:pt-0 last:pb-0 @q-l/scene:items-center @q-l/scene:gap-m2 ${cols}`}>
                <p className="flex min-w-0 flex-col gap-[2px]">
                  <span className="flex items-baseline gap-m1">
                    <span className="label text-muted">Q{qi + 1}</span>
                    <span className="break-words font-mono text-[18px] font-medium leading-tight [overflow-wrap:anywhere]">{p.raw_text}</span>
                  </span>
                  <span className="label text-muted">zip {p.zip_code} · {p.ground_truth_name}</span>
                </p>
                {receiptCells(p, RECEIPT_IDS).map((c) => (
                  <Cell
                    key={c.modelId}
                    c={c}
                    hi={
                      (qi === 1 && facts.q2holds && (c.modelId === WRITER || c.modelId === 'small_llm_lora')) ||
                      (qi === 2 && facts.q3holds && c.modelId.startsWith('small_llm'))
                    }
                  />
                ))}
              </li>
            ))}
          </ol>
        </div>
      </Panel>
      {(facts.q2holds || facts.q3holds) && (
        <Panel className="!gap-m1">
          <div className="grid grid-cols-1 gap-x-m3 gap-y-[4px] @q-l/scene:grid-cols-2">
            {facts.q2holds && facts.q2.preset && facts.writer2 && facts.lora2 && (
              <p className="text-[19px] leading-snug">
                <span className="font-semibold">Q2.</span> Writer "{facts.writer2.predicted_name}" → {facts.writer2.matched_merchant_name}; LoRA "{facts.lora2.predicted_name}" → {facts.lora2.matched_merchant_name}.
              </p>
            )}
            {facts.q3holds && facts.q3.preset && (
              <p className="text-[19px] leading-snug">
                <span className="font-semibold">Q3.</span> All three Qwen variants miss{facts.writer3ok ? '; The Writer reads Netflix' : ''}.
              </p>
            )}
          </div>
        </Panel>
      )}
    </div>
  );
}

function Cell({ c, hi }: { c: ReturnType<typeof receiptCells>[number]; hi: boolean }) {
  const t = c.trace;
  const name = modelInfo(c.modelId).short.replace('qwen2.5-0.5b ', 'qwen ');
  return (
    // data-field="sage" re-inks the highlight navy on its sage ground (the blue act otherwise inks white).
    <div
      data-field={hi ? 'sage' : undefined}
      className={`flex min-w-0 items-start gap-[6px] border-2 px-[6px] py-[4px] ${hi ? 'border-ink bg-sage theatre:bg-ink/10' : 'border-transparent'}`}
    >
      {t ? <Mark ok={c.ok} size={24} label={c.ok ? 'correct' : 'wrong'} /> : <span className="h-[32px] w-[32px] shrink-0 border-2 border-dashed border-muted" aria-label="pending" />}
      <div className="flex min-w-0 flex-col gap-[2px]">
        <span className="label text-muted @q-l/scene:hidden">{name}</span>
        {t ? (
          <>
            <span className="break-words font-mono text-[16px] leading-tight text-ink-muted [overflow-wrap:anywhere] present:text-[18px]">
              {t.predicted_name}
            </span>
            <span className="text-[19px] font-semibold leading-tight">→ {t.matched_merchant_name}</span>
          </>
        ) : (
          <span className="text-[19px] leading-tight text-ink-muted">pending</span>
        )}
      </div>
    </div>
  );
}

/* ---------- PhD depth ---------- */

function Phd({ d, step }: { d: ShowdownData; step: number }) {
  const { meta } = d;
  if (!meta) return <p className="text-body text-ink-muted">llm_meta is missing from this bundle.</p>;
  const lora = meta.variants.find((v) => v.id === 'small_llm_lora');
  const rank = lora?.description.match(/r\s*=\s*(\d+)/)?.[1];
  const fp16 = /fp16/i.test(meta.note) && /MPS/i.test(meta.note);
  const conf = meta.note.split(/(?<=\.)\s+/).find((s) => /^Confidence/i.test(s));
  const block = (title: string, text: string) => (
    <div className="flex min-w-0 flex-col gap-[4px]">
      <p className="label text-muted">{title}</p>
      <pre className="whitespace-pre-wrap break-words border-2 border-ink p-m1 font-mono text-[16px] leading-snug text-ink present:text-[18px]">{text}</pre>
    </div>
  );
  if (step === 0)
    return (
      <div className="grid gap-m2 @q-l/scene:grid-cols-2">
        {block('prompt, as sent', meta.prompt_example)}
        {meta.prompt_example_chat_template && block('after the qwen chat template', meta.prompt_example_chat_template)}
      </div>
    );
  if (step <= 2)
    return (
      <p className="text-body">
        {rank ? `LoRA r=${rank} (${lora?.description})` : lora?.description}
        {fp16 ? ' Run in fp16 on Apple MPS, batch size one, greedy decoding.' : ''}
      </p>
    );
  if (step === 3)
    return (
      <p className="text-body">
        {conf ?? 'Confidence is mean generated-token probability (uncalibrated).'} The snap uses the same BM25 as The Writer, so accuracy compares generators, not retrieval.
      </p>
    );
  if (step >= 6) return block('prompt for the Q2 receipt, as sent', meta.prompt_example);
  return block('llm_meta.note, verbatim', meta.note);
}

/* ---------- scene ---------- */

export default function Showdown({ step }: SceneProps) {
  const d = showdownData();
  const { writer, lora, zero, few, meta } = d;
  const llmParams = lora?.params_m ?? meta?.params_m ?? zero?.params_m;

  const leads: ReactNode[] = [
    writer && llmParams != null ? (
      <>
        We test our {params(writer.params_m)} Writer against a {times(llmParams, writer.params_m)} larger Qwen2.5-0.5B-Instruct (zero-shot, few-shot, LoRA) on the same receipts and ZIP directory.
      </>
    ) : (
      'We pit a compact specialist against a general LLM on the exact same receipts and ZIP directory.'
    ),
    writer && zero && few ? (
      <>
        Untuned, zero-shot ({pct(zero.acc_raw)}) and few-shot ({pct(few.acc_raw)}) lose clearly to The Writer ({pct(writer.acc_raw)}).
      </>
    ) : (
      'Untuned, the general model loses clearly.'
    ),
    lora && writer && lora.acc_raw > writer.acc_raw ? (
      <>
        Tuned with LoRA, Qwen edges ahead ({pct(lora.acc_raw)} vs {pct(writer.acc_raw)}) as the paper's Llama-3 8B did.
      </>
    ) : (
      'Tuned with LoRA, we compare the general model against our specialists.'
    ),
    'Exact string match before vs after ZIP-BM25 snapping shows the LLM leans heavily on the directory.',
    writer && llmParams != null ? (
      <>
        {writer.infer_ms_p50 < 100 ? `The Writer's median is ${ms(writer.infer_ms_p50)}, inside the 100 ms budget, at ` : 'The Writer is '}{times(llmParams, writer.params_m)} fewer parameters.
      </>
    ) : (
      'With accuracy close, size, latency, and cost decide which model ships.'
    ),
    'Our latency gap is small and the paper\'s is not. The reasons are below.',
    'The four quiz receipts, same snap, verbatim outputs, misses included.',
  ];

  let figure: ReactNode;
  switch (step) {
    case 0:
      figure = <Contenders d={d} />;
      break;
    case 1:
      figure = <Accuracy d={d} tuned={false} />;
      break;
    case 2:
      figure = <Accuracy d={d} tuned />;
      break;
    case 3:
      figure = <Snap d={d} />;
      break;
    case 4:
      figure = <SizeSpeed d={d} part="charts" />;
      break;
    case 5:
      figure = <SizeSpeed d={d} part="honest" />;
      break;
    default:
      figure = <Receipts d={d} />;
  }

  return (
    <SceneFrame lead={leads[Math.min(step, leads.length - 1)]} phd={<Phd d={d} step={step} />}>
      {figure}
    </SceneFrame>
  );
}
