import { useMemo, useState } from 'react';
import { EmptyModule, Mark, ModelMark, SceneFrame } from '@/design';
import { DescriptorField, cellsFromAttention } from '@/design/assembly';
import { Pictogram } from '@/design/pictograms';
import { QUIZ, getPreset, isCorrect, merchantGlyph, modelInfo, pct, rescoring, tally, useBundle } from '@/data';
import { useSceneKeys } from '@/stage/useKeys';
import type { Preset, SceneProps, TraceModel } from '@/types';
import { norm, quizOptions, quizPresetList, writerPaths, type WriterPath } from './local/paths';

/* votes are the digits 1-4: the letter d belongs to the global depth toggle, which a scene key would shadow */
const LETTERS = ['1', '2', '3', '4'] as const;
type Votes = Record<number, number[]>;

/** Bar of what the room said; width is the share of the largest count so it reads at ten metres. */
function VoteBar({ n, max }: { n: number; max: number }) {
  return (
    <span aria-hidden className="block h-[8px] w-full bg-paper">
      <span
        className="block h-full bg-ink"
        style={{ width: max > 0 ? `${(n / max) * 100}%` : 0, transition: 'width var(--d2) var(--ease)' }}
      />
    </span>
  );
}

function PathLine({ p }: { p: WriterPath }) {
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-m2 border-t-2 border-ink py-m1 first:border-t-0">
      <div className="min-w-0">
        <p className="label">
          {p.label} <span className="font-normal normal-case tracking-normal text-muted">· {p.blurb}</span>
        </p>
        {p.present ? (
          <>
            <p className="mt-[4px] break-words font-mono text-mono">
              {p.id === 'rescore' ? p.matched : p.generated || '(nothing)'}
              {p.id === 'rescore' && p.prob != null && <span className="text-muted"> · {pct(p.prob)} of the zip's probability</span>}
            </p>
            {p.id !== 'rescore' && (
              <p className="text-body">
                {p.matched ? (
                  <>
                    <span aria-hidden>→ </span>
                    {p.matched}
                    {p.snapped && <span className="label ml-m1 border-2 border-dashed border-ink px-[8px] py-[2px] align-middle">not a real name, snapped by bm25</span>}
                  </>
                ) : (
                  <span className="text-muted">no catalogue match</span>
                )}
              </p>
            )}
          </>
        ) : (
          <p className="text-body text-muted">no recorded run</p>
        )}
      </div>
      {p.present && <Mark ok={p.ok} size={32} label={p.ok ? `${p.label}: right` : `${p.label}: wrong`} />}
    </li>
  );
}

function ReaderLine({ t, preset }: { t: TraceModel; preset: Preset }) {
  const ok = isCorrect(t, preset);
  const out = t.predicted_name?.trim();
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-m2 gap-y-[2px] border-t-2 border-ink py-[4px] first:border-t-0 @q-m/scene:grid-cols-[minmax(0,15rem)_minmax(0,1fr)_auto]" style={{ ['--t-body' as string]: '19px' }}>
      <ModelMark modelId={t.id} size="sm" showParams={false} showFamily={false} />
      <p className="col-span-2 min-w-0 break-words text-body leading-tight @q-m/scene:col-span-1 @q-m/scene:truncate" title={out || undefined}>
        {t.matched_merchant_name ? (
          <>
            {t.matched_merchant_name}
            {out && norm(out) !== norm(t.matched_merchant_name) && <span className="text-muted"> · wrote “{out}”</span>}
          </>
        ) : (
          <span className="text-muted">{out ? `wrote “${out}” · ` : ''}no catalogue match</span>
        )}
      </p>
      <span className="col-start-2 row-start-1 @q-m/scene:col-start-3">
        <Mark ok={ok} size={24} label={`${modelInfo(t.id).name}: ${ok ? 'right' : 'wrong'}`} />
      </span>
    </li>
  );
}

