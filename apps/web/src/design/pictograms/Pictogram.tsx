import { memo, type CSSProperties } from 'react';
import { GLYPHS, type PictogramName } from './glyphs';
import { VIEWBOX } from './grid';
import { useReducedMotion } from './motion';
import './pictogram.css';

export type PictogramSize = 24 | 32 | 48 | 96 | 280;

export interface PictogramProps {
  name: PictogramName | (string & {});
  /** px. 24 is the floor. */
  size?: PictogramSize | number;
  /** accessible name; defaults to the glyph's intent */
  title?: string;
  /** decorative next to a text label: hidden from assistive tech */
  decorative?: boolean;
  /** `true`: play the draw-on once on mount. 0..1: scrub (each path 120 ms, 40 ms stagger across the unit interval). */
  draw?: boolean | number;
  className?: string;
  style?: CSSProperties;
}

const PATH_MS = 120;
const STAGGER_MS = 40;

/** Draws one glyph in `currentColor`. */
export const Pictogram = memo(function Pictogram({
  name,
  size = 48,
  title,
  decorative,
  draw,
  className,
  style,
}: PictogramProps) {
  const reduced = useReducedMotion();
  const g = GLYPHS[name] ?? GLYPHS.storefront;
  const n = g.paths.length;
  const animate = draw === true && !reduced;
  const scrub = typeof draw === 'number' && !reduced;
  const totalMs = n * PATH_MS + (n - 1) * STAGGER_MS;
  const a11y = decorative
    ? ({ 'aria-hidden': true } as const)
    : ({ role: 'img', 'aria-label': title ?? g.intent } as const);

  return (
    <svg
      viewBox={`0 0 ${VIEWBOX} ${VIEWBOX}`}
      width={size}
      height={size}
      className={`pg ${animate ? 'pg-anim pg-go' : ''} ${className ?? ''}`}
      style={{ color: 'inherit', flex: 'none', display: 'block', ...style }}
      focusable="false"
      {...a11y}
    >
      {title && !decorative ? <title>{title}</title> : null}
      {g.paths.map((pt) => {
        const base = {
          d: pt.d,
          className: 'pg-path',
          pathLength: 1,
          'data-order': pt.order,
          'data-fill': pt.fill ? 1 : undefined,
          'data-dot': pt.dot ? 1 : undefined,
        };
        if (scrub) {
          const t0 = pt.order * (PATH_MS + STAGGER_MS);
          const local = Math.min(1, Math.max(0, ((draw as number) * totalMs - t0) / PATH_MS));
          const style: CSSProperties = pt.dot
            ? { opacity: local > 0 ? 1 : 0, transformBox: 'fill-box', transformOrigin: 'center', transform: `scale(${0.2 + 0.8 * local})` }
            : { strokeDasharray: 1, strokeDashoffset: 1 - local, fillOpacity: pt.fill ? (local >= 1 ? 1 : 0) : undefined };
          return <path key={pt.order} {...base} style={style} />;
        }
        return (
          <path
            key={pt.order}
            {...base}
            style={animate ? ({ '--o': pt.order } as CSSProperties) : undefined}
          />
        );
      })}
    </svg>
  );
});
