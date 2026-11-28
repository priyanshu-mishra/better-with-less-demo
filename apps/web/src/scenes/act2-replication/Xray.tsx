import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, EmptyModule, Glyph, ProvenanceTag, SceneFrame } from '@/design';
import { DescriptorField, cellsFromAttention, cellsFromNoiseTags, type DescriptorCell } from '@/design/assembly';
import { useBundle } from '@/data/BundleProvider';
import { merchantGlyph } from '@/data/merchants';
import { modelInfo } from '@/data/models';
import { QUIZ } from '@/data/quiz';
import { runArena, useLive } from '@/data/live';
import { getPreset, isCorrect, quizPresets, tally } from '@/data/selectors';
import { useSceneKeys } from '@/stage/useKeys';
import { useReducedMotion } from '@/stage/useReducedMotion';
import type { ArenaRun, Preset, SceneProps, TraceModel } from '@/types';
import { FrameHeader, ModelFrame } from './local/ModelFrame';
import { ReceiptPicker, type PickerItem } from '@/design/ReceiptPicker';
import { WriterSteps } from './local/WriterSteps';

/** Every reader, in the order the brief shows them. Qwen variants live in the showdown. */
const READERS = ['prop_decoder', 'prop_encdec', 'prop_encoder', 'bm25_cross_encoder', 'esd', 'rulebased', 'small_llm_zeroshot', 'small_llm_fewshot', 'small_llm_lora'] as const;
const WRITER = 'prop_decoder';

/* short readable picker labels for the paper's eight examples */
const SHORT: Record<string, string> = {
  ex_panera: 'panera',
  ex_hsn: 'hsn',
  ex_msft: 'microsoft',
  ex_swa: 'swa',
  ex_famexp: 'fam exp',
  ex_googl: 'googl',
  ex_bluebottle: 'blue bottle',
  ex_traderjoes: "tj's",
};
const shortName = (id: string, name: string) => SHORT[id] ?? name.split(/\s+/)[0].toLowerCase();

/**
 * Act 2. One receipt, every reader. Step 0 shows the receipt, step 1 reveals each model's real answer, step 2 marks the
 * fastest reader that was right and the reader that was right most often across all twelve receipts.
 * All twelve presets work offline from the static traces; a typed-in receipt runs on the live engine when it is online.
 */
