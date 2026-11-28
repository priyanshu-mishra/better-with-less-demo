import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { SCENES } from '@/scenes/registry';
import type { Depth, Mode, SceneDef } from '@/types';
import { formatHash, parseHash } from './routing';
import { dispatchSceneKey, isTypingTarget } from './useKeys';

export type Overlay = 'none' | 'overview' | 'shortcuts' | 'index' | 'live' | 'black' | 'white';
export type Theme = 'light' | 'theatre';

interface State {
  /** the visitor's preferred mode; the effective mode also depends on window size */
  modePref: Mode;
  sceneIndex: number;
  step: number;
  depth: Depth;
  theme: Theme;
  coreOnly: boolean;
  overlay: Overlay;
  /** bumps on every user-initiated jump so the reader knows to scroll */
  jumpNonce: number;
}

export interface Presenter extends State {
  /** effective mode: present only when preferred and the window fits the 1280 x 720 minimum */
  mode: Mode;
  tooSmall: boolean;
  scenes: SceneDef[];
  scene: SceneDef;
  /** indices (into scenes) navigation walks, honouring core-only */
  visible: number[];
  /** 1-based position of the current scene among visible scenes */
  position: number;
  total: number;
  next: () => void;
  prev: () => void;
  nextScene: () => void;
  prevScene: () => void;
  goScene: (index: number, step?: number) => void;
  goAct: (act: number) => void;
  first: () => void;
  last: () => void;
  setMode: (m: Mode) => void;
  toggleMode: () => void;
  presentFrom: (index: number, step?: number) => void;
  setDepth: (d: Depth) => void;
  toggleDepth: () => void;
  setTheme: (t: Theme) => void;
  toggleTheme: () => void;
  setCoreOnly: (v: boolean) => void;
  toggleCore: () => void;
  toggleFullscreen: () => void;
  setOverlay: (o: Overlay) => void;
  toggleOverlay: (o: Exclude<Overlay, 'none'>) => void;
  closeOverlay: () => void;
  /** reader scroll reports the scene in view and its scrubbed step, without scrolling the page */
  syncFromReader: (index: number, step: number) => void;
  /** the dev route in the hash (e.g. "pictograms" for #/__pictograms), if any */
  devRoute?: string;
}

const Ctx = createContext<Presenter | null>(null);

export function usePresenter(): Presenter {
  const v = useContext(Ctx);
  if (!v) throw new Error('usePresenter must be used inside <PresenterProvider>');
  return v;
}

