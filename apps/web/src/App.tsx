import { lazy, Suspense, type ComponentType } from 'react';
import { BundleProvider } from '@/data/BundleProvider';
import { Blackout } from '@/stage/Blackout';
import { NotesWindow } from '@/stage/NotesWindow';
import { PresenterProvider, usePresenter } from '@/stage/PresenterProvider';
import { ReaderLayout } from '@/stage/ReaderLayout';
import { Stage } from '@/stage/Stage';

/* Dev-only pictogram gallery (#/__glyphs, #/__pictograms); gated behind import.meta.env.DEV so production builds exclude the chunk. */
const Gallery: ComponentType | null = import.meta.env.DEV
  ? lazy(() => import('./design/pictograms/Gallery'))
  : null;

function Shell() {
  const p = usePresenter();
  if (import.meta.env.DEV && (p.devRoute === 'pictograms' || p.devRoute === 'glyphs') && Gallery) {
    return (
      <Suspense fallback={null}>
        <Gallery />
      </Suspense>
    );
  }
  return (
    <>
      {p.mode === 'present' ? <Stage /> : <ReaderLayout />}
      <Blackout />
    </>
  );
}

export default function App() {
  if (new URLSearchParams(window.location.search).has('notes')) return <NotesWindow />;
  return (
    <BundleProvider>
      <PresenterProvider>
        <Shell />
      </PresenterProvider>
    </BundleProvider>
  );
}
