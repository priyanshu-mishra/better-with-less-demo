import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { PaperData, TraceBundle } from '@/types';
import { loadBundle, type Loaded } from './load';
import { checkQuizAgainstTraces } from './quiz';

const Ctx = createContext<Loaded | null>(null);

export function useBundle(): { traces: TraceBundle; paper: PaperData } {
  const v = useContext(Ctx);
  if (!v) throw new Error('useBundle must be used inside <BundleProvider>');
  return v;
}

export function BundleProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ loaded?: Loaded; error?: string }>({});

  useEffect(() => {
    let live = true;
    loadBundle()
      .then((loaded) => {
        if (!live) return;
        if (import.meta.env.DEV) checkQuizAgainstTraces();
        setState({ loaded });
      })
      .catch((e: unknown) => live && setState({ error: e instanceof Error ? e.message : 'unknown error' }));
    return () => {
      live = false;
    };
  }, []);

  if (state.loaded) return <Ctx.Provider value={state.loaded}>{children}</Ctx.Provider>;

  const failed = Boolean(state.error);
  return (
    <main className="grid min-h-screen place-items-center bg-paper p-m3 text-ink">
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-[160px] w-full max-w-[640px] flex-col justify-center gap-m1 border-2 border-dashed border-muted p-m4"
      >
        <p className="label text-muted">{failed ? 'the programme did not load' : 'loading the programme'}</p>
        {failed && <p className="text-body text-ink">The data files could not be fetched. Reload the page. {state.error}</p>}
      </div>
    </main>
  );
}
