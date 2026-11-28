import { useMemo, useState } from 'react';
import { GLOSSARY } from '@/data/glossary';
import { OverlayField } from './OverlayField';
import { usePresenter } from './PresenterProvider';
import { Segmented } from '@/design/Segmented';

/** The glossary: every term the programme uses, in plain english or at phd depth. */
export function ProgrammeIndex({ placement }: { placement: 'stage' | 'viewport' }) {
  const p = usePresenter();
  const [q, setQ] = useState('');
  const rows = useMemo(() => {
    const n = q.trim().toLowerCase();
    return n ? GLOSSARY.filter((g) => [g.term, g.plain, g.phd ?? ''].some((t) => t.toLowerCase().includes(n))) : GLOSSARY;
  }, [q]);

  return (
    <OverlayField label="programme index" onClose={p.closeOverlay} placement={placement}>
      <div className="flex flex-col gap-m2">
        <label className="flex flex-col gap-m1">
          <span className="label">find a term</span>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="min-h-[56px] border-2 border-ink bg-paper px-m2 text-body text-ink placeholder:text-muted"
            placeholder="attention, gate, tokenizer"
          />
        </label>
        <Segmented
          label="definition depth"
          value={p.depth}
          onChange={p.setDepth}
          options={[
            { value: 'plain', label: 'plain english' },
            { value: 'phd', label: 'phd math & systems' },
          ]}
        />
      </div>
      {rows.length === 0 && <p className="border-2 border-dashed border-muted p-m2 text-muted">No term matches that search.</p>}
      <dl className="flex flex-col gap-m3">
        {rows.map((g) => (
          <div key={g.term} className="flex flex-col gap-m1 border-t-2 border-ink pt-m2">
            <dt className="text-[20px] font-semibold leading-[26px]">{g.term}</dt>
            <dd className="text-[16px] leading-[24px]">{p.depth === 'phd' && g.phd ? g.phd : g.plain}</dd>
            <dd className="flex flex-wrap items-center gap-[4px]">
              <span className="label text-muted">scenes</span>
              {g.scenes.map((id) => {
                const i = p.scenes.findIndex((s) => s.id === id);
                if (i < 0) return null;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      p.goScene(i);
                      p.closeOverlay();
                    }}
                    className="label min-h-[32px] border-2 border-ink px-[8px] hover:bg-sage hover:text-navy"
                  >
                    {id}
                  </button>
                );
              })}
            </dd>
          </div>
        ))}
      </dl>
    </OverlayField>
  );
}
