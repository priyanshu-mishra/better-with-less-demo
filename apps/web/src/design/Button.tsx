import type { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'secondary';

const BASE =
  'label inline-flex h-touch items-center justify-center gap-m1 whitespace-nowrap border-2 transition-colors duration-d1 ease-programme';
const VARIANT: Record<Variant, string> = {
  // on the blue act these flip by themselves: ink is white there, paper is blue
  primary:
    'border-ink bg-ink px-m3 text-paper hover:border-writer-ink hover:bg-writer-ink hover:text-paper theatre:hover:border-writer theatre:hover:bg-writer theatre:hover:text-navy',
  secondary: 'border-ink bg-paper px-[22px] text-ink hover:bg-sage hover:text-navy',
};
const DISABLED = 'cursor-not-allowed border-dashed border-muted bg-paper px-m3 text-muted hover:bg-paper hover:text-muted';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
}

export function Button({ variant = 'primary', className = '', disabled, type = 'button', ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={`${BASE} ${disabled ? DISABLED : VARIANT[variant]} ${className}`}
      {...rest}
    />
  );
}
