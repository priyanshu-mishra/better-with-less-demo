import { usePresenter } from './PresenterProvider';

/** B black screen, W white screen. Any key or click returns. */
export function Blackout() {
  const p = usePresenter();
  if (p.overlay !== 'black' && p.overlay !== 'white') return null;
  return (
    <div
      role="presentation"
      onClick={p.closeOverlay}
      className="fixed inset-0 z-[100] cursor-pointer"
      style={{ background: p.overlay === 'black' ? '#000' : '#fff' }}
    />
  );
}
