import { Glyph } from './Glyph';

/** Pass is an ink-filled module with a check; fail is a fail field with a cross. They differ in shape and colour. */
export function Mark({ ok, size = 48, label }: { ok: boolean; size?: 24 | 32 | 48 | 96; label?: string }) {
  const box = size + 16;
  return (
    <span
      role="img"
      aria-label={label ?? (ok ? 'correct' : 'wrong')}
      style={{ width: box, height: box }}
      className={`inline-grid shrink-0 place-items-center border-2 border-ink ${ok ? 'bg-ink text-paper' : 'bg-fail text-navy'}`}
    >
      <Glyph name={ok ? 'check' : 'cross'} size={size} />
    </span>
  );
}
