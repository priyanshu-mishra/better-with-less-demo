import { useRef, type KeyboardEvent } from 'react';
import { Glyph } from '@/design';

export interface PickerItem {
  id: string;
  /** short visible label */
  label: string;
  /** pictogram name */
  glyph: string;
  /** full text for assistive tech */
  title: string;
  /** keyboard digit shown on the module, when one is bound */
  key?: string;
}

/** A radio group of receipts: quiz presets first, then the paper's examples, divided by a heavier rule.
 *  Squares sharing their edges, like Segmented, with the merchant pictogram on each. */
export function ReceiptPicker({
  quiz,
  paper,
  value,
  onChange,
}: {
  quiz: PickerItem[];
  paper: PickerItem[];
  value: string;
  onChange: (id: string) => void;
}) {
  const all = [...quiz, ...paper];
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const tabIndexOf = all.some((p) => p.id === value) ? value : all[0]?.id;

  const move = (from: number, dir: 1 | -1) => {
    const i = (from + dir + all.length) % all.length;
    onChange(all[i].id);
    refs.current[i]?.focus();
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

  const btn = (p: PickerItem, i: number, first: boolean) => {
    const on = p.id === value;
    return (
      <button
        key={p.id}
        ref={(el) => {
          refs.current[i] = el;
        }}
        type="button"
        role="radio"
        aria-checked={on}
        aria-label={p.title}
        tabIndex={p.id === tabIndexOf ? 0 : -1}
        onClick={() => onChange(p.id)}
        onKeyDown={(e) => onKey(e, i)}
        className={`label relative flex min-h-[48px] min-w-0 flex-1 items-center justify-center gap-[8px] border-2 border-ink px-[8px] py-[8px] transition-colors duration-d1 ease-programme ${
          first ? '' : '@q-xl/scene:-ml-[2px]'
        } ${on ? 'z-10 bg-ink text-paper' : 'bg-paper text-ink hover:bg-sage hover:text-navy'}`}
      >
        <Glyph name={p.glyph} size={24} />
        <span className="truncate">{p.label}</span>
      </button>
    );
  };

  return (
    <div role="radiogroup" aria-label="receipt" className="flex w-full flex-col gap-m1 @q-xl/scene:flex-row @q-xl/scene:gap-m2">
      <div className="grid min-w-0 grid-cols-2 gap-[2px] @q-s/scene:grid-cols-4 @q-xl/scene:flex @q-xl/scene:flex-none @q-xl/scene:gap-0">
        {quiz.map((p, i) => btn(p, i, i === 0))}
      </div>
      <div className="grid min-w-0 grid-cols-2 gap-[2px] @q-s/scene:grid-cols-4 @q-xl/scene:flex @q-xl/scene:flex-1 @q-xl/scene:gap-0">
        {paper.map((p, i) => btn(p, quiz.length + i, i === 0))}
      </div>
    </div>
  );
}
