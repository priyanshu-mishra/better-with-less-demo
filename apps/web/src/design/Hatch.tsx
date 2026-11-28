import type { CSSProperties } from 'react';

/** The only pattern in the programme: a 45 degree ink hatch. Fills its box; decorative. */
export function Hatch({ muted = false, className = '', style }: { muted?: boolean; className?: string; style?: CSSProperties }) {
  return <div aria-hidden className={`${muted ? 'hatch-muted' : 'hatch'} ${className}`} style={style} />;
}
