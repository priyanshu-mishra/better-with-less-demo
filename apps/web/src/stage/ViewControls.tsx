import { Button } from '@/design/Button';
import { Segmented } from '@/design/Segmented';
import { usePresenter } from './PresenterProvider';

/** Depth, theme, core-only and mode as plain controls, for the reader rail and the overview. */
export function ViewControls({ className = '' }: { className?: string }) {
  const p = usePresenter();
  return (
    <div className={`flex flex-col gap-m2 ${className}`}>
      <div className="flex flex-wrap items-center gap-m2">
        <span className="label w-[88px] text-muted">depth</span>
        <Segmented
          label="depth"
          value={p.depth}
          onChange={p.setDepth}
          options={[
            { value: 'plain', label: 'plain english' },
            { value: 'phd', label: 'phd math & systems' },
          ]}
        />
      </div>
      <div className="flex flex-wrap items-center gap-m2">
        <span className="label w-[88px] text-muted">theme</span>
        <Segmented
          label="theme"
          value={p.theme}
          onChange={p.setTheme}
          options={[
            { value: 'light', label: 'light' },
            { value: 'theatre', label: 'theatre (dark room)' },
          ]}
        />
      </div>
      <div className="flex flex-wrap items-center gap-m2">
        <span className="label w-[88px] text-muted">scenes</span>
        <Segmented
          label="which scenes"
          value={p.coreOnly ? 'core' : 'all'}
          onChange={(v) => p.setCoreOnly(v === 'core')}
          options={[
            { value: 'all', label: 'all scenes' },
            { value: 'core', label: 'core only' },
          ]}
        />
      </div>
      <div className="flex flex-wrap items-center gap-m2">
        <span className="label w-[88px] text-muted">mode</span>
        <Button variant="secondary" onClick={p.toggleMode}>
          {p.modePref === 'present' ? 'switch to reader' : 'present from here'}
        </Button>
      </div>
    </div>
  );
}
