import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { Button } from '@/design/Button';
import { KeyHint } from '@/design/KeyHint';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

/** A full-height field sliding in from the right with a 2 px ink edge. Takes focus on open, returns it on close,
 *  closes on Esc (handled globally and here). Not a floating modal: it is a field of the page. */
export function OverlayField({
  label,
  onClose,
  placement,
  wide = false,
  children,
}: {
  label: string;
  onClose: () => void;
  placement: 'stage' | 'viewport';
  wide?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    return () => {
      if (prev && document.contains(prev)) prev.focus();
    };
  }, []);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key !== 'Tab' || !ref.current) return;
    const items = Array.from(ref.current.querySelectorAll<HTMLElement>(FOCUSABLE));
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    const a = document.activeElement;
    if (e.shiftKey && (a === first || a === ref.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && a === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return (
    <div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      data-field="paper"
      className={`slide-in-right ${placement === 'stage' ? 'absolute' : 'fixed'} bottom-0 right-0 top-0 z-40 flex flex-col overflow-y-auto border-l-[3px] border-ink bg-paper text-ink ${
        wide ? (placement === 'stage' ? 'w-[960px]' : 'w-[min(100%,960px)]') : placement === 'stage' ? 'w-[640px]' : 'w-[min(100%,640px)]'
      }`}
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-m2 border-b-2 border-ink bg-paper px-m3 py-m2">
        <h2 className="text-heading lowercase">{label}</h2>
        <Button variant="secondary" onClick={onClose}>
          close <KeyHint k="Esc" />
        </Button>
      </div>
      <div className="flex flex-1 flex-col gap-m3 px-m3 py-m3">{children}</div>
    </div>
  );
}
