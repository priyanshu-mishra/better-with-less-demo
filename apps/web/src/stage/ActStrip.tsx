import { Glyph } from '@/design/Glyph';
import { ACTS } from './acts';
import { usePresenter } from './PresenterProvider';

/** Six numbered act modules with their pictograms. Current = filled, done = outlined, upcoming = dashed. */
export function ActStrip({ className = '', height = 56 }: { className?: string; height?: 56 | 48 }) {
  const p = usePresenter();
  const cur = p.scene.act;
  return (
    <nav
      aria-label="acts"
      className={`flex items-stretch gap-0 border-b-2 border-ink bg-paper text-ink ${className}`}
      style={{ height, borderBottomWidth: p.mode === 'present' ? 'var(--rule-strong)' : undefined }}
    >
      {ACTS.map((a) => {
        const state = a.n === cur ? 'current' : a.n < cur ? 'done' : 'upcoming';
        const cls =
          state === 'current'
            ? 'border-ink bg-ink text-paper'
            : state === 'done'
              ? 'border-ink bg-paper text-ink hover:bg-sage hover:text-navy'
              : 'border-dashed border-muted bg-paper text-muted hover:border-ink hover:text-ink';
        return (
          <button
            key={a.n}
            type="button"
            aria-current={state === 'current' ? 'step' : undefined}
            aria-label={`act ${a.n}: ${a.name}`}
            title={a.name}
            onClick={(e) => {
              e.currentTarget.blur();
              p.goAct(a.n);
            }}
            className={`flex min-w-0 flex-1 items-center justify-center gap-[4px] border-2 ${a.n > 0 ? '-ml-[2px]' : ''} px-[4px] transition-colors duration-d1 ease-programme min-[640px]:w-[var(--w)] min-[640px]:flex-none min-[640px]:gap-m1 min-[640px]:px-m2 ${cls}`}
            style={{ ['--w' as string]: `${height + 40}px` }}
          >
            <span className="label tabular-nums">{a.n}</span>
            <Glyph name={a.glyph} size={height === 56 ? 32 : 24} />
          </button>
        );
      })}
      <div className="ml-auto hidden items-center gap-m3 px-m3 min-[640px]:flex">
        <span className="label hidden text-muted min-[900px]:inline">{ACTS[cur].name}</span>
        {p.coreOnly && <span className="label border-2 border-ink px-[12px] py-[4px]">core only</span>}
        {p.theme === 'theatre' && <span className="label border-2 border-ink px-[12px] py-[4px]">theatre</span>}
      </div>
    </nav>
  );
}
