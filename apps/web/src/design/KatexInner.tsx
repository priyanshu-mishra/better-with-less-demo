import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

export default function KatexInner({ tex, block }: { tex: string; block: boolean }) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(tex, { displayMode: block, throwOnError: false, strict: false });
    } catch {
      return tex;
    }
  }, [tex, block]);
  const box = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ s: 1, h: 0 });
  /* a formula wider than its panel is scaled down to fit (never below 0.6), so it is never clipped at the edge */
  useLayoutEffect(() => {
    if (!block) return;
    const b = box.current;
    const i = inner.current;
    if (!b || !i) return;
    const measure = () => {
      const w = i.scrollWidth;
      const avail = b.clientWidth;
      const s = w > avail && avail > 0 ? Math.max(0.6, avail / w) : 1;
      setFit((f) => (Math.abs(f.s - s) < 0.005 && f.h === i.offsetHeight ? f : { s, h: i.offsetHeight }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(b);
    document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, [html, block]);
  return block ? (
    <div ref={box} className="overflow-x-auto py-m1" tabIndex={fit.s < 1 ? 0 : undefined} role={fit.s < 1 ? "region" : undefined} aria-label={fit.s < 1 ? "formula, scrolls sideways" : undefined} style={fit.s < 1 ? { height: fit.h * fit.s + 16 } : undefined}>
      <div ref={inner} style={fit.s < 1 ? { width: 'max-content', transform: `scale(${fit.s})`, transformOrigin: 'left top' } : { width: 'max-content', maxWidth: 'none' }} dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  ) : (
    <span dangerouslySetInnerHTML={{ __html: html }} />
  );
}
