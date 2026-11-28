import { useId } from 'react';

/** Big range control: 8 px ink track, 32 px square ink thumb. Native input, so keys and assistive tech just work. */
export function Slider({
  value,
  onChange,
  min = 0,
  max = 1,
  step = 1,
  label,
  format,
  disabled,
  className = '',
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  label: string;
  format?: (v: number) => string;
  disabled?: boolean;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={`flex flex-col gap-m1 ${className}`}>
      <div className="flex items-baseline justify-between gap-m2">
        <label htmlFor={id} className="label">
          {label}
        </label>
        <output htmlFor={id} className="label tabular-nums">
          {format ? format(value) : value}
        </output>
      </div>
      <input
        id={id}
        type="range"
        className="slider"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}
