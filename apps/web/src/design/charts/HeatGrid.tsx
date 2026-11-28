import { useMemo, type KeyboardEvent } from 'react';
import { LABEL_STYLE, SR_ONLY, useWidth } from './scales';
import { rampColor, rampOnColor } from './ramp';

export interface HeatGridProps {
  /** rows x cols. `null` = no data: drawn as an empty dashed module. */
  values: Array<Array<number | null>>;
  rowLabels?: string[];
  colLabels?: string[];
  /** value range mapped onto the ramp; default [0, the largest value] */
  domain?: [number, number];
  /** max cell size in px (default 56). Cells shrink to fit the container, never below 16. */
  maxCell?: number;
  showValues?: boolean;
  format?: (v: number) => string;
  selected?: { r: number; c: number } | null;
  onSelect?: (sel: { r: number; c: number }) => void;
  summary: string;
}

const LEFT_PAD = 8;

/** n x m cells on the one navy ramp, with a crosshair (row and column bands) on the selection. */
export function HeatGrid({ values, rowLabels, colLabels, domain: domainProp, maxCell = 56, showValues, format, selected, onSelect, summary }: HeatGridProps) {
  const [ref, W] = useWidth<HTMLDivElement>(640);
  const rows = values.length;
  const flat = values.flat().filter((v): v is number => v != null);
  const domain: [number, number] = domainProp ?? [0, Math.max(1e-9, ...flat)];
  const cols = Math.max(0, ...values.map((v) => v.length));
  const labelPx = 14;
  const rowLabW = rowLabels ? Math.min(180, Math.max(...rowLabels.map((s) => s.length)) * labelPx * 0.62 + 16) : 0;
  const colLabH = colLabels ? Math.min(120, Math.max(...colLabels.map((s) => s.length)) * labelPx * 0.45 + 24) : 0;
  const cell = Math.max(16, Math.min(maxCell, Math.floor((W - rowLabW - LEFT_PAD) / Math.max(1, cols))));
  const gw = cols * cell;
  const gh = rows * cell;
  const H = gh + colLabH + 8;
  const fmt = format ?? ((v: number) => String(Math.round(v * 100) / 100));
  const norm = (v: number) => (domain[1] === domain[0] ? 0 : (v - domain[0]) / (domain[1] - domain[0]));
  const show = (showValues ?? cell >= 36) && cell >= 28;

  const onKey = (e: KeyboardEvent) => {
    if (!onSelect) return;
    const cur = selected ?? { r: 0, c: 0 };
    let { r, c } = cur;
    if (e.key === 'ArrowRight') c = Math.min(cols - 1, c + 1);
    else if (e.key === 'ArrowLeft') c = Math.max(0, c - 1);
    else if (e.key === 'ArrowDown') r = Math.min(rows - 1, r + 1);
    else if (e.key === 'ArrowUp') r = Math.max(0, r - 1);
    else return;
    e.preventDefault();
    onSelect({ r, c });
  };

  const ox = rowLabW + LEFT_PAD;
  const oy = colLabH;
  const title = useMemo(() => {
    if (!selected) return summary;
    const v = values[selected.r]?.[selected.c];
    return `${summary} Selected: ${rowLabels?.[selected.r] ?? `row ${selected.r + 1}`}, ${colLabels?.[selected.c] ?? `column ${selected.c + 1}`}, ${v == null ? 'no data' : fmt(v)}.`;
  }, [selected, summary, values, rowLabels, colLabels]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <svg
        role="img"
        aria-label={title}
        width="100%"
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        tabIndex={onSelect ? 0 : undefined}
        onKeyDown={onKey}
        style={{ display: 'block', overflow: 'visible', outlineOffset: 3 }}
      >
        {colLabels?.map((lab, c) => (
          <text
            key={c}
            transform={`translate(${ox + c * cell + cell / 2 + 4},${oy - 8}) rotate(-45)`}
            fill={selected?.c === c ? 'rgb(var(--ink))' : 'rgb(var(--ink-muted))'}
            style={{ ...LABEL_STYLE, textTransform: 'none', letterSpacing: 0, fontVariationSettings: '"wdth" 100', fontWeight: selected?.c === c ? 700 : 500 }}
          >
            {lab}
          </text>
        ))}
        {rowLabels?.map((lab, r) => (
          <text
            key={r}
            x={rowLabW}
            y={oy + r * cell + cell / 2}
            dy="0.35em"
            textAnchor="end"
            fill={selected?.r === r ? 'rgb(var(--ink))' : 'rgb(var(--ink-muted))'}
            style={{ ...LABEL_STYLE, textTransform: 'none', letterSpacing: 0, fontVariationSettings: '"wdth" 100', fontWeight: selected?.r === r ? 700 : 500 }}
          >
            {lab}
          </text>
        ))}
        {values.map((row, r) =>
          Array.from({ length: cols }, (_, c) => {
            const v = row[c];
            const x = ox + c * cell;
            const y = oy + r * cell;
            if (v == null) {
              return <rect key={`${r}-${c}`} x={x + 2} y={y + 2} width={cell - 4} height={cell - 4} fill="none" stroke="rgb(var(--ink-muted))" strokeWidth={2} strokeDasharray="5 4" />;
            }
            const t = norm(v);
            return (
              <g key={`${r}-${c}`} onClick={onSelect ? () => onSelect({ r, c }) : undefined} style={{ cursor: onSelect ? 'pointer' : undefined }}>
                <rect x={x} y={y} width={cell} height={cell} fill={rampColor(t)} stroke="rgb(var(--paper))" strokeWidth={1} />
                {show && (
                  <text x={x + cell / 2} y={y + cell / 2} dy="0.35em" textAnchor="middle" fill={rampOnColor(t)} style={{ ...LABEL_STYLE, fontSize: 12, textTransform: 'none', letterSpacing: 0 }}>
                    {fmt(v)}
                  </text>
                )}
              </g>
            );
          }),
        )}
        {selected && (
          <g pointerEvents="none">
            <rect x={ox} y={oy + selected.r * cell} width={gw} height={cell} fill="none" stroke="rgb(var(--ink))" strokeWidth={2} />
            <rect x={ox + selected.c * cell} y={oy} width={cell} height={gh} fill="none" stroke="rgb(var(--ink))" strokeWidth={2} />
            <rect x={ox + selected.c * cell} y={oy + selected.r * cell} width={cell} height={cell} fill="none" stroke="rgb(var(--ink))" strokeWidth={4} />
          </g>
        )}
      </svg>
      <table style={SR_ONLY}>
        <caption>{summary}</caption>
        {colLabels && (
          <thead>
            <tr>
              <td />
              {colLabels.map((c, i) => <th key={i} scope="col">{c}</th>)}
            </tr>
          </thead>
        )}
        <tbody>
          {values.map((row, r) => (
            <tr key={r}>
              <th scope="row">{rowLabels?.[r] ?? `row ${r + 1}`}</th>
              {Array.from({ length: cols }, (_, c) => <td key={c}>{row[c] == null ? 'no data' : fmt(row[c] as number)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
