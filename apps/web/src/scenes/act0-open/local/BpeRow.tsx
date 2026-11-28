/** The Writer's own tokenization of the receipt (BPE, vocab 500). `Ġ` marks a space before the piece. */
export function BpeRow({ tokens }: { tokens?: string[] }) {
  if (!tokens || tokens.length === 0) {
    return <p className="label text-muted">no tokenization recorded for this receipt</p>;
  }
  return (
    <ol className="flex flex-wrap gap-[2px]" aria-label="bpe-500 tokens">
      {tokens.map((t, i) => (
        <li key={i} className="border-2 border-ink bg-paper px-m1 py-[4px] font-mono text-mono leading-none">
          {t.replace(/^Ġ/, '␣') || '␣'}
        </li>
      ))}
    </ol>
  );
}
