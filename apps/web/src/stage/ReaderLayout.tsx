import { useCallback, useEffect, useRef, useState } from 'react';
import { CREDITS_LINE, PAPER_AFFILIATION } from '@/data/credits';
import { useBundle } from '@/data/BundleProvider';
import { Button } from '@/design/Button';
import { ProvenanceTag, PROV_LABEL, PROV_LEGEND } from '@/design/ProvenanceTag';
import type { Prov, SceneDef } from '@/types';
import { ActRail } from './ActRail';
import { groundOfAct } from './acts';
import { Overlays } from './Overlays';
import { usePresenter } from './PresenterProvider';
import { SceneHost } from './SceneHost';
import { useMedia, useReducedMotion } from './useReducedMotion';

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

type Register = (index: number, el: HTMLElement | null) => void;

interface ReaderSceneProps {
  index: number;
  def: SceneDef;
  step: number;
  active: boolean;
  canSticky: boolean;
  register: Register;
}

/** One scene in the scroll. Steps scrub with scroll progress: a sticky frame inside a tall track when the scene fits
 *  the viewport, otherwise a plain flow with progress taken from how far the scene has crossed the screen. */
function ReaderScene({ index, def, step, active, canSticky, register }: ReaderSceneProps) {
  const p = usePresenter();
  const trackRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(index < 2);
  const [sticky, setSticky] = useState(false);
  const stickyRef = useRef(false);
  const ground = groundOfAct(def.act);

  useEffect(() => {
    register(index, trackRef.current);
    return () => register(index, null);
  }, [index, register]);

  useEffect(() => {
    const el = trackRef.current;
    if (!el || near) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: '120% 0px 120% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [near]);

  // Sticky only when the scene's frame fits the viewport. Hysteresis keeps it from flapping near the limit.
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const measure = () => {
      const h = el.offsetHeight;
      const vh = window.innerHeight;
      const was = stickyRef.current;
      const next = canSticky && (was ? h <= vh * 1.02 : h <= vh * 0.98);
      if (next !== was) {
        stickyRef.current = next;
        setSticky(next);
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [canSticky]);

  const theatreBand = p.theme === 'theatre' && (ground === 'sage' || ground === 'cyan');

  return (
    <div
      ref={trackRef}
      data-field={ground}
      data-track={def.id}
      className="group/scene relative bg-paper text-ink"
      style={{ minHeight: sticky ? `${100 + (def.steps - 1) * 50}vh` : '100vh' }}
    >
      {theatreBand && <div aria-hidden className="h-[16px]" style={{ background: `rgb(var(--act-${def.act}))` }} />}
      <div ref={frameRef} className={`relative ${sticky ? 'sticky top-0' : ''}`}>
        <SceneHost
          def={def}
          step={step}
          active={active}
          mode="read"
          depth={p.depth}
          theme={p.theme}
          position={Math.max(1, p.visible.indexOf(index) + 1)}
          total={p.total}
          setDepth={p.setDepth}
          near={near}
          presentFromHere={() => p.presentFrom(index, step)}
        />
        <Button
          variant="secondary"
          onClick={() => p.presentFrom(index, step)}
          className="absolute right-m2 top-m2 z-10 hidden !bg-paper opacity-0 focus-visible:opacity-100 group-focus-within/scene:opacity-100 group-hover/scene:opacity-100 min-[1280px]:inline-flex"
        >
          present from here
        </Button>
      </div>
    </div>
  );
}

const LEGEND = PROV_LEGEND;

function ReaderFooter() {
  const { paper } = useBundle();
  const m = paper.meta;
  return (
    <footer className="flex flex-col gap-m3 border-t-2 border-ink bg-paper px-m2 py-m6 text-ink md:px-m6">
      <p className="text-body font-semibold">{CREDITS_LINE}</p>
      <p className="max-w-[72ch] text-[16px] leading-[24px]">
        {m.authors.join(', ')}. <span className="font-semibold">{m.title}</span>. {PAPER_AFFILIATION} · {m.arxiv_id} ({m.venue_year}).
      </p>
      <dl className="flex flex-col gap-m1">
        <dt className="label text-muted">how to read the tags</dt>
        {(Object.keys(LEGEND) as Prov[]).map((k) => (
          <dd key={k} className="flex flex-wrap items-center gap-m2">
            <ProvenanceTag prov={k} />
            <span className="text-[16px] leading-[24px]">{LEGEND[k]}</span>
            <span className="sr-only">{PROV_LABEL[k]}</span>
          </dd>
        ))}
      </dl>
    </footer>
  );
}

export function ReaderLayout() {
  const p = usePresenter();
  const reduced = useReducedMotion();
  const canSticky = useMedia('(min-height: 480px)');

  const tracks = useRef(new Map<number, HTMLElement>());
  const ignoreSyncUntil = useRef(0);
  const [steps, setSteps] = useState<Record<number, number>>({});
  const [activeIdx, setActiveIdx] = useState<number>(p.sceneIndex);

  const register = useCallback<Register>((i, el) => {
    if (el) tracks.current.set(i, el);
    else tracks.current.delete(i);
  }, []);

  /* scroll -> active scene and scrubbed step */
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      raf = 0;
      const vh = window.innerHeight;
      let act = -1;
      const next: Record<number, number> = {};
      for (const i of p.visible) {
        const el = tracks.current.get(i);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (r.top <= vh * 0.5 && r.bottom > vh * 0.5) act = i;
                // sticky: progress through the tall track; flow (frame taller than the screen): progress through reading the frame
        const travel = r.height - vh;
        const prog = travel > 0 ? -r.top / travel : 0;
        const n = p.scenes[i].steps;
        next[i] = Math.min(n - 1, Math.floor(clamp01(prog) * n));
      }
      setSteps((prev) => {
        const keys = Object.keys(next);
        return keys.length === Object.keys(prev).length && keys.every((k) => prev[Number(k)] === next[Number(k)]) ? prev : next;
      });
      if (act >= 0) setActiveIdx(act);
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    on();
    const settle = window.setTimeout(on, 300);
    return () => {
      window.removeEventListener('scroll', on);
      window.removeEventListener('resize', on);
      cancelAnimationFrame(raf);
      window.clearTimeout(settle);
    };
  }, [p.visible, p.scenes, canSticky]);

  /* tell the presenter state which scene is in view (hash follows; no scrolling) */
  const activeStep = steps[activeIdx] ?? 0;
  const { syncFromReader } = p;
  useEffect(() => {
    if (performance.now() < ignoreSyncUntil.current) return;
    syncFromReader(activeIdx, activeStep);
  }, [activeIdx, activeStep, syncFromReader]);

  /* user-initiated jumps (rail, keys, deep link): scroll the scene into place */
  const lastNonce = useRef(-1);
  useEffect(() => {
    if (lastNonce.current === p.jumpNonce) return;
    const first = lastNonce.current === -1;
    lastNonce.current = p.jumpNonce;
    const go = (smooth: boolean) => {
      const el = tracks.current.get(p.sceneIndex);
      if (!el) return;
      el.scrollIntoView({ block: 'start', behavior: smooth && !reduced ? 'smooth' : 'auto' });
    };
    ignoreSyncUntil.current = performance.now() + (first ? 700 : 1000);
    go(!first);
    // lazy scenes above the target change its position as they load; settle once more
    const t = window.setTimeout(() => {
      const el = tracks.current.get(p.sceneIndex);
      if (el && Math.abs(el.getBoundingClientRect().top) > 80) go(false);
    }, first ? 450 : 1100);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.jumpNonce]);

  const showNotice = p.modePref === 'present' && p.tooSmall;

  return (
    <div className="min-h-screen bg-paper text-ink lg:flex">
      <button
        type="button"
        onClick={() => document.getElementById('main')?.focus()}
        className="label sr-only z-50 border-2 border-ink bg-paper px-m2 py-m1 focus:not-sr-only focus:fixed focus:left-m1 focus:top-m1"
      >
        skip to the scenes
      </button>
      <ActRail />
      <div className="min-w-0 flex-1">
        {showNotice && (
          <div role="status" className="flex flex-wrap items-center gap-m2 border-b-2 border-dashed border-muted bg-paper p-m2 text-[16px] leading-[24px]">
            <span>window too small for the stage, press P for reader mode</span>
            <Button variant="secondary" onClick={() => p.setMode('read')}>
              reader mode
            </Button>
          </div>
        )}
        <h1 className="sr-only">Better with Less Studio: a working replication of Ding et al. 2025</h1>
        <main id="main" tabIndex={-1} className="outline-none">
          {p.visible.map((i) => (
            <ReaderScene
              key={p.scenes[i].id}
              index={i}
              def={p.scenes[i]}
              step={steps[i] ?? 0}
              active={i === activeIdx}
              canSticky={canSticky}
              register={register}
            />
          ))}
        </main>
        <ReaderFooter />
      </div>
      <Overlays placement="viewport" />
    </div>
  );
}