export default function Quiz({ step }: SceneProps) {
  const { traces } = useBundle();
  const presets = quizPresetList();
  const [votes, setVotes] = useState<Votes>({});
  const summary = step >= 8;
  const qi = Math.min(3, Math.floor(step / 2));
  const reveal = !summary && step % 2 === 1;
  const asking = !summary && !reveal;
  const item = QUIZ[qi];
  const preset = getPreset(item.presetId);
  const options = useMemo(() => (preset ? quizOptions(preset) : []), [preset]);

  const vote = (i: number) => {
    if (!asking || i >= options.length) return;
    setVotes((v) => {
      const row = [...(v[qi] ?? new Array(options.length).fill(0))];
      row[i] = (row[i] ?? 0) + 1;
      return { ...v, [qi]: row };
    });
  };
  const clear = () => setVotes((v) => ({ ...v, [qi]: new Array(options.length).fill(0) }));

  const keys: Record<string, () => void> = {};
  if (asking) {
    LETTERS.forEach((l, i) => {
      if (i < options.length) keys[l] = () => vote(i);
    });
    keys.r = clear;
  }
  useSceneKeys(keys);

  if (!preset) {
    return (
      <SceneFrame>
        <EmptyModule label={`quiz receipt q${item.q} missing`} reason={`${item.presetId} is not in the recorded traces`} className="flex-1" />
      </SceneFrame>
    );
  }

  const row = votes[qi] ?? [];
  const roomTotal = row.reduce((a, b) => a + b, 0);
  const rightIdx = options.findIndex((o) => o.isAnswer);
  const roomRight = rightIdx >= 0 ? (row[rightIdx] ?? 0) : 0;
  const maxVote = Math.max(0, ...row);
  const paths = writerPaths(preset);
  const pathsRight = paths.filter((p) => p.present && p.ok).length;
  const pathsPresent = paths.filter((p) => p.present).length;

  /* ---------- summary ---------- */
  if (summary) {
    const grid = presets.map((p) => writerPaths(p));
    const ids = presets.length ? presets[0].models.map((m) => m.id) : [];
    const allVotes = Object.entries(votes).reduce(
      (acc, [k, r]) => {
        const p = presets[Number(k)];
        const opts = p ? quizOptions(p) : [];
        const ri = opts.findIndex((o) => o.isAnswer);
        return { all: acc.all + r.reduce((a, b) => a + b, 0), right: acc.right + (ri >= 0 ? (r[ri] ?? 0) : 0) };
      },
      { all: 0, right: 0 },
    );
    const allPresets = traces.presets;
    const rescorePresets = allPresets.filter((p) => p.trie_rescore?.length);
    const allRescore = rescorePresets.filter((p) => writerPaths(p)[2].ok).length;
    const fl = rescoring()?.flips;
    return (
      <SceneFrame
        lead={
          allVotes.all > 0
            ? `the room: ${allVotes.right} of ${allVotes.all} votes were right (${pct(allVotes.right / allVotes.all, 0)}). below: how The Writer's three decoding paths and every model scored across all four receipts.`
            : "four raw receipts, head-to-head: how The Writer's three decoding paths and every model scored, misses included."
        }
        phd={
          <p className="max-w-[70ch]">
            {allRescore === rescorePresets.length
              ? `rescoring is right on all ${rescorePresets.length} presets`
              : `rescoring is right on ${allRescore} of ${rescorePresets.length} presets`}
            {fl ? `, but on the full splits it fixes ${fl.trie_wrong_rescore_right} and breaks ${fl.trie_right_rescore_wrong} against greedy+trie.` : '.'} four receipts are a demo, not an evaluation.
          </p>
        }
      >
        <div className="grid min-h-0 flex-1 grid-cols-1 content-start gap-m2 @q-l/scene:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] @q-l/scene:gap-m3">
          <div className="flex min-w-0 flex-col gap-[4px]">
            <h3 className="text-lead font-semibold">the writer, three decoding paths</h3>
            <div
              tabIndex={0}
              role="region"
              aria-label="decoding path comparison"
              className="overflow-x-auto border-2 border-ink bg-paper p-m2"
            >
              <table className="w-full border-collapse text-body">
                <caption className="sr-only">pass or fail of the Writer's three decoding paths on each of the four quiz receipts</caption>
                <thead>
                  <tr>
                    <th scope="col" className="label pb-m1 text-left font-semibold">path</th>
                    {QUIZ.map((q) => (
                      <th key={q.q} scope="col" className="label pb-m1 text-center">
                        q{q.q}
                      </th>
                    ))}
                    <th scope="col" className="label pb-m1 text-right">right</th>
                  </tr>
                </thead>
                <tbody>
                  {(['production', 'trie', 'rescore'] as const).map((pid, r) => {
                    const cells = grid.map((g) => g[r]);
                    const right = cells.filter((c) => c.present && c.ok).length;
                    const have = cells.filter((c) => c.present).length;
                    return (
                      <tr key={pid} className="border-t-2 border-ink">
                        <th scope="row" className="label py-m1 pr-m2 text-left">{cells[0]?.label}</th>
                        {cells.map((c, i) => (
                          <td key={i} className="py-m1 text-center">
                            {c.present ? <Mark ok={c.ok} size={32} label={`${c.label} q${i + 1}: ${c.ok ? 'right' : 'wrong'}`} /> : <span className="label text-muted">–</span>}
                          </td>
                        ))}
                        <td className="py-m1 text-right text-heading tabular-nums leading-none">
                          {right}/{have}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
          <div className="flex min-h-0 min-w-0 flex-col gap-[4px]">
            <h3 className="text-lead font-semibold">every reader</h3>
            <div
              tabIndex={0}
              role="region"
              aria-label="every reader quiz summary"
              className="overflow-x-auto border-2 border-ink bg-paper px-m2 py-[4px]"
            >
              <ul className="m-0 list-none p-0">
                {ids.map((id) => {
                  const t = tally(id, presets);
                  return (
                    <li key={id} className="grid grid-cols-[1fr_auto] items-center gap-x-m2 gap-y-[4px] border-t-2 border-ink py-[4px] first:border-t-0 @q-m/scene:grid-cols-[minmax(0,22rem)_1fr_auto]">
                      <ModelMark modelId={id} size="sm" showParams={false} showFamily={false} className="col-span-2 @q-m/scene:col-span-1" />
                      <span className="flex gap-[4px]" role="group" aria-label={`${modelInfo(id).name} per question`}>
                        {presets.map((p, i) => {
                          const m = p.models.find((x) => x.id === id);
                          const ok = isCorrect(m, p);
                          return <Mark key={p.id} ok={ok} size={24} label={`q${i + 1}: ${ok ? 'right' : 'wrong'}`} />;
                        })}
                      </span>
                      <span className="text-lead font-semibold tabular-nums leading-none">
                        {t.right}/{t.total}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>
      </SceneFrame>
    );
  }

  /* ---------- question ---------- */
  if (asking) {
    return (
      <SceneFrame
        lead={`q${item.q} of 4 · pick the real merchant. press 1 to 4 to vote.`}
      >
        <div className="flex min-h-0 flex-1 flex-col justify-center gap-m4">
          <div className="min-w-0 overflow-x-auto">
            <DescriptorField text={item.raw} zip={item.zip} size="hero" className="max-w-[1260px]" />
          </div>
          <div className="flex flex-wrap items-baseline gap-x-m4 gap-y-m1">
            <h3 className="text-heading">what merchant is this?</h3>
            <p className="label border-2 border-ink bg-paper px-m1 py-[4px]">trap · {item.trap}</p>
          </div>
          <ul className="m-0 grid list-none grid-cols-1 gap-m2 p-0 @q-m/scene:grid-cols-2 @q-xl/scene:grid-cols-4" aria-label="options">
            {options.map((o, i) => (
              <li key={o.name} className="min-w-0">
                <button
                  type="button"
                  onClick={() => vote(i)}
                  aria-label={`vote ${LETTERS[i]}: ${o.name}, ${row[i] ?? 0} votes so far`}
                  className="flex min-h-[112px] w-full flex-col justify-between gap-m1 border-2 border-ink bg-paper p-m2 text-left transition-colors duration-d1 ease-programme hover:bg-sage hover:text-navy"
                >
                  <span className="flex items-start gap-m2">
                    <kbd className="label inline-grid h-[40px] w-[40px] shrink-0 place-items-center border-2 border-ink bg-ink font-sans text-paper">{LETTERS[i]}</kbd>
                    <span className="min-w-0 flex-1 text-body font-semibold leading-tight">{o.name}</span>
                    <span className="figure tabular-nums" aria-hidden>{row[i] ?? 0}</span>
                  </span>
                  <VoteBar n={row[i] ?? 0} max={maxVote} />
                </button>
              </li>
            ))}
          </ul>
          <p className="sr-only" aria-live="polite">{roomTotal} votes cast on this question</p>
        </div>
      </SceneFrame>
    );
  }

  /* ---------- reveal ---------- */
  const cells = preset.attention ? cellsFromAttention(item.raw, preset.attention) : undefined;
  const glyph = merchantGlyph(item.answer);
  return (
    <SceneFrame
      lead={`q${item.q}: ${pathsRight} of ${pathsPresent} writer decoding paths matched ${item.answer} · compare greedy, zip-trie, and zip rescoring below.`}
      phd={
        <p className="max-w-[70ch]">
          production is greedy decoding on the whole catalogue, followed by the bm25 snap. zip-trie masks the vocabulary to names present in zip {item.zip}.
          rescoring scores every catalogue name in the zip by the Writer's length-normalised log-probability.
        </p>
      }
    >
      <div className="grid min-h-0 flex-1 grid-cols-1 content-start gap-m3 @q-l/scene:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] @q-l/scene:gap-m4">
        <div className="flex min-w-0 flex-col gap-m3">
          <div className="flex items-center gap-m3">
            <span className="grid h-[96px] w-[96px] shrink-0 place-items-center border-2 border-ink bg-paper" aria-hidden>
              <Pictogram name={glyph} size={72} decorative />
            </span>
            <div className="min-w-0">
              <p className="text-heading">{item.answer}</p>
              <p className="label text-muted">
                answer · {roomTotal > 0 ? `the room: ${roomRight} of ${roomTotal} right (${pct(roomRight / roomTotal, 0)})` : 'the room: no votes'}
              </p>
            </div>
          </div>
          <div className="min-w-0 overflow-x-auto">
            <DescriptorField text={item.raw} zip={item.zip} size="md" cells={cells} />
          </div>
          <div className="border-2 border-ink bg-paper px-m2">
            <ul className="m-0 list-none p-0" aria-label="the writer's decoding paths">
              {paths.map((p) => (
                <PathLine key={p.id} p={p} />
              ))}
            </ul>
          </div>
        </div>
        <div className="min-w-0 border-2 border-ink bg-paper px-m2 py-m1">
          <h3 className="label py-m1 text-muted">all {preset.models.length} readers</h3>
          <ul className="m-0 list-none p-0" aria-label="every reader on this receipt">
            {preset.models.map((t) => (
              <ReaderLine key={t.id} t={t} preset={preset} />
            ))}
          </ul>
        </div>
      </div>
      <div className="sr-only" aria-live="polite">
        {options.map((o, i) => `${LETTERS[i]} ${o.name} ${row[i] ?? 0} votes`).join(', ')}
      </div>
    </SceneFrame>
  );
}
