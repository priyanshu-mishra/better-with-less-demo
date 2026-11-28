import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { Preset, TraceModel } from '@/types';
import { modelInfo } from '@/data/models';
import { isCorrect } from '@/data/selectors';
import { merchantGlyph } from '@/data/merchants';
import { Mark } from '@/design/Mark';
import { EmptyModule } from '@/design/EmptyModule';
import { GLYPHS, Pictogram, useReducedMotion } from '../pictograms';
import { rampInk } from '../charts/ramp';
import { useWidth } from '../charts/scales';
import { alignTokens, cellsFromAttention, cellsFromNoiseTags, type DescriptorCell, type NoiseTags } from './cells';
import { DescriptorField } from './DescriptorField';
import { LeaderLines, type LeaderLink } from './LeaderLines';
import { buildPlan, useAssemblyTimeline, within } from './useAssemblyTimeline';

export interface AssemblyProps {
  preset: Preset;
  modelId: string;
  variant?: 'base' | 'trie';
  /** start the sequence from zero when this turns true */
  play: boolean;
  /** scrub the whole sequence 0..1 (presenter steps, reader scroll). Overrides `play`. */
  progress?: number;
  onDone?: () => void;
  size?: 'hero' | 'md' | 'sm';
  /** what shows when neither playing nor scrubbed. Default 'end' (the final state). */
  rest?: 'start' | 'end';
  /** hide the merchant pictogram column */
  showPictogram?: boolean;
  /** paper_data noise tags for this receipt, when it is one of the Table 1 examples */
  noiseTags?: NoiseTags;
  className?: string;
  style?: CSSProperties;
}

const TOKEN_BASE = { hero: 96, md: 56, sm: 32 } as const;
const HEAD = { hero: 40, md: 28, sm: 20 } as const;
const LEADER_H = { hero: 128, md: 88, sm: 56 } as const;
const PICTO = { hero: 280, md: 96, sm: 48 } as const;
const MIN_ATTN = 0.1;
/** one track per output token: its single strongest source */
const MAX_LINKS_PER_TOKEN = 1;
/** a token's second link is drawn only when it carries at least this share of the strongest one */
const SECOND_LINK_SHARE = 0.6;

/** Tokenizer markers shown as the space they stand for: `Ġ` and `▁` (a space before the piece) and `␣` (a space token). */
const display = (tok: string): string => (tok === 'Ġ' || tok === '▁' || tok === '␣' ? ' ' : tok.replace(/^[Ġ▁]/, ' ').replace(/␣/g, ' '));

interface DisplayToken { text: string; prob?: number }

function tokensOf(trace: TraceModel): DisplayToken[] {
  const name = trace.predicted_name || '';
  const steps = trace.token_steps;
  if (steps && steps.length) {
    // Lay the real tokens over the real string, so a space the tokenizer left implicit still shows where the model wrote it.
    const lower = name.toLowerCase();
    let cursor = 0;
    const out: DisplayToken[] = [];
    let aligned = true;
    for (const s of steps) {
      const piece = display(s.token).toLowerCase();
      const trimmed = piece.trim() === '' ? '' : piece.replace(/^ +/, '');
      if (trimmed === '') {
        // a pure space token
        const at = lower.indexOf(' ', cursor);
        if (at < 0) { aligned = false; break; }
        out.push({ text: name.slice(cursor, at + 1), prob: s.prob });
        cursor = at + 1;
        continue;
      }
      const at = lower.indexOf(trimmed, cursor);
      if (at < 0 || lower.slice(cursor, at).trim() !== '') { aligned = false; break; }
      out.push({ text: name.slice(cursor, at + trimmed.length), prob: s.prob });
      cursor = at + trimmed.length;
    }
    if (aligned && name.slice(cursor).trim() === '') {
      if (name.slice(cursor) && out.length) out[out.length - 1].text += name.slice(cursor);
      return out;
    }
    return steps.map((s) => ({ text: display(s.token), prob: s.prob }));
  }
  // retrieval-style models never generate tokens: show the words as they are
  return name.split(/(?<= )/).filter(Boolean).map((w) => ({ text: w }));
}

/**
 * The Assembly. One model resolving one receipt, in order: noise cells drop to the hatch, stem cells fill, attention leader lines
 * route, generated tokens set (mistakes included), the directory line snaps, the merchant pictogram draws, pass/fail locks.
 * The model's own compute takes real latency x 8 (cap 1.2 s). Reduced motion renders the final state.
 */
