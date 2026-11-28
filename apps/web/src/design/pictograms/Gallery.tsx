/**
 * DEV ONLY. Reached at `#/__glyphs` (or `#/__pictograms`) when `import.meta.env.DEV`.
 * Contact sheet for the pictogram family, the charts and the Assembly.
 * Not listed in the scene registry or the overview.
 */
import { lazy, Suspense, useEffect, useState, type CSSProperties } from 'react';
import { Pictogram } from './Pictogram';
import { GLYPH_GROUPS, GLYPHS } from './glyphs';
import { validateGlyph } from './grid';

const ChartsGallery = lazy(() => import('../charts/ChartsGallery'));
const AssemblyGallery = lazy(() => import('../assembly/AssemblyGallery'));

export const GALLERY_HASHES = ['#/__glyphs', '#/__pictograms'];
export const isGalleryHash = (h: string = typeof location !== 'undefined' ? location.hash : '') =>
  GALLERY_HASHES.some((x) => h.startsWith(x));

type Tab = 'glyphs' | 'charts' | 'assembly';
const FIELDS = ['paper', 'writer', 'translator', 'matcher', 'llm', 'extension', 'field-sage', 'baseline'] as const;

function Cell({ name, field, replay }: { name: string; field: string; replay: number }) {
  const g = GLYPHS[name];
  const issues = validateGlyph(g);
  const onField = field !== 'paper';
  const fg = field === 'llm' ? 'rgb(var(--white))' : onField ? 'rgb(var(--navy))' : 'rgb(var(--ink))';
  return (
    <div style={{ borderTop: '2px solid rgb(var(--ink))', paddingTop: 8 }}>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12 }}>
        <div
          style={{
            background: onField ? `rgb(var(--${field}))` : 'transparent',
            outline: onField ? '2px solid rgb(var(--ink))' : 'none',
            color: fg,
            padding: 8,
          }}
        >
          <Pictogram name={name} size={96} draw={replay > 0 ? true : undefined} key={replay} decorative />
        </div>
        <div style={{ display: 'grid', gap: 8, color: 'rgb(var(--ink))' }}>
          <Pictogram name={name} size={48} decorative />
          <Pictogram name={name} size={24} decorative />
        </div>
      </div>
      <div style={{ font: '600 14px/1.3 system-ui', textTransform: 'uppercase', letterSpacing: '.04em', marginTop: 6, color: 'rgb(var(--ink))' }}>
        {name}
      </div>
      {issues.length > 0 && (
        <div style={{ font: '500 12px/1.3 ui-monospace', color: 'rgb(var(--fail-ink))' }}>
          {issues.slice(0, 3).map((i, k) => (
            <div key={k}>{i.message}</div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Gallery() {
  const [tab, setTab] = useState<Tab>('glyphs');
  const [theatre, setTheatre] = useState(false);
  useEffect(() => {
    const el = document.documentElement;
    const prev = el.getAttribute('data-theme');
    if (theatre) el.setAttribute('data-theme', 'theatre');
    else el.removeAttribute('data-theme');
    return () => {
      if (prev) el.setAttribute('data-theme', prev);
      else el.removeAttribute('data-theme');
    };
  }, [theatre]);
  const [field, setField] = useState<string>('paper');
  const [replay, setReplay] = useState(0);
  const [big, setBig] = useState('writer');
  const all = Object.keys(GLYPHS);
  const btn = (on: boolean): CSSProperties => ({
    font: '600 14px/1 system-ui', textTransform: 'uppercase', letterSpacing: '.04em', padding: '10px 14px',
    border: '2px solid rgb(var(--ink))', background: on ? 'rgb(var(--ink))' : 'rgb(var(--paper))',
    color: on ? 'rgb(var(--paper))' : 'rgb(var(--ink))', cursor: 'pointer', borderRadius: 0,
  });

  return (
    <div style={{ background: 'rgb(var(--paper))', color: 'rgb(var(--ink))', minHeight: '100vh', padding: 24, fontFamily: 'Archivo Variable, Archivo, Arial, sans-serif' }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 24 }}>
        {(['glyphs', 'charts', 'assembly'] as Tab[]).map((t) => (
          <button key={t} style={btn(tab === t)} onClick={() => setTab(t)}>{t}</button>
        ))}
        <span style={{ width: 24 }} />
        <button style={btn(theatre)} onClick={() => setTheatre((x) => !x)}>theatre</button>
        {tab === 'glyphs' && (
          <>
            <button style={btn(false)} onClick={() => setReplay((r) => r + 1)}>replay draw</button>
            {FIELDS.map((f) => (
              <button key={f} style={btn(field === f)} onClick={() => setField(f)}>{f.replace('field-', '')}</button>
            ))}
          </>
        )}
      </div>

      {tab === 'glyphs' && (
        <>
          <section style={{ display: 'flex', gap: 32, alignItems: 'flex-start', flexWrap: 'wrap', marginBottom: 32 }}>
            <div
              style={{
                background: field === 'paper' ? 'transparent' : `rgb(var(--${field}))`,
                outline: field === 'paper' ? 'none' : '2px solid rgb(var(--ink))',
                color: field === 'llm' ? 'rgb(var(--white))' : field === 'paper' ? 'rgb(var(--ink))' : 'rgb(var(--navy))',
                padding: 16,
              }}
            >
              <Pictogram name={big} size={280} key={big + replay} draw={replay > 0 ? true : undefined} />
            </div>
            <div style={{ flex: 1, minWidth: 320 }}>
              <div style={{ font: '600 14px system-ui', textTransform: 'uppercase', letterSpacing: '.04em', marginBottom: 8 }}>
                family strip at 24 px (click to enlarge)
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
                {all.map((n) => (
                  <button key={n} onClick={() => setBig(n)} aria-label={n} style={{ background: 'none', border: 0, padding: 0, color: 'inherit', cursor: 'pointer' }}>
                    <Pictogram name={n} size={24} decorative />
                  </button>
                ))}
              </div>
              <div style={{ font: '600 14px system-ui', textTransform: 'uppercase', letterSpacing: '.04em', marginBottom: 8 }}>
                family strip at 48 px
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>
                {all.map((n) => (
                  <button key={n} onClick={() => setBig(n)} aria-label={n} style={{ background: 'none', border: 0, padding: 0, color: 'inherit', cursor: 'pointer' }}>
                    <Pictogram name={n} size={48} decorative />
                  </button>
                ))}
              </div>
            </div>
          </section>
          {(Object.keys(GLYPH_GROUPS) as Array<keyof typeof GLYPH_GROUPS>).map((grp) => (
            <section key={grp} style={{ marginBottom: 32 }}>
              <h2 style={{ font: '600 28px/1.1 Archivo Variable, Arial', letterSpacing: '-.01em', margin: '0 0 12px' }}>{grp}</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 20 }}>
                {GLYPH_GROUPS[grp].map((g) => (
                  <Cell key={g.name} name={g.name} field={field} replay={replay} />
                ))}
              </div>
            </section>
          ))}
        </>
      )}
      <Suspense fallback={<div>loading</div>}>
        {tab === 'charts' && <ChartsGallery />}
        {tab === 'assembly' && <AssemblyGallery />}
      </Suspense>
    </div>
  );
}
