import { Mark, ModelMark } from '@/design';
import { rampInk } from '@/design/charts';
import { pct, ms } from '@/data/format';
import type { TraceModel } from '@/types';

/** Column template shared by the header row and every frame, so the edition stays identical. */
export const FRAME_COLS =
  '@q-xl/scene:grid @q-xl/scene:grid-cols-[344px_minmax(0,1.25fr)_minmax(0,1fr)_168px_96px_64px_64px] @q-xl/scene:gap-x-m2';

export function FrameHeader() {
  const h = 'label text-muted';
  return (
    <div className={`hidden pb-[4px] ${FRAME_COLS} @q-xl/scene:grid`} aria-hidden>
      <span className={h}>reader</span>
      <span className={h}>wrote</span>
      <span className={h}>matched to</span>
      <span className={h}>confidence</span>
      <span className={h}>latency</span>
      <span className={h}>result</span>
      <span className={h}>of 12</span>
    </div>
  );
}

/** One reader's answer to one receipt. Identical for every model: mark, verbatim output, matched merchant,
 *  confidence on the one ramp, latency, pass or fail. Nothing is cleaned up. */
export function ModelFrame({
  modelId,
  trace,
  ok,
  revealed,
  delay = 0,
  tallyText,
  chips = [],
  lit = false,
  compact = false,
  dense = false,
}: {
  modelId: string;
  trace?: TraceModel;
  /** undefined when there is no ground truth to judge against (a typed-in live receipt) */
  ok?: boolean;
  revealed: boolean;
  delay?: number;
  tallyText?: string;
  chips?: string[];
  lit?: boolean;
  compact?: boolean;
  dense?: boolean;
}) {
  const matched = trace?.matched_merchant_name || '';
  const wrote = trace?.predicted_name ?? '';
  const t = trace;
  const fade = `transition-opacity duration-d3 ease-programme ${revealed ? 'opacity-100' : 'opacity-0'}`;
  const style = { transitionDelay: revealed ? `${delay}ms` : '0ms' };
  const cap = 'label text-muted @q-xl/scene:hidden';

  return (
    <li
      className={`flex flex-wrap items-center gap-x-m2 ${compact ? (dense ? 'gap-y-[2px] px-m1 py-[1px]' : 'gap-y-[2px] px-m1 py-[3px]') : 'gap-y-[4px] px-m1 py-[4px]'} border-t-2 border-ink ${FRAME_COLS}`}
      data-model={modelId}
      data-lit={lit || undefined}
    >
      <div className="order-1 flex min-w-0 flex-1 items-center justify-between gap-m1 @q-xl/scene:order-none @q-xl/scene:flex-none">
        <ModelMark modelId={modelId} active={revealed} size={compact ? 'sm' : 'md'} showFamily={!compact} showParams={!dense} />
        {chips.length > 0 && (
          <span className={`flex shrink-0 flex-wrap justify-end gap-[4px] ${fade}`} style={style}>
            {chips.map((c) => (
              <span key={c} className="label inline-block whitespace-nowrap bg-ink px-[6px] py-[1px] leading-tight text-paper">
                {c}
              </span>
            ))}
          </span>
        )}
      </div>

      <div className={`order-3 @q-xl/scene:order-none basis-full min-w-0 @q-xl/scene:order-none @q-xl/scene:basis-auto ${fade}`} style={style} aria-hidden={!revealed}>
        <span className={cap}>wrote </span>
        {t ? (
          wrote ? (
            <span className="font-mono text-mono [overflow-wrap:anywhere]">{wrote}</span>
          ) : (
            <span className="text-body text-muted">wrote nothing</span>
          )
        ) : (
          <span className="text-body text-muted">no trace</span>
        )}
      </div>

      <div className={`order-4 @q-xl/scene:order-none basis-full min-w-0 @q-xl/scene:order-none @q-xl/scene:basis-auto ${fade}`} style={style} aria-hidden={!revealed}>
        <span className={cap}>matched to </span>
        {matched ? (
          <span className="text-body font-semibold">{matched}</span>
        ) : (
          <span className="text-body text-muted">{t ? (t.passed_gate ? 'no merchant matched' : 'no match: below the gate') : '–'}</span>
        )}
      </div>

      <div className={`order-5 @q-xl/scene:order-none flex items-center gap-m1 ${fade}`} style={style} aria-hidden={!revealed}>
        <span className={cap}>confidence</span>
        <span className="h-[16px] w-[96px] shrink-0 border-2 border-ink @q-xl/scene:w-[104px]" aria-hidden>
          <span className="block h-full bg-ink" style={{ width: `${Math.round((t?.confidence ?? 0) * 100)}%`, opacity: rampInk(t?.confidence ?? 0) }} />
        </span>
        <span className="label tabular-nums">{t ? pct(t.confidence, 0) : '–'}</span>
      </div>

      <div className={`order-6 @q-xl/scene:order-none label tabular-nums ${fade}`} style={style} aria-hidden={!revealed}>
        <span className={cap}>latency </span>
        {t ? ms(t.latency_ms) : '–'}
      </div>

      <div className={`order-2 @q-xl/scene:order-none ml-auto @q-xl/scene:order-none @q-xl/scene:ml-0 ${fade}`} style={style}>
        {t && ok !== undefined ? <Mark ok={ok} size={dense ? 24 : 32} label={ok ? `${modelId} read it correctly` : `${modelId} got it wrong`} /> : <span className="label text-muted">{t ? 'no key' : ''}</span>}
      </div>

      <div className={`order-7 @q-xl/scene:order-none label tabular-nums ${fade}`} style={style} aria-hidden={!revealed}>
        <span className={cap}>right of 12 </span>
        {tallyText ?? '–'}
      </div>
    </li>
  );
}
