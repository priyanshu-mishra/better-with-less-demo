import type { CSSProperties } from 'react';
import { COLOR_CLASSES, modelInfo } from '@/data/models';
import { getEval, paperRows } from '@/data/selectors';
import { params } from '@/data/format';
import { Glyph } from './Glyph';

/** Glyph colour inside a model's field: navy on the light fields, white on electric blue. */
const ON_FIELD: Record<string, string> = {
  writer: 'text-navy',
  translator: 'text-navy',
  matcher: 'text-navy',
  extension: 'text-navy',
  baseline: 'text-navy',
  llm: 'text-white',
};

/** A field module in the model's colour holding its pictogram, then role, family and parameter count (from data).
 *  Active = filled field. Idle = outlined. Qwen variants differ by pattern: zero-shot outline, few-shot hatch, LoRA solid. */
export function ModelMark({
  modelId,
  active = true,
  size = 'md',
  showParams = true,
  showFamily = true,
  paramsM,
  className = '',
}: {
  modelId: string;
  active?: boolean;
  size?: 'sm' | 'md' | 'lg';
  showParams?: boolean;
  showFamily?: boolean;
  /** override: parameter count in millions, when the row is not in eval_metrics */
  paramsM?: number;
  className?: string;
}) {
  const info = modelInfo(modelId);
  const cls = COLOR_CLASSES[info.color];
  const px = size === 'sm' ? 32 : size === 'lg' ? 64 : 48;
  const glyph = size === 'sm' ? 24 : size === 'lg' ? 48 : 32;
  const pm = paramsM ?? getEval(modelId)?.params_m ?? paperRows()?.find((r) => r.id === modelId)?.params_m;

  const filled = active && info.pattern !== 'outline';
  const hatched = active && info.pattern === 'hatch';

  let moduleCls = 'border-2 border-ink ';
  let style: CSSProperties | undefined;
  if (hatched) {
    moduleCls += 'bg-paper';
    style = { backgroundImage: `repeating-linear-gradient(45deg, rgb(var(--${cls.var})) 0 3px, transparent 3px 8px)` };
  } else if (filled) {
    moduleCls += `${cls.field} ${ON_FIELD[info.color]}`;
  } else {
    moduleCls += `bg-paper ${cls.ink}`;
  }

  return (
    <span className={`inline-flex min-w-0 items-center gap-m2 ${className}`}>
      <span style={{ width: px, height: px, ...style }} className={`inline-grid shrink-0 place-items-center ${moduleCls}`} aria-hidden>
        {hatched ? (
          <span className="inline-grid place-items-center bg-paper text-ink" style={{ width: glyph + 8, height: glyph + 8 }}>
            <Glyph name={info.pictogram} size={glyph} />
          </span>
        ) : (
          <Glyph name={info.pictogram} size={glyph} />
        )}
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="text-body font-semibold leading-tight">{info.short}</span>
        {(showFamily || showParams) && (
          <span className="text-label wdth-75 font-semibold text-muted">
            {showFamily && info.family}
            {showFamily && showParams && pm != null && ' · '}
            {showParams && pm != null && (pm === 0 ? 'no learned weights' : params(pm))}
          </span>
        )}
      </span>
    </span>
  );
}