/* ---------- persistence: always try/catch, the app works without storage ---------- */
const store = {
  get(k: string): string | null {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set(k: string, v: string): void {
    try {
      localStorage.setItem(k, v);
    } catch {
      /* storage blocked */
    }
  },
};

const MIN_W = 1280;
const MIN_H = 720;
const fits = () => window.innerWidth >= MIN_W && window.innerHeight >= MIN_H;

function initialState(): State {
  const route = parseHash(window.location.hash);
  const forced = new URLSearchParams(window.location.search).has('present');
  const modePref: Mode = forced || store.get('bwl3_mode') === 'present' ? 'present' : 'read';
  const sceneIndex = route.sceneIndex ?? 0;
  return {
    modePref,
    sceneIndex,
    step: route.step ?? 0,
    depth: store.get('bwl3_depth') === 'phd' ? 'phd' : 'plain',
    theme: store.get('bwl3_theme') === 'theatre' ? 'theatre' : 'light',
    coreOnly: store.get('bwl3_core') === '1',
    overlay: 'none',
    jumpNonce: 1,
  };
}

const isVisible = (i: number, coreOnly: boolean) => !coreOnly || SCENES[i].core;

function visibleIndices(coreOnly: boolean): number[] {
  const out: number[] = [];
  SCENES.forEach((_, i) => isVisible(i, coreOnly) && out.push(i));
  return out;
}

/** Nearest visible scene at or after `from` in direction `dir`; undefined at the ends. */
function stepScene(from: number, dir: 1 | -1, coreOnly: boolean): number | undefined {
  for (let i = from + dir; i >= 0 && i < SCENES.length; i += dir) if (isVisible(i, coreOnly)) return i;
  return undefined;
}

export function PresenterProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<State>(initialState);
  const [tooSmall, setTooSmall] = useState<boolean>(() => !fits());
  const [route, setRoute] = useState(() => parseHash(window.location.hash));
  const [announce, setAnnounce] = useState('');
  const ref = useRef(s);
  ref.current = s;

  const mode: Mode = s.modePref === 'present' && !tooSmall ? 'present' : 'read';
  const modeRef = useRef(mode);
  modeRef.current = mode;

  /* ---------- DOM attributes ---------- */
  useEffect(() => {
    document.documentElement.dataset.mode = mode;
  }, [mode]);
  useEffect(() => {
    document.documentElement.dataset.theme = s.theme;
  }, [s.theme]);

  /* ---------- window size ---------- */
  useEffect(() => {
    let raf = 0;
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setTooSmall(!fits()));
    };
    window.addEventListener('resize', on);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', on);
    };
  }, []);

  /* ---------- state -> hash (replaceState: no history spam) ---------- */
  useEffect(() => {
    if (route.dev) return;
    const h = formatHash(s.sceneIndex, s.step, mode === 'present');
    if (window.location.hash !== h) {
      try {
        window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}${h}`);
      } catch {
        /* sandboxed frames may refuse */
      }
    }
  }, [s.sceneIndex, s.step, mode, route.dev]);

  /* ---------- presenter notes window: broadcast where we are ---------- */
  const chanRef = useRef<BroadcastChannel | null>(null);
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const c = new BroadcastChannel('bwl3');
    chanRef.current = c;
    c.onmessage = (e: MessageEvent<{ type?: string }>) => {
      if (e.data?.type === 'hello') c.postMessage({ type: 'state', sceneIndex: ref.current.sceneIndex, step: ref.current.step });
    };
    return () => {
      c.close();
      chanRef.current = null;
    };
  }, []);
  useEffect(() => {
    chanRef.current?.postMessage({ type: 'state', sceneIndex: s.sceneIndex, step: s.step });
  }, [s.sceneIndex, s.step]);

  /* ---------- hash -> state (manual edits, links) ---------- */
  useEffect(() => {
    const on = () => {
      const r = parseHash(window.location.hash);
      setRoute(r);
      if (r.sceneIndex === undefined) return;
      const cur = ref.current;
      const step = r.step ?? 0;
      if (r.sceneIndex !== cur.sceneIndex || (r.step !== undefined && step !== cur.step)) {
        setS((p) => ({ ...p, sceneIndex: r.sceneIndex!, step, jumpNonce: p.jumpNonce + 1 }));
      }
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  /* ---------- actions ---------- */
  const go = useCallback((sceneIndex: number, step = 0) => {
    const i = Math.max(0, Math.min(SCENES.length - 1, sceneIndex));
    const st = Math.max(0, Math.min(SCENES[i].steps - 1, step));
    setS((p) => ({ ...p, sceneIndex: i, step: st, jumpNonce: p.jumpNonce + 1 }));
  }, []);

  const nextScene = useCallback(() => {
    const c = ref.current;
    const n = stepScene(c.sceneIndex, 1, c.coreOnly);
    if (n !== undefined) go(n, 0);
  }, [go]);
  const prevScene = useCallback(() => {
    const c = ref.current;
    const n = stepScene(c.sceneIndex, -1, c.coreOnly);
    if (n !== undefined) go(n, 0);
  }, [go]);
  const next = useCallback(() => {
    const c = ref.current;
    if (c.step < SCENES[c.sceneIndex].steps - 1) setS((p) => ({ ...p, step: p.step + 1 }));
    else nextScene();
  }, [nextScene]);
  const prev = useCallback(() => {
    const c = ref.current;
    if (c.step > 0) setS((p) => ({ ...p, step: p.step - 1 }));
    else {
      const n = stepScene(c.sceneIndex, -1, c.coreOnly);
      if (n !== undefined) go(n, SCENES[n].steps - 1);
    }
  }, [go]);

  const goAct = useCallback(
    (act: number) => {
      const c = ref.current;
      const i = SCENES.findIndex((sc, idx) => sc.act === act && isVisible(idx, c.coreOnly));
      if (i >= 0) go(i, 0);
    },
    [go],
  );
  const first = useCallback(() => {
    const v = visibleIndices(ref.current.coreOnly);
    if (v.length) go(v[0], 0);
  }, [go]);
  const last = useCallback(() => {
    const v = visibleIndices(ref.current.coreOnly);
    if (v.length) go(v[v.length - 1], SCENES[v[v.length - 1]].steps - 1);
  }, [go]);

  const setMode = useCallback((m: Mode) => {
    store.set('bwl3_mode', m);
    setS((p) => ({ ...p, modePref: m, overlay: 'none' }));
  }, []);
  const toggleMode = useCallback(() => setMode(ref.current.modePref === 'present' ? 'read' : 'present'), [setMode]);
  const presentFrom = useCallback(
    (index: number, step = 0) => {
      store.set('bwl3_mode', 'present');
      setS((p) => ({ ...p, modePref: 'present', sceneIndex: index, step, overlay: 'none', jumpNonce: p.jumpNonce + 1 }));
    },
    [],
  );

  const setDepth = useCallback((d: Depth) => {
    store.set('bwl3_depth', d);
    setS((p) => ({ ...p, depth: d }));
  }, []);
  const toggleDepth = useCallback(() => setDepth(ref.current.depth === 'plain' ? 'phd' : 'plain'), [setDepth]);
  const setTheme = useCallback((t: Theme) => {
    store.set('bwl3_theme', t);
    setS((p) => ({ ...p, theme: t }));
  }, []);
  const toggleTheme = useCallback(() => setTheme(ref.current.theme === 'light' ? 'theatre' : 'light'), [setTheme]);

  const setCoreOnly = useCallback((v: boolean) => {
    store.set('bwl3_core', v ? '1' : '0');
    setS((p) => {
      let idx = p.sceneIndex;
      if (v && !SCENES[idx].core) {
        idx = stepScene(idx, 1, true) ?? stepScene(idx, -1, true) ?? idx;
      }
      return { ...p, coreOnly: v, sceneIndex: idx, step: idx === p.sceneIndex ? p.step : 0, jumpNonce: idx === p.sceneIndex ? p.jumpNonce : p.jumpNonce + 1 };
    });
  }, []);
  const toggleCore = useCallback(() => setCoreOnly(!ref.current.coreOnly), [setCoreOnly]);

  const toggleFullscreen = useCallback(() => {
    try {
      if (document.fullscreenElement) void document.exitFullscreen();
      else void document.documentElement.requestFullscreen();
    } catch {
      /* not allowed here */
    }
  }, []);

  const setOverlay = useCallback((o: Overlay) => setS((p) => ({ ...p, overlay: o })), []);
  const toggleOverlay = useCallback(
    (o: Exclude<Overlay, 'none'>) => setS((p) => ({ ...p, overlay: p.overlay === o ? 'none' : o })),
    [],
  );
  const closeOverlay = useCallback(() => setS((p) => ({ ...p, overlay: 'none' })), []);

  const syncFromReader = useCallback((index: number, step: number) => {
    setS((p) => (p.sceneIndex === index && p.step === step ? p : { ...p, sceneIndex: index, step }));
  }, []);

  /* ---------- global keys ---------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      const st = ref.current;
      const present = modeRef.current === 'present';

      // black or white screen: any key returns
      if (st.overlay === 'black' || st.overlay === 'white') {
        e.preventDefault();
        setS((p) => ({ ...p, overlay: 'none' }));
        return;
      }

      if (e.key === 'Escape') {
        if (st.overlay !== 'none') {
          e.preventDefault();
          setS((p) => ({ ...p, overlay: 'none' }));
        }
        return;
      }

      // suspended while typing or while a native control owns the key
      if (isTypingTarget(e.target)) return;
      const t = e.target as HTMLElement | null;
      if (t && t.closest) {
        if ((e.key === ' ' || e.key === 'Enter') && t.closest('button, a[href], summary, [role="button"], [role="radio"]')) return;
        if (e.key.startsWith('Arrow') && t.closest('[role="radiogroup"], [role="tablist"], [role="slider"], [role="listbox"]')) return;
      }

      const k = e.key;
      const overlayOpen = st.overlay !== 'none';
      if (!overlayOpen && dispatchSceneKey(e)) return;

      const handled = (fn: () => void) => {
        e.preventDefault();
        fn();
      };

      // act jumps
      if (/^[0-5]$/.test(k) && !e.shiftKey) {
        if (overlayOpen) return;
        return handled(() => goAct(Number(k)));
      }

      switch (k) {
        case 'ArrowRight':
          if (overlayOpen) return;
          if (e.shiftKey) return handled(nextScene);
          if (present) return handled(next);
          return;
        case 'ArrowLeft':
          if (overlayOpen) return;
          if (e.shiftKey) return handled(prevScene);
          if (present) return handled(prev);
          return;
        case 'PageDown':
          if (overlayOpen || !present) return;
          return handled(next);
        case 'PageUp':
          if (overlayOpen || !present) return;
          return handled(prev);
        case ' ':
          if (overlayOpen || !present) return;
          return handled(e.shiftKey ? prev : next);
        case 'Home':
          if (overlayOpen) return;
          return handled(first);
        case 'End':
          if (overlayOpen) return;
          return handled(last);
        case 'g':
        case 'G':
          return handled(() => toggleOverlay('overview'));
        case 'i':
        case 'I':
          return handled(() => toggleOverlay('index'));
        case 'l':
        case 'L':
          return handled(() => toggleOverlay('live'));
        case '?':
        case '/':
          return handled(() => toggleOverlay('shortcuts'));
        case 's':
        case 'S':
          return handled(toggleCore);
        case 'd':
        case 'D':
          return handled(toggleDepth);
        case 't':
        case 'T':
          return handled(toggleTheme);
        case 'f':
        case 'F':
          return handled(toggleFullscreen);
        case 'p':
        case 'P':
          return handled(toggleMode);
        case 'b':
        case 'B':
          return handled(() => setOverlay('black'));
        case 'w':
        case 'W':
          return handled(() => setOverlay('white'));
        case 'n':
        case 'N':
          return handled(() => {
            try {
              window.open(`${window.location.pathname}?notes${window.location.hash}`, 'bwl3-notes', 'popup,width=720,height=640');
            } catch {
              /* popup blocked */
            }
          });
        default:
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goAct, next, prev, nextScene, prevScene, first, last, toggleOverlay, toggleCore, toggleDepth, toggleTheme, toggleFullscreen, toggleMode, setOverlay]);

  /* ---------- derived ---------- */
  const visible = useMemo(() => visibleIndices(s.coreOnly), [s.coreOnly]);
  const scene = SCENES[s.sceneIndex];
  const position = Math.max(1, visible.indexOf(s.sceneIndex) + 1);
  const total = visible.length;

  /* ---------- polite live-region announcement ---------- */
  useEffect(() => {
    const id = window.setTimeout(
      () => setAnnounce(`scene ${position} of ${total}, step ${s.step + 1} of ${scene.steps}: ${scene.title}`),
      mode === 'read' ? 400 : 0,
    );
    return () => window.clearTimeout(id);
  }, [position, total, s.step, scene, mode]);

  const value: Presenter = {
    ...s,
    mode,
    tooSmall,
    scenes: SCENES,
    scene,
    visible,
    position,
    total,
    next,
    prev,
    nextScene,
    prevScene,
    goScene: go,
    goAct,
    first,
    last,
    setMode,
    toggleMode,
    presentFrom,
    setDepth,
    toggleDepth,
    setTheme,
    toggleTheme,
    setCoreOnly,
    toggleCore,
    toggleFullscreen,
    setOverlay,
    toggleOverlay,
    closeOverlay,
    syncFromReader,
    devRoute: route.dev,
  };

  return (
    <Ctx.Provider value={value}>
      {children}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announce}
      </div>
    </Ctx.Provider>
  );
}

