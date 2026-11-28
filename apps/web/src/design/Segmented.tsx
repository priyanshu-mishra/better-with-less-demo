import { useRef, type KeyboardEvent, type ReactNode } from 'react';

export interface SegmentedOption<T extends string> {
  value: T;
  label: ReactNode;
  disabled?: boolean;
}

/** Square modules sharing their edges. Active is ink-filled, idle is paper. A real radio group (roving tabindex). */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  className = '',
}: {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (v: T) => void;
  /** accessible name of the group */
  label: string;
  className?: string;
}) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  /* roving tabindex: with no active option (e.g. a select elsewhere holds the value) the first enabled one stays reachable */
  const hasActive = options.some((o) => o.value === value && !o.disabled);
  const firstEnabled = options.findIndex((o) => !o.disabled);

  const move = (from: number, dir: 1 | -1) => {
    for (let step = 1; step <= options.length; step++) {
      const i = (from + dir * step + options.length * 2) % options.length;
      if (!options[i].disabled) {
        onChange(options[i].value);
        refs.current[i]?.focus();
        return;
      }
    }
  };

  const onKey = (e: KeyboardEvent, i: number) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      move(i, 1);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      move(i, -1);
    }
  };

  return (
    <div role="radiogroup" aria-label={label} className={`inline-flex ${className}`}>
      {options.map((o, i) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={o.disabled}
            tabIndex={on || (!hasActive && i === firstEnabled) ? 0 : -1}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => onKey(e, i)}
            className={`label min-h-[48px] border-2 border-ink px-[20px] py-[12px] transition-colors duration-d1 ease-programme ${
              i > 0 ? '-ml-[2px]' : ''
            } ${
              o.disabled
                ? 'cursor-not-allowed border-dashed border-muted bg-paper text-muted'
                : on
                  ? 'relative z-10 bg-ink text-paper'
                  : 'bg-paper text-ink hover:bg-sage hover:text-navy'
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
