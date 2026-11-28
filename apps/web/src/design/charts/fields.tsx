import { useId } from 'react';
import { modelInfo, type ModelPattern } from '@/data/models';

/** Paint for one model in an SVG chart: field colour, pattern, edge. Always paired with a written label by the caller. */
export interface FieldPaint {
  fill: string;
  stroke: string;
  strokeWidth: number;
  pattern: ModelPattern;
  /** colour var name, e.g. "writer" */
  color: string;
}

export function fieldVar(color: string): string {
  // electric blue is the blue act's own ground: there the LLM field turns white (--llm-fill) so its bars never vanish
  return color === 'llm' ? 'rgb(var(--llm-fill, var(--llm)))' : `rgb(var(--${color}))`;
}

/** SVG <defs> for the hatch pattern (45 degrees, one pattern per `id`). */
export function HatchDef({ id, color }: { id: string; color: string }) {
  return (
    <pattern id={id} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="8" height="8" fill="rgb(var(--paper))" />
      <rect width="3.5" height="8" fill={fieldVar(color)} />
    </pattern>
  );
}

/**
 * Resolve how a model is painted.
 * solid = field + 2 px ink edge. outline = paper + 2 px ink edge. hatch = 45 degree stripes of the field + 2 px ink edge.
 */
export function usePaint(modelId: string | undefined, over?: { color?: string; pattern?: ModelPattern }) {
  const uid = useId().replace(/[:]/g, '');
  const info = modelId ? modelInfo(modelId) : undefined;
  const color = over?.color ?? info?.color ?? 'baseline';
  const pattern = over?.pattern ?? info?.pattern ?? 'solid';
  const patId = `hatch-${uid}-${color}`;
  const fill = pattern === 'solid' ? fieldVar(color) : pattern === 'hatch' ? `url(#${patId})` : 'rgb(var(--paper))';
  const paint: FieldPaint = { fill, stroke: 'rgb(var(--ink))', strokeWidth: 2, pattern, color };
  const defs = pattern === 'hatch' ? <HatchDef id={patId} color={color} /> : null;
  return { paint, defs, patId, info };
}
