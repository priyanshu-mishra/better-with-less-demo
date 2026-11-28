import { rampInk } from '@/design/charts';
import { pct } from '@/data/format';
import type { TraceModel } from '@/types';

/** The Writer's token-by-token reading: for each generated token, the five most likely next tokens.
 *  Real top-5 from the trace; the chosen token is filled on the one ramp by its probability. */
export function WriterSteps({ trace }: { trace: TraceModel | undefined }) {
  const steps = trace?.token_steps;
  if (!steps || steps.length === 0) return <p className="text-body text-muted">no token steps in this trace.</p>;
  return (
    <div className="overflow-x-auto">
      <ol className="flex w-max gap-[2px]" aria-label="token by token, top five at each step">
        {steps.map((s) => (
          <li key={s.step} className="w-[144px] shrink-0 border-2 border-ink">
            <div
              className="flex items-center justify-between gap-[4px] border-b-2 border-ink px-[8px] py-[4px]"
              style={{ background: `rgb(var(--ink) / ${rampInk(s.prob) * 0.5})` }}
            >
              <span className="font-mono text-mono font-semibold [overflow-wrap:anywhere]">{s.token.replace(/ /g, '·')}</span>
              <span className="label tabular-nums">{pct(s.prob, 0)}</span>
            </div>
            <ul className="flex flex-col px-[8px] py-[4px]">
              {s.top5.map((c, i) => (
                <li key={`${i}-${c.token}`} className="flex items-baseline justify-between gap-[4px]">
                  <span className="font-mono text-label [overflow-wrap:anywhere]">{c.token.replace(/ /g, '·')}</span>
                  <span className="label tabular-nums text-muted">{pct(c.prob, 0)}</span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </div>
  );
}
