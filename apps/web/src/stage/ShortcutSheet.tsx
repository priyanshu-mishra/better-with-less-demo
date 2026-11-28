import { KeyHint } from '@/design/KeyHint';
import { OverlayField } from './OverlayField';
import { usePresenter } from './PresenterProvider';

const ROWS: Array<{ keys: string[]; what: string }> = [
  { keys: ['→', 'Space', 'PgDn'], what: 'next step, then next scene' },
  { keys: ['←', 'Shift+Space', 'PgUp'], what: 'previous step, then previous scene' },
  { keys: ['Shift+→', 'Shift+←'], what: 'next or previous scene' },
  { keys: ['Home', 'End'], what: 'first or last scene' },
  { keys: ['0', '1', '2', '3', '4', '5'], what: 'first scene of that act' },
  { keys: ['G'], what: 'overview of every scene' },
  { keys: ['S'], what: 'core scenes only, on or off' },
  { keys: ['D'], what: 'depth: plain english or phd math & systems' },
  { keys: ['T'], what: 'theme: light or theatre (dark room)' },
  { keys: ['F'], what: 'fullscreen' },
  { keys: ['P'], what: 'presenter stage or reader' },
  { keys: ['B', 'W'], what: 'black or white screen; any key returns' },
  { keys: ['N'], what: 'presenter notes window (second screen)' },
  { keys: ['L'], what: 'live engine panel' },
  { keys: ['I'], what: 'programme index (glossary)' },
  { keys: ['? or /'], what: 'this sheet' },
  { keys: ['Esc'], what: 'close the open panel' },
];

export function ShortcutSheet({ placement }: { placement: 'stage' | 'viewport' }) {
  const p = usePresenter();
  const keys = p.scene.keys;
  return (
    <OverlayField label="keys" onClose={p.closeOverlay} placement={placement}>
      <dl className="flex flex-col">
        {ROWS.map((r) => (
          <div key={r.what} className="flex items-center justify-between gap-m2 border-b-2 border-ink/20 py-m1">
            <dt className="flex flex-wrap gap-[4px]">
              {r.keys.map((k) => (
                <KeyHint key={k} k={k} />
              ))}
            </dt>
            <dd className="text-right text-[16px] leading-[22px]">{r.what}</dd>
          </div>
        ))}
      </dl>
      {keys && (
        <div className="flex flex-col gap-m1 border-t-2 border-ink pt-m2">
          <p className="label text-muted">in this scene</p>
          {Object.entries(keys).map(([k, v]) => (
            <KeyHint key={k} k={k}>
              {v}
            </KeyHint>
          ))}
        </div>
      )}
      <p className="text-[16px] leading-[22px] text-muted">
        In reader mode the arrows, Space and Page keys scroll the page as usual; Shift+arrows, the number keys and Home/End jump between scenes.
      </p>
    </OverlayField>
  );
}
