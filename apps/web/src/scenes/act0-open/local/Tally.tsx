import { Mark } from '@/design';
import { Pictogram } from '@/design/pictograms';
import { isCorrect, presetModel, tally } from '@/data/selectors';
import { merchantGlyph } from '@/data/merchants';
import { QUIZ } from '@/data/quiz';
import { ms } from '@/data/format';
import type { Preset } from '@/types';

const norm = (s: string | null | undefined) => (s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');

/** The honest tally: every count is computed via tally() from the traces. Wrong answers are named; a right answer that only the directory snap rescued says so. */
export function Tally({ presets, modelId }: { presets: Preset[]; modelId: string }) {
  const { right, total } = tally(modelId, presets, 'base');
  const rows = presets.map((p, i) => {
    const t = presetModel(p.id, modelId, 'base');
    const ok = isCorrect(t, p);
    const wrote = t?.predicted_name ?? '';
    const snapped = !!t && ok && norm(wrote) !== norm(p.ground_truth_name);
    return { p, t, ok, wrote, snapped, q: QUIZ[i] };
  });
  const snappedRight = rows.filter((r) => r.t && r.snapped);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-m4">
      <div className="flex flex-wrap items-end gap-x-m6 gap-y-m2">
        <p className="figure-lg whitespace-nowrap tabular-nums" aria-label={`${right} of ${total} right`}>
          {right} of {total}
        </p>
        <p className="max-w-[40ch] text-lead text-ink">
          the writer's raw guess is snapped to a real merchant in that zip.
          {snappedRight.length > 0 && (
            <>
              {' '}
              {snappedRight.map((r) => `q${r.q.q}`).join(' and ')} {snappedRight.length > 1 ? 'were' : 'was'} right only after the snap.
            </>
          )}
        </p>
      </div>
      <ol className="grid flex-1 grid-cols-1 gap-m2 @q-m/scene:grid-cols-2 @q-xl/scene:grid-cols-4" aria-label="quiz results">
        {rows.map(({ p, t, ok, wrote, snapped, q }) => (
          <li key={p.id} className="flex min-w-0 flex-col border-2 border-ink">
            <div className={`flex items-center justify-between gap-m1 border-b-2 border-ink px-m2 py-m1 ${ok ? 'bg-ink text-paper' : 'bg-fail text-navy'}`}>
              <span className="label">
                q{q.q} · {q.trap}
              </span>
              <span className="label">{ok ? 'right' : 'wrong'}</span>
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-m2 p-m2">
              <p className="font-mono text-mono leading-tight [overflow-wrap:anywhere]">{p.raw_text}</p>
              {t ? (
                <>
                  <p className="text-body leading-snug">
                    <span className="label block text-muted">the writer wrote</span>
                    <span className="[overflow-wrap:anywhere]">"{wrote}"</span>
                  </p>
                  <div className="flex items-center gap-m2">
                    <span className="inline-grid shrink-0 place-items-center border-2 border-ink bg-writer p-[8px] text-navy">
                      <Pictogram name={merchantGlyph(t.matched_merchant_name)} size={48} decorative />
                    </span>
                    <p className="min-w-0 text-body font-semibold leading-tight">
                      <span className="label block font-semibold text-muted">snapped to</span>
                      {t.matched_merchant_name || 'no match'}
                    </p>
                    <span className="ml-auto shrink-0">
                      <Mark ok={ok} size={32} />
                    </span>
                  </div>
                  {!ok && (
                    <p className="text-body font-semibold text-fail-ink">
                      <span className="label block">the answer</span>
                      {p.ground_truth_name}
                    </p>
                  )}
                  {snapped && <p className="label text-muted">right only after the snap · {ms(t.latency_ms)}</p>}
                  {!snapped && <p className="label text-muted">{ms(t.latency_ms)}</p>}
                </>
              ) : (
                <p className="label text-muted">no trace recorded</p>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
