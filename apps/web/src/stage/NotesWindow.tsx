import { useEffect, useRef, useState } from 'react';
import { NOTES } from '@/data/notes';
import { SCENES } from '@/scenes/registry';
import { parseHash } from './routing';

export const NOTES_CHANNEL = 'bwl3';

interface Sync {
  sceneIndex: number;
  step: number;
}

const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

/** The presenter's second screen: `?notes`. Follows the main window over BroadcastChannel and shows the current
 *  scene's notes, the next scene's title and a timer. It never drives the stage. */
export function NotesWindow() {
  const [pos, setPos] = useState<Sync>(() => ({ sceneIndex: parseHash(window.location.hash).sceneIndex ?? 0, step: 0 }));
  const [secs, setSecs] = useState(0);
  const [running, setRunning] = useState(true);
  const chan = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const c = new BroadcastChannel(NOTES_CHANNEL);
    chan.current = c;
    c.onmessage = (e: MessageEvent<{ type: string } & Partial<Sync>>) => {
      if (e.data?.type === 'state' && typeof e.data.sceneIndex === 'number') setPos({ sceneIndex: e.data.sceneIndex, step: e.data.step ?? 0 });
    };
    c.postMessage({ type: 'hello' });
    return () => c.close();
  }, []);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setSecs((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const scene = SCENES[pos.sceneIndex] ?? SCENES[0];
  const next = SCENES[pos.sceneIndex + 1];
  const note = NOTES[scene.id] ?? scene.notes ?? 'no notes for this scene.';
  const btn = 'label min-h-[48px] border-2 border-ink bg-paper px-m3 py-m1 text-ink hover:bg-ink hover:text-paper';

  return (
    <main className="flex min-h-screen flex-col gap-m4 bg-paper p-m4 text-ink">
      <header className="flex flex-wrap items-end justify-between gap-m3 border-b-2 border-ink pb-m3">
        <div className="min-w-0">
          <p className="label text-muted">
            presenter notes · scene {pos.sceneIndex + 1} of {SCENES.length} · step {pos.step + 1} of {scene.steps}
          </p>
          <h1 className="text-title text-balance">{scene.title}</h1>
        </div>
        <div className="flex items-center gap-m2">
          <span className="figure tabular-nums" role="timer" aria-label="elapsed time">
            {fmt(secs)}
          </span>
          <button type="button" className={btn} onClick={() => setRunning((r) => !r)}>
            {running ? 'pause' : 'resume'}
          </button>
          <button type="button" className={btn} onClick={() => setSecs(0)}>
            reset
          </button>
        </div>
      </header>
      <p className="max-w-[60ch] text-lead leading-snug">{note}</p>
      <footer className="mt-auto border-t-2 border-ink pt-m3">
        <p className="label text-muted">next</p>
        <p className="text-heading">{next ? next.title : 'end of the programme'}</p>
      </footer>
    </main>
  );
}
