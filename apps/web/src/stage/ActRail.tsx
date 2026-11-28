import { Glyph } from '@/design/Glyph';
import { useMedia } from './useReducedMotion';
import { ACTS } from './acts';
import { ActStrip } from './ActStrip';
import { usePresenter } from './PresenterProvider';
import { ViewControls } from './ViewControls';

/** Reader navigation: a sticky rail at 1024 px and up, a top strip below. */
export function ActRail() {
  const wide = useMedia('(min-width: 1024px)');
  if (!wide) {
    return (
      <div className="sticky top-0 z-30 bg-paper">
        <ActStrip height={48} />
      </div>
    );
  }
  return <Rail />;
}

function Rail() {
  const p = usePresenter();
  const cur = p.scene.act;
  return (
    <aside
      aria-label="programme"
      className="sticky top-0 flex h-screen w-[288px] shrink-0 flex-col gap-m2 overflow-y-auto border-r-2 border-ink bg-paper px-m2 py-m2 text-ink"
    >
      <p className="text-heading lowercase leading-tight">better with less studio</p>
      <nav aria-label="acts and scenes" className="flex flex-col gap-m1">
        {ACTS.map((a) => {
          const here = a.n === cur;
          const scenes = p.visible.filter((i) => p.scenes[i].act === a.n);
          if (!scenes.length) return null;
          return (
            <div key={a.n} className="flex flex-col gap-m1">
              <button
                type="button"
                aria-current={here ? 'step' : undefined}
                onClick={() => p.goAct(a.n)}
                className={`flex items-center gap-m2 border-2 p-[5px] text-left transition-colors duration-d1 ease-programme ${
                  here ? 'border-ink bg-ink text-paper' : a.n < cur ? 'border-ink hover:bg-sage hover:text-navy' : 'border-dashed border-muted text-muted hover:border-ink hover:text-ink'
                }`}
              >
                <span className="inline-grid h-[36px] w-[36px] shrink-0 place-items-center">
                  <Glyph name={a.glyph} size={24} />
                </span>
                <span className="label">
                  {a.n} · {a.name}
                </span>
              </button>
              {here && (
                <ol className="flex flex-col pb-m1 pl-[48px]">
                  {scenes.map((i) => {
                    const sc = p.scenes[i];
                    return (
                      <li key={sc.id}>
                        <a
                          href={`#/${sc.id}`}
                          aria-current={i === p.sceneIndex ? 'location' : undefined}
                          onClick={(e) => {
                            e.preventDefault();
                            p.goScene(i);
                          }}
                          className={`block py-[4px] text-[16px] leading-[22px] no-underline hover:underline ${
                            i === p.sceneIndex ? 'font-semibold' : 'text-muted'
                          } ${sc.core ? '' : 'italic'}`}
                        >
                          {sc.title}
                        </a>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
          );
        })}
      </nav>
      <div className="mt-auto flex flex-col gap-m2 border-t-2 border-ink pt-m2">
        <ViewControls />
        <div className="flex flex-wrap gap-m1">
          {(
            [
              ['overview', 'g', 'overview'],
              ['index', 'i', 'index'],
              ['live', 'l', 'live engine'],
              ['shortcuts', '?', 'keys'],
            ] as const
          ).map(([o, k, label]) => (
            <button
              key={o}
              type="button"
              onClick={() => p.toggleOverlay(o)}
              className="label inline-flex min-h-[38px] items-center gap-m1 border-2 border-ink px-[10px] hover:bg-sage hover:text-navy"
            >
              {label}
              <kbd className="border-2 border-ink px-[6px] font-sans">{k}</kbd>
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
}