export default function Xray({ step, mode, depth }: SceneProps) {
  const present = mode === 'present';
  const dense = present && depth === 'phd';
  const reduced = useReducedMotion();
  const { traces, paper } = useBundle();
  const live = useLive();

  const quiz = quizPresets();
  const quizIds = useMemo(() => new Set<string>(QUIZ.map((q) => q.presetId)), []);
  const paperPresets = useMemo(() => traces.presets.filter((p) => !quizIds.has(p.id)), [traces.presets, quizIds]);
  const allPresets: Preset[] = useMemo(() => [...(quiz ?? []), ...paperPresets], [quiz, paperPresets]);

  const [pickedId, setPickedId] = useState<string>(QUIZ[1].presetId);
  const preset = getPreset(pickedId) ?? allPresets[0];

  /* typed-in receipt on the live engine (optional bonus) */
  const [typed, setTyped] = useState('');
  const [typedZip, setTypedZip] = useState('');
  const [run, setRun] = useState<ArenaRun | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const typedInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setRun(null);
    setFailed(false);
  }, [pickedId]);

  const submitLive = async () => {
    const rawText = typed.trim();
    if (!rawText) return;
    setBusy(true);
    setFailed(false);
    const out = await runArena({ apiBaseUrl: live.baseUrl, useLive: true, rawText, zipCode: typedZip.trim() || preset?.zip_code || '', trie: false });
    setBusy(false);
    if (out && out.source === 'live') setRun(out);
    else {
      setRun(null);
      setFailed(true);
    }
  };

  const items = (list: Preset[], keyFrom: number, quizMode: boolean): PickerItem[] =>
    list.map((p, i) => {
      const k = keyFrom + i;
      return {
        id: p.id,
        label: quizMode ? `Q${QUIZ.findIndex((q) => q.presetId === p.id) + 1}` : shortName(p.id, p.ground_truth_name),
        glyph: merchantGlyph(p.ground_truth_name),
        title: quizMode ? `quiz ${QUIZ.findIndex((q) => q.presetId === p.id) + 1}: ${p.raw_text}` : `${p.ground_truth_name}: ${p.raw_text}`,
        key: k <= 9 ? String(k) : undefined,
      };
    });
  const quizItems = items(quiz ?? [], 1, true);
  const paperItems = items(paperPresets, (quiz?.length ?? 0) + 1, false);
  const order = [...quizItems, ...paperItems].map((p) => p.id);

  const pickAt = (n: number) => order[n] && setPickedId(order[n]);
  const nudge = (d: number) => {
    const i = order.indexOf(pickedId);
    setPickedId(order[(i + d + order.length) % order.length]);
  };
  useSceneKeys({
    '1': () => pickAt(0),
    '2': () => pickAt(1),
    '3': () => pickAt(2),
    '4': () => pickAt(3),
    '5': () => pickAt(4),
    '6': () => pickAt(5),
    '7': () => pickAt(6),
    '8': () => pickAt(7),
    '9': () => pickAt(8),
    '[': () => nudge(-1),
    ']': () => nudge(1),
  });

  if (!preset) {
    return (
      <SceneFrame>
        <EmptyModule label="receipts" reason="the trace bundle has no presets" className="flex-1" />
      </SceneFrame>
    );
  }

  const usingLive = !!run;
  const raw = usingLive ? run!.raw_text : preset.raw_text;
  const zip = usingLive ? run!.zip_code : preset.zip_code;
  const models: TraceModel[] = usingLive ? run!.models : preset.models;
  /* a typed receipt is only judged when the engine knows its ground truth (it matches one of our presets) */
  const judge: Preset | undefined = usingLive
    ? run!.ground_truth_id
      ? ({ ...preset, ground_truth_id: run!.ground_truth_id, ground_truth_name: run!.ground_truth_name ?? '' } as Preset)
      : undefined
    : preset;
  const truth = usingLive ? run!.ground_truth_name : preset.ground_truth_name;

  /* cells: the paper's own noise tags for its examples, attention for the rest */
  const cells: DescriptorCell[] | undefined = (() => {
    if (usingLive) return undefined;
    const ex = paper.table_1_examples.find((e) => e.id === preset.id);
    if (ex) return cellsFromNoiseTags(preset.raw_text, ex.noise_tags);
    if (preset.attention) return cellsFromAttention(preset.raw_text, preset.attention);
    return undefined;
  })();

  const rows = READERS.map((id) => {
    const trace = models.find((m) => m.id === id);
    const ok = judge && trace ? isCorrect(trace, judge) : undefined;
    return { id, trace, ok, t: tally(id, allPresets) };
  });

  const revealed = step >= 1;
  const showLit = step >= 2;
  /* fastest reader among those that were right, and the reader(s) right most often over all twelve */
  const rightRows = rows.filter((r) => r.ok && r.trace);
  const fastest = rightRows.length ? rightRows.reduce((a, b) => (b.trace!.latency_ms < a.trace!.latency_ms ? b : a)).id : undefined;
  const bestRight = Math.max(0, ...rows.map((r) => r.t.right));
  const mostRight = new Set(rows.filter((r) => r.t.total > 0 && r.t.right === bestRight).map((r) => r.id));

  const writer = models.find((m) => m.id === WRITER);

  const receiptSize = present ? (step === 0 ? 'hero' : 'sm') : 'md';

  const lead = showLit
    ? 'fastest reader that was right, and the reader that was right most often across all 12 receipts.'
    : 'same raw receipt, nine readers side by side: verbatim output, ZIP-directory snap, confidence, and latency.';

  return (
    <SceneFrame
      lead={present ? undefined : lead}
      figureClassName={present ? 'gap-[8px]' : 'gap-m3'}
      phd={
        <div className="flex flex-col gap-m1">
          <div>
            <p className="label mb-[4px] reader:block present:sr-only">the writer, token by token ({usingLive ? 'live' : 'trace'})</p>
            <WriterSteps trace={writer} />
          </div>
          <ul className="grid grid-cols-1 gap-x-m3 gap-y-[2px] @q-xl/scene:grid-cols-3" aria-label="gate">
            {rows.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-x-[8px]">
                <Glyph name={r.trace?.passed_gate ? 'check' : 'cross'} size={24} />
                <span className="label whitespace-nowrap">{modelInfo(r.id).short.replace('bm25 → cross-encoder', 'bm25 → ce')}</span>
                <span className="font-mono text-label tabular-nums">
                  conf {r.trace ? r.trace.confidence.toFixed(2) : '–'} · sim {r.trace ? r.trace.similarity.toFixed(2) : '–'}
                </span>
              </li>
            ))}
          </ul>
        </div>
      }
    >
      <div className={`flex min-h-0 flex-1 flex-col ${present ? 'gap-[4px]' : 'gap-m3'}`}>
        <ReceiptPicker quiz={quizItems} paper={paperItems} value={pickedId} onChange={setPickedId} />

        <div className="flex flex-wrap items-end gap-x-m4 gap-y-[6px]">
          <div className="min-w-0 flex-1 basis-[420px]">
            <DescriptorField text={raw} zip={zip} cells={cells} size={receiptSize} model={WRITER} className={reduced ? '' : 'transition-all duration-d3'} />
            <div className="mt-[2px] flex flex-wrap items-center gap-m1">
              {usingLive && <ProvenanceTag prov="live">live engine</ProvenanceTag>}
              <p className="label text-muted">
                {usingLive ? 'typed in, run on the live engine' : cells ? 'the receipt as printed, noise marked' : 'the receipt as printed'}
              </p>
            </div>
          </div>
          <div className={`flex items-center gap-m2 transition-opacity duration-d3 ${revealed ? 'opacity-100' : 'opacity-0'}`} aria-hidden={!revealed}>
            {truth && (
              <>
                <span className={`grid shrink-0 place-items-center border-2 border-ink bg-paper ${present ? 'h-m6 w-m6' : 'h-m8 w-m8'}`}>
                  <Glyph name={merchantGlyph(truth)} size={present ? 32 : 48} />
                </span>
                <div>
                  <p className="label text-muted">the bank's answer</p>
                  <p className={present ? 'text-lead font-semibold leading-tight' : 'text-heading'}>{truth}</p>
                </div>
              </>
            )}
          </div>
        </div>

        <div tabIndex={0} role="region" aria-label="every reader's answer" className="min-h-0 flex-1 overflow-y-auto">
          <FrameHeader />
          <ul className="border-b-2 border-ink" aria-label="every reader's answer" data-frames>
            {rows.filter((_, i) => !dense || i < 3).map((r, i) => (
              <ModelFrame
                key={r.id}
                modelId={r.id}
                trace={r.trace}
                ok={r.ok}
                revealed={revealed}
                delay={reduced ? 0 : i * 90}
                tallyText={r.t.total ? `${r.t.right} / ${r.t.total}` : undefined}
                lit={showLit && (r.id === fastest || mostRight.has(r.id))}
                chips={showLit ? [...(r.id === fastest ? ['fastest right'] : []), ...(mostRight.has(r.id) ? ['most right'] : [])] : []}
                compact={present}
                dense={dense || present}
              />
            ))}
          </ul>
        </div>

        <div className={`mt-auto shrink-0 ${dense || (present && !live.online) ? 'hidden' : ''}`}>
          {live.online ? (
            <form
              className="flex flex-wrap items-center gap-m2"
              onSubmit={(e) => {
                e.preventDefault();
                void submitLive();
              }}
            >
              <input
                ref={typedInput}
                aria-label="type a receipt, run on the live engine"
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                placeholder={`live engine: type a receipt, e.g. ${preset.raw_text}`}
                spellCheck={false}
                className={`${present ? 'h-[40px]' : 'h-[48px]'} min-w-0 flex-1 basis-[280px] border-2 border-ink bg-paper px-m2 font-mono text-mono text-ink placeholder:text-muted`}
              />
              <input
                aria-label="zip code"
                value={typedZip}
                onChange={(e) => setTypedZip(e.target.value)}
                placeholder={`zip ${preset.zip_code}`}
                inputMode="numeric"
                maxLength={5}
                className={`${present ? 'h-[40px]' : 'h-[48px]'} w-[160px] border-2 border-ink bg-paper px-m2 font-mono text-mono text-ink placeholder:text-muted`}
              />
              <Button type="submit" className={present ? '!h-[40px] !py-0' : '!h-[48px]'} disabled={busy || !typed.trim()}>
                {busy ? 'reading…' : 'read it live'}
              </Button>
              {run && (
                <Button variant="secondary" className={present ? '!h-[40px] !py-0' : '!h-[48px]'} onClick={() => setRun(null)}>
                  back to the trace
                </Button>
              )}
              {failed && <span className="label text-fail-ink">the live engine did not answer; showing the static trace.</span>}
            </form>
          ) : (
            <div
              role="group"
              aria-label="live engine offline: press L to connect a live engine"
              className="flex flex-wrap items-center gap-x-m2 border-2 border-dashed border-muted px-m2 py-[4px] text-muted"
            >
              <span className="label">live engine offline</span>
              <span className="text-body">press L to connect a live engine</span>
            </div>
          )}
        </div>
      </div>
    </SceneFrame>
  );
}
