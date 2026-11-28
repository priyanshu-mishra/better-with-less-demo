import type { ReactNode } from 'react';
import { PAPER_CITATION } from '@/data/credits';
import { useScene } from '@/stage/SceneContext';
import type { Prov } from '@/types';
import { KeyHint } from './KeyHint';
import { PhdPanel } from './Depth';
import { ProvenanceTag, PROV_LEGEND } from './ProvenanceTag';
import { Segmented } from './Segmented';


export interface SceneFrameProps {
  /** the one-sentence takeaway under the title */
  lead?: ReactNode;
  /** the figure slot */
  children?: ReactNode;
  /** PhD-depth content, expanded inline below the figure */
  phd?: ReactNode;
  /** override the registry title (rare: titles live in meta.ts) */
  title?: string;
  /** set the title in display size (the open scene only) */
  display?: boolean;
  className?: string;
  figureClassName?: string;
  /** extra items at the right of the footer band */
  footerExtra?: ReactNode;
}

/**
 * Shared layout of every scene: title (h2, lowercase, the scene's one idea), optional lead, figure slot, footer band.
 * In presenter mode it fills the 1600 x 844 area under the act strip; in reader mode it flows.
 * Nothing sits above the title: no kicker, no number, no act label.
 */
export function SceneFrame({ lead, children, phd, title, display = false, className = '', figureClassName = '', footerExtra }: SceneFrameProps) {
  const { meta, mode, depth, step, position, total, setDepth } = useScene();
  const present = mode === 'present';
  const heading = title ?? meta?.title ?? '';
  const id = meta?.id ?? 'scene';
  const prov: Prov[] = meta?.provenance ?? [];
  const showCitation = prov.includes('paper');
  const steps = meta?.steps ?? 1;

  return (
    <div className={`@container/scene relative flex min-h-0 w-full flex-col ${present ? 'h-full' : ''} ${className}`}>
      <div className="relative flex min-h-0 flex-1 flex-col">
      <div
        className={`flex min-h-0 flex-1 flex-col ${
          present ? 'overflow-y-auto gap-m3 px-m6 pb-m3 pt-m4' : 'gap-m3 px-m2 pb-m6 pt-[64px] @q-m/scene:px-m6 @q-m/scene:pt-m8 lg:pt-m4 lg:@q-m/scene:pt-m8'
        }`}
      >
        <header className="flex shrink-0 flex-col gap-m2">
          <h2
            id={`scene-title-${id}`}
            className={`${display ? 'text-display' : 'text-title'} max-w-[22ch] text-balance text-ink @q-l/scene:max-w-[28ch]`}
          >
            {heading}
          </h2>
          {lead && <p className="max-w-[54ch] text-pretty text-lead text-ink">{lead}</p>}
          {/* reader mode: the provenance key sits with the title, so synthetic and live labelling never depends on the footer band */}
          {!present && prov.length > 0 && (
            <ul data-prov-key className="flex flex-wrap items-center gap-x-m3 gap-y-m1">
              {prov.map((p) => (
                <li key={p} className="flex items-center gap-m1">
                  <ProvenanceTag prov={p} />
                  <span className="text-[14px] leading-[20px] text-ink">{PROV_LEGEND[p]}</span>
                </li>
              ))}
            </ul>
          )}
        </header>
        <div
          className={`flex min-h-0 flex-1 flex-col ${figureClassName}`}
        >
          {children}
        </div>
        {phd && depth === 'phd' && !present && (
          <div className="shrink-0">
            <PhdPanel>{phd}</PhdPanel>
          </div>
        )}
      </div>
      {/* Presenter mode: the PhD layer is a right-hand field with a 2 px ink edge, scrolling inside itself,
          so it never pushes the figure past the footer. */}
      {phd && depth === 'phd' && present && (
        <div
          data-phd-field
          className="@container/scene slide-in-right absolute inset-y-0 right-0 z-20 w-[800px] max-w-[50%] overflow-y-auto border-l-2 bg-paper px-m3 pb-m3 pt-m3 text-ink"
          style={{ borderLeftWidth: 'var(--rule-strong)', borderColor: 'rgb(var(--ink))' }}
        >
          <PhdPanel className="!border-t-0 !pt-0">{phd}</PhdPanel>
        </div>
      )}
      </div>

      <footer
        className={`flex shrink-0 flex-wrap items-center gap-x-m3 gap-y-m1 border-t-2 border-ink ${
          present ? 'h-m8 flex-nowrap overflow-hidden px-m6' : 'px-m2 py-m2 @q-m/scene:px-m6'
        }`}
        style={present ? { borderTopWidth: 'var(--rule-strong)' } : undefined}
      >
        <div className={`flex flex-wrap items-center gap-m1 ${present ? '' : 'hidden'}`}>
          {prov.map((p) => (
            <ProvenanceTag key={p} prov={p} />
          ))}
        </div>
        {showCitation && <span className="text-label wdth-75 font-semibold text-muted">{PAPER_CITATION}</span>}
        <div className="ml-auto flex flex-wrap items-center gap-x-m3 gap-y-m1">
          {footerExtra}
          {meta?.keys &&
            Object.entries(meta.keys).map(([k, v]) => (
              <KeyHint key={k} k={k}>
                {v}
              </KeyHint>
            ))}
          {present ? (
            <>
              <KeyHint k="→">next</KeyHint>
              <KeyHint k="?">keys</KeyHint>
              <KeyHint k="D">{depth === 'phd' ? 'phd math & systems' : 'plain english'}</KeyHint>
              <span className="label tabular-nums text-muted" aria-hidden>
                {position} / {total} · step {step + 1} / {steps}
              </span>
            </>
          ) : (
            <Segmented
              label="depth"
              value={depth}
              onChange={setDepth}
              options={[
                { value: 'plain', label: 'plain' },
                { value: 'phd', label: 'phd' },
              ]}
            />
          )}
        </div>
      </footer>
    </div>
  );
}
