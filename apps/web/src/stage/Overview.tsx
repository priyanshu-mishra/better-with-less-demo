import { Glyph } from '@/design/Glyph';
import { ProvenanceTag } from '@/design/ProvenanceTag';
import { ACTS, groundOfAct } from './acts';
import { OverlayField } from './OverlayField';
import { usePresenter } from './PresenterProvider';
import { ViewControls } from './ViewControls';

/** The light table: every scene as a framed tile on the grid. Solid edge = core, dashed edge = optional. */
export function Overview({ placement }: { placement: 'stage' | 'viewport' }) {
  const p = usePresenter();
  return (
    <OverlayField label="overview" onClose={p.closeOverlay} placement={placement} wide>
      <ViewControls />
      <ol className="grid gap-m2 border-t-2 border-ink pt-m3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))' }}>
        {p.scenes.map((sc, i) => {
          const hidden = p.coreOnly && !sc.core;
          const here = i === p.sceneIndex;
          const act = ACTS[sc.act];
          return (
            <li key={sc.id}>
              <button
                type="button"
                data-field={groundOfAct(sc.act)}
                aria-current={here ? 'location' : undefined}
                disabled={hidden}
                onClick={() => {
                  p.goScene(i);
                  p.closeOverlay();
                }}
                className={`flex min-h-[176px] w-full flex-col justify-between gap-m1 bg-paper p-m2 text-left text-ink ${
                  hidden ? 'cursor-not-allowed border-2 border-dashed border-muted opacity-60' : sc.core ? 'border-2 border-ink' : 'border-2 border-dashed border-ink'
                } ${here ? 'outline outline-[3px] outline-offset-[3px] outline-ink' : ''}`}
              >
                <span className="flex items-center justify-between gap-m1">
                  <span className="label tabular-nums">{i + 1}</span>
                  <Glyph name={act.glyph} size={32} />
                </span>
                <span className="text-[16px] font-semibold leading-[20px]">{sc.title}</span>
                <span className="flex flex-wrap gap-[4px]">
                  {sc.provenance.slice(0, 2).map((pv) => (
                    <ProvenanceTag key={pv} prov={pv} className="!px-[8px] !text-[14px]" />
                  ))}
                  <span className="label ml-auto self-center">{sc.core ? 'core' : 'optional'}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </OverlayField>
  );
}
