import { useEffect, useRef, useState } from 'react';
import { ActStrip } from './ActStrip';
import { groundOfAct } from './acts';
import { Overlays } from './Overlays';
import { usePresenter } from './PresenterProvider';
import { SceneHost } from './SceneHost';

export const STAGE_W = 1600;
export const STAGE_H = 900;

function useStageScale(): number {
  const [scale, setScale] = useState(() => Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H));
  useEffect(() => {
    let raf = 0;
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setScale(Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H)));
    };
    window.addEventListener('resize', on);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', on);
    };
  }, []);
  return scale;
}

/** The presenter stage: a fixed 1600 x 900 box, scaled uniformly from its centre, letterboxed in the act ground. */
export function Stage() {
  const p = usePresenter();
  const scale = useStageScale();
  const def = p.scene;
  const ground = groundOfAct(def.act);
  // The camera-glide plays only when the scene changes (the keyed element remounts), never on first paint.
  const entered = useRef({ id: def.id, on: false });
  if (entered.current.id !== def.id) entered.current = { id: def.id, on: true };

  // In theatre the act field shrinks to a 16 px band under the strip, except the drenched blue act.
  const band = p.theme === 'theatre' && (ground === 'sage' || ground === 'cyan');

  return (
    <div data-field={ground} data-stage className="fixed inset-0 overflow-hidden bg-paper text-ink">
      <div
        data-mode-root="present"
        className="@container/scene absolute left-1/2 top-1/2 overflow-hidden bg-paper"
        style={{ width: STAGE_W, height: STAGE_H, transform: `translate(-50%, -50%) scale(${scale})`, transformOrigin: 'center' }}
      >
        <ActStrip height={56} />
        {band && <div aria-hidden className="absolute inset-x-0 z-10 h-[16px]" style={{ top: 56, background: `rgb(var(--act-${def.act}))` }} />}
        <div className="absolute inset-x-0 bottom-0" style={{ top: 56 }}>
          <div key={def.id} className={entered.current.on ? 'camera-enter h-full' : 'h-full'}>
            <SceneHost
              def={def}
              step={p.step}
              active
              mode="present"
              depth={p.depth}
              theme={p.theme}
              position={p.position}
              total={p.total}
              setDepth={p.setDepth}
            />
          </div>
        </div>
        <Overlays placement="stage" />
      </div>
    </div>
  );
}
