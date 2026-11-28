import { LivePanel } from './LivePanel';
import { Overview } from './Overview';
import { usePresenter } from './PresenterProvider';
import { ProgrammeIndex } from './ProgrammeIndex';
import { ShortcutSheet } from './ShortcutSheet';

/** The four panels. `stage` positions them inside the scaled 1600 x 900 box; `viewport` fixes them to the window. */
export function Overlays({ placement }: { placement: 'stage' | 'viewport' }) {
  const { overlay } = usePresenter();
  switch (overlay) {
    case 'overview':
      return <Overview placement={placement} />;
    case 'shortcuts':
      return <ShortcutSheet placement={placement} />;
    case 'index':
      return <ProgrammeIndex placement={placement} />;
    case 'live':
      return <LivePanel placement={placement} />;
    default:
      return null;
  }
}