export function Assembly({ preset, modelId, variant = 'base', play, progress, onDone, size = 'hero', rest = 'end', showPictogram = true, noiseTags, className, style }: AssemblyProps) {
  const reduced = useReducedMotion();
  const info = modelInfo(modelId);
  const list = variant === 'trie' ? preset.models_trie : preset.models;
  const trace = list?.find((m) => m.id === modelId);
  const [root, W] = useWidth<HTMLDivElement>(900);

  const matched = trace?.matched_merchant_name ?? null;
  const generated = !!trace?.token_steps?.length;
  // a retrieval model's "output" is the directory entry itself: do not set the same words twice
  const hideTokens = !!trace && !generated && !!matched && (trace.predicted_name || '').trim().toLowerCase() === matched.trim().toLowerCase();
  const tokens = useMemo(() => (trace && !hideTokens ? tokensOf(trace) : []), [trace, hideTokens]);
  const glyphName = merchantGlyph(matched ?? undefined);
  const ok = isCorrect(trace, preset);
  const plan = useMemo(
    () => buildPlan({ latencyMs: trace?.latency_ms ?? 0, tokenCount: tokens.length, pictoPaths: GLYPHS[glyphName]?.paths.length ?? 6 }),
    [trace, tokens.length, glyphName],
  );
  const t = useAssemblyTimeline({ plan, play, progress, reduced, rest, resetKey: `${preset.id}|${modelId}|${variant}`, onDone });

  /* ---- cells ---- */
  const attn = preset.attention;
  const useAttention = !!attn && modelId === 'prop_decoder' && variant === 'base' && attn.gen_tokens.join('\u0001') === (trace?.token_steps ?? []).map((s) => s.token).join('\u0001');
  const target = useMemo<DescriptorCell[]>(() => {
    if (noiseTags) return cellsFromNoiseTags(preset.raw_text, noiseTags);
    if (useAttention && attn) return cellsFromAttention(preset.raw_text, attn);
    // no per-character evidence for this model: every character is read, none is labelled noise
    return Array.from(preset.raw_text, (ch) => ({ state: ch === ' ' ? ('idle' as const) : ('stem' as const) }));
  }, [preset.raw_text, noiseTags, useAttention, attn]);

  const shownCells = useMemo<DescriptorCell[]>(() => {
    const n = target.length;
    return target.map((c, i) => {
      const frac = n > 1 ? i / (n - 1) : 0;
      const noiseOn = t >= plan.noise[0] + frac * (plan.noise[1] - plan.noise[0]) && t >= 0;
      const stemOn = t >= plan.stem[0] + frac * (plan.stem[1] - plan.stem[0]);
      let state = c.state;
      if (c.state === 'stem' && !stemOn) state = 'idle';
      if ((c.state === 'noise' || c.state === 'hash') && !noiseOn) state = 'idle';
      const intensityOn = t >= plan.leaders[0];
      return { state, intensity: intensityOn ? c.intensity : undefined };
    });
  }, [target, t, plan]);

  /* ---- leader links (measured from the DOM so they follow the real layout) ---- */
  /* a phone-width field wraps to two rows: the lines give way to the intensity bars under the cells */
  const narrowField = !!preset.zip_code && W < 560;
  const linesOn = useAttention && !narrowField;
  const laneStep = size === 'hero' ? 16 : size === 'md' ? 11 : 8;
  const linkCount = useMemo(() => {
    if (!linesOn || !attn) return 0;
    const spans = alignTokens(preset.raw_text, attn.src_tokens);
    let n = 0;
    for (const row of attn.layer_avg.slice(0, tokens.length)) {
      const ranked = row.map((w, s) => ({ w, s })).filter((r) => r.w >= MIN_ATTN && spans[r.s]).sort((a, b) => b.w - a.w).slice(0, MAX_LINKS_PER_TOKEN).filter((r, k, arr) => k === 0 || r.w >= arr[0].w * SECOND_LINK_SHARE);
      n += ranked.length;
    }
    return n;
  }, [linesOn, attn, preset.raw_text, tokens.length]);
  const chamferPx = size === 'sm' ? 8 : 12;
  const leaderH = linesOn ? Math.max(LEADER_H[size], 2 * chamferPx + 8 + linkCount * laneStep) : narrowField || hideTokens ? 8 : Math.round(LEADER_H[size] / 3);
  const colRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const tokRef = useRef<HTMLDivElement>(null);
  const [links, setLinks] = useState<LeaderLink[]>([]);
  const [colW, setColW] = useState(0);
  const [fontTick, setFontTick] = useState(0);
  useEffect(() => {
    let live = true;
    document.fonts?.ready.then(() => live && setFontTick((x) => x + 1));
    return () => {
      live = false;
    };
  }, []);

  useLayoutEffect(() => {
    const col = colRef.current;
    const field = fieldRef.current;
    const tokEl = tokRef.current;
    if (!col || !field || !tokEl || !linesOn || !attn) {
      setLinks([]);
      return;
    }
    const base = col.getBoundingClientRect();
    const sc = base.width / (col.offsetWidth || base.width) || 1; // the presenter stage scales with a CSS transform
    setColW(col.offsetWidth || base.width);
    const spans = alignTokens(preset.raw_text, attn.src_tokens);
    const cellEl = (i: number) => field.querySelector<HTMLElement>(`[data-descriptor] [data-cell="${i}"]`);
    const tokEls = [...tokEl.querySelectorAll<HTMLElement>('[data-token]')];
    const raw: Array<{ g: number; s: number; w: number; x1: number; x2: number; w1: number; w2: number }> = [];
    const rows = attn.layer_avg;
    const gens = Math.min(rows.length, tokEls.length);
    for (let g = 0; g < gens; g++) {
      const row = rows[g];
      const ranked = row.map((w, s) => ({ w, s })).filter((r) => r.w >= MIN_ATTN && spans[r.s]).sort((a, b) => b.w - a.w).slice(0, MAX_LINKS_PER_TOKEN).filter((r, k, arr) => k === 0 || r.w >= arr[0].w * SECOND_LINK_SHARE);
      const te = tokEls[g].getBoundingClientRect();
      for (const r of ranked) {
        const sp = spans[r.s]!;
        const a = cellEl(sp.start)?.getBoundingClientRect();
        const b = cellEl(sp.end - 1)?.getBoundingClientRect();
        if (!a || !b) continue;
        raw.push({ g, s: r.s, w: r.w, x1: ((a.left + b.right) / 2 - base.left) / sc, x2: (te.left + te.width / 2 - base.left) / sc, w1: (b.right - a.left) / sc, w2: te.width / sc });
      }
    }
    const mx = Math.max(1e-9, ...raw.map((r) => r.w));
    setLinks(raw.map((r) => ({ id: `${r.g}-${r.s}`, from: { x: r.x1, y: 0, w: r.w1 }, to: { x: r.x2, y: leaderH, w: r.w2 }, weight: r.w / mx })));
  }, [linesOn, attn, preset.raw_text, W, tokens, size, leaderH, fontTick]);

  /* ---- layout ---- */
  const wide = W >= 880 && showPictogram;
  const pic = wide ? PICTO[size] : 96;
  const chars = tokens.reduce((n, x) => n + x.text.length, 0);
  const availTok = Math.max(120, (wide ? W - pic - 48 - 4 - 32 : W) - 4);
  const tokFont = Math.round(Math.max(24, Math.min(TOKEN_BASE[size], availTok / Math.max(6, chars * 0.54))));
  const underline = Math.max(3, Math.round(tokFont / 14));
  const head = hideTokens ? Math.round(Math.max(24, Math.min(TOKEN_BASE[size], availTok / Math.max(6, (matched ?? '').length * 0.54)))) : HEAD[size];
  const dirP = within(t, plan.directory);
  const markOn = t >= plan.mark[0];
  const pictoP = within(t, plan.picto);
  const field = info.color;
  const onField = field === 'llm' ? 'rgb(var(--white))' : 'rgb(var(--navy))';

  if (!trace) {
    return <EmptyModule label={`${info.name}: no trace`} reason={`there is no recorded ${variant === 'trie' ? 'Zip-Trie ' : ''}run of this model for ${preset.raw_text}`} h={160} />;
  }

  const leftCol = (
    <div ref={colRef} style={{ minWidth: 0, flex: '1 1 0' }}>
      <DescriptorField ref={fieldRef} text={preset.raw_text} zip={preset.zip_code} cells={shownCells} size={size} model={modelId} />
      <div style={{ height: leaderH, position: 'relative' }}>
        {links.length > 0 && colW > 0 && <LeaderLines links={links} width={colW} height={leaderH} progress={within(t, plan.leaders)} weightScale={size === 'hero' ? 1 : size === 'md' ? 0.75 : 0.5} chamfer={chamferPx} />}
      </div>
      {narrowField && useAttention && (
        <p className="label mb-m1 mt-m1 text-muted">bar under a cell: how closely the writer read it</p>
      )}
      {!hideTokens && <div ref={tokRef} style={{ display: 'flex', flexWrap: 'nowrap', whiteSpace: 'pre', fontFamily: 'var(--font-sans, "Archivo Variable", Archivo, Arial, sans-serif)', fontWeight: 600, letterSpacing: '-0.02em', fontSize: tokFont, lineHeight: 1.05, color: 'rgb(var(--ink))', minHeight: tokFont * 1.05 + underline + 8 }} aria-hidden="true">
        {tokens.map((tk, i) => {
          const p = within(t, plan.tokens[i] ?? [0, 0]);
          const on = t >= (plan.tokens[i]?.[0] ?? 0);
          return (
            <span
              key={i}
              data-token={i}
              style={{ position: 'relative', display: 'inline-block', paddingBottom: underline + 6, visibility: on ? 'visible' : 'hidden', opacity: on ? 0.35 + 0.65 * p : 0, transform: `translateY(${(1 - p) * 10}px)` }}
            >
              {tk.text.replace(/ /g, ' ')}
              {tk.prob != null && (
                <span style={{ position: 'absolute', left: 1, right: 1, bottom: 0, height: underline, background: `rgb(var(--ink) / ${rampInk(tk.prob)})` }} />
              )}
            </span>
          );
        })}
        {tokens.length === 0 && (
          <span style={{ fontSize: Math.max(16, tokFont * 0.4), color: 'rgb(var(--ink-muted))', border: '2px dashed rgb(var(--ink-muted))', padding: '4px 12px', fontWeight: 600 }}>no output</span>
        )}
      </div>}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: hideTokens ? 0 : head * 0.6, minHeight: head * 1.6, clipPath: `inset(0 ${(1 - dirP) * 100}% 0 0)` }}>
        <Pictogram name="catalogue" size={head >= 40 ? 48 : head >= 28 ? 32 : 24} decorative />
        {matched ? (
          <span style={{ fontSize: head, fontWeight: 600, letterSpacing: '-0.01em', lineHeight: 1.1, color: 'rgb(var(--ink))' }}>{matched}</span>
        ) : (
          <span style={{ fontSize: head * 0.7, border: '2px dashed rgb(var(--ink-muted))', color: 'rgb(var(--ink-muted))', padding: '4px 12px', fontWeight: 600 }}>no merchant matched</span>
        )}
      </div>
    </div>
  );

  const picPad = wide && size === 'hero' ? 24 : 8;
  const picBox = (
    <div style={wide ? { display: 'grid', gridTemplateRows: 'auto auto', gap: 16, justifyItems: 'start', alignContent: 'start' } : { display: 'flex', alignItems: 'flex-end', gap: 16 }}>
      {!reduced && pictoP <= 0 ? (
        <div
          className="border-2 border-dashed border-ink/50 bg-paper text-ink"
          style={{
            boxSizing: 'border-box',
            minWidth: pic + picPad * 2 + 4,
            minHeight: pic + picPad * 2 + 4,
            padding: picPad,
            display: 'grid',
            placeItems: 'center',
            alignContent: 'center',
            gap: size === 'sm' ? 4 : 12,
          }}
        >
          <Pictogram name="receipt" size={Math.max(24, Math.round(pic * 0.55))} draw={false} decorative />
          <span className="label text-center text-muted">ready to read</span>
        </div>
      ) : matched ? (
        <div style={{ padding: picPad, background: `rgb(var(--${field}))`, border: '2px solid rgb(var(--ink))', color: onField, display: 'grid', placeItems: 'center' }}>
          <Pictogram name={glyphName} size={pic} draw={reduced ? undefined : pictoP} decorative />
        </div>
      ) : (
        <div
          role="img"
          aria-label="no merchant matched"
          style={{ width: pic + (wide && size === 'hero' ? 52 : 20), height: pic + (wide && size === 'hero' ? 52 : 20), border: '2px dashed rgb(var(--ink-muted))', display: 'grid', placeItems: 'center', color: 'rgb(var(--ink-muted))', fontWeight: 600, fontSize: 'var(--t-label, 14px)', letterSpacing: '0.04em', textTransform: 'uppercase' }}
        >
          no match
        </div>
      )}
      <span style={{ visibility: markOn ? 'visible' : 'hidden', display: 'flex', flexDirection: wide ? 'row' : 'column', alignItems: wide ? 'center' : 'flex-start', gap: wide ? 16 : 8, minWidth: 0 }}>
        <Mark ok={ok} size={size === 'hero' ? 48 : 32} />
        {!ok && preset.ground_truth_name && (
          <span className="label text-ink" data-answer>
            answer · {preset.ground_truth_name}
          </span>
        )}
      </span>
    </div>
  );

  const summary = `${info.name} read ${preset.raw_text} and wrote ${trace.predicted_name || 'nothing'}. Directory match: ${matched ?? 'none'}. ${ok ? 'Correct.' : 'Wrong.'}`;

  return (
    <figure ref={root} aria-label={summary} className={className} data-assembly data-model={modelId} style={{ margin: 0, ...style }}>
      <div style={{ display: 'flex', flexDirection: wide ? 'row' : 'column', gap: wide ? 48 : 24, alignItems: wide ? 'flex-start' : 'stretch' }}>
        {leftCol}
        {showPictogram && picBox}
      </div>
    </figure>
  );
}
