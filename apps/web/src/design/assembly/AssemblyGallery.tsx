/** DEV ONLY. The Assembly on the real quiz traces. */
import { useEffect, useState, type CSSProperties } from 'react';
import type { Preset } from '@/types';
import { MODELS } from '@/data/models';
import { Assembly } from './Assembly';

const btn = (on: boolean): CSSProperties => ({
  font: '600 14px/1 system-ui', textTransform: 'uppercase', letterSpacing: '.04em', padding: '10px 14px', border: '2px solid rgb(var(--ink))',
  background: on ? 'rgb(var(--ink))' : 'rgb(var(--paper))', color: on ? 'rgb(var(--paper))' : 'rgb(var(--ink))', cursor: 'pointer', borderRadius: 0,
});

export default function AssemblyGallery() {
  const [presets, setPresets] = useState<Preset[]>([]);
  const [pid, setPid] = useState('quiz_blmgrb');
  const [mid, setMid] = useState('prop_decoder');
  const [variant, setVariant] = useState<'base' | 'trie'>('base');
  const [size, setSize] = useState<'hero' | 'md' | 'sm'>('hero');
  const [play, setPlay] = useState(false);
  const [scrub, setScrub] = useState<number | null>(null);
  const [key, setKey] = useState(0);
  useEffect(() => {
    import('@shared/precomputed_traces.json').then((m) => setPresets((m.default as unknown as { presets: Preset[] }).presets));
  }, []);
  const preset = presets.find((p) => p.id === pid);
  if (!preset) return <div>loading</div>;
  const ids = ['prop_decoder', 'prop_encdec', 'prop_encoder', 'esd', 'rulebased', 'bm25_cross_encoder', 'small_llm_zeroshot', 'small_llm_fewshot', 'small_llm_lora'];
  return (
    <div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
        {presets.map((p) => <button key={p.id} style={btn(pid === p.id)} onClick={() => { setPid(p.id); setKey((k) => k + 1); }}>{p.id.replace('quiz_', 'Q: ').replace('ex_', '')}</button>)}
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
        {ids.map((id) => <button key={id} style={btn(mid === id)} onClick={() => { setMid(id); setKey((k) => k + 1); }}>{MODELS[id].short}</button>)}
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12, alignItems: 'center' }}>
        <button style={btn(variant === 'base')} onClick={() => setVariant('base')}>base</button>
        <button style={btn(variant === 'trie')} onClick={() => setVariant('trie')}>zip-trie</button>
        <span style={{ width: 16 }} />
        {(['hero', 'md', 'sm'] as const).map((s) => <button key={s} style={btn(size === s)} onClick={() => setSize(s)}>{s}</button>)}
        <span style={{ width: 16 }} />
        <button style={btn(false)} onClick={() => { setScrub(null); setPlay(false); requestAnimationFrame(() => { setKey((k) => k + 1); setPlay(true); }); }}>play</button>
        <label style={{ font: '600 14px system-ui', display: 'flex', gap: 8, alignItems: 'center' }}>
          scrub
          <input type="range" min={0} max={1} step={0.005} value={scrub ?? 1} onChange={(e) => setScrub(Number(e.target.value))} />
          <button style={btn(false)} onClick={() => setScrub(null)}>release</button>
        </label>
      </div>
      <div style={{ maxWidth: 1504, border: '2px solid rgb(var(--ink))', padding: 32 }}>
        <Assembly key={key} preset={preset} modelId={mid} variant={variant} play={play} progress={scrub ?? undefined} size={size} onDone={() => setPlay(false)} />
      </div>
    </div>
  );
}
