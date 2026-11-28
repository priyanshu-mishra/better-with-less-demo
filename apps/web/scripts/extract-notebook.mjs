// Reads notebooks/colab_train_and_eval.ipynb and writes:
//   1. src/data/notebook.generated.json:
//      [{ index, kind: 'md' | 'code', title, firstLines: string[<=8], gated?: string, offByDefault?: boolean }]
//   2. public/colab_train_and_eval.ipynb (direct offline download asset)
// Committed outputs mean the build works without this script. Re-run with `npm run extract-notebook`.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const nbPath = resolve(here, '../../../notebooks/colab_train_and_eval.ipynb');
const outPath = resolve(here, '../src/data/notebook.generated.json');
const publicDir = resolve(here, '../public');
const publicNbPath = resolve(publicDir, 'colab_train_and_eval.ipynb');

const nb = JSON.parse(readFileSync(nbPath, 'utf8'));
const src = (c) => (Array.isArray(c.source) ? c.source.join('') : String(c.source ?? ''));
const clip = (s, n = 96) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const clean = (s) => s.replace(/[*_`]/g, '').replace(/\s+/g, ' ').trim();

const cells = nb.cells;
const flags = {};
for (const c of cells) {
  if (c.cell_type !== 'code') continue;
  for (const m of src(c).matchAll(/^([A-Z][A-Z0-9_]+)\s*=\s*(True|False)\b/gm)) flags[m[1]] = m[2] === 'True';
}

let heading = '';
const out = cells.map((c, index) => {
  const text = src(c);
  const lines = text.split('\n').map((l) => l.replace(/\s+$/, ''));
  if (c.cell_type === 'markdown') {
    const h = lines.find((l) => /^#{1,3}\s/.test(l));
    const title = clean((h ?? lines.find((l) => l.trim()) ?? '').replace(/^#+\s*/, ''));
    if (h && /^##\s/.test(h)) heading = title;
    return { index, kind: 'md', title, firstLines: lines.filter((l) => l.trim()).slice(0, 8).map((l) => clip(l)) };
  }
  const gate = text.match(/^\s*if\s+(RUN_[A-Z0-9_]+|LAUNCH_[A-Z0-9_]+)\s*:/m);
  const rec = {
    index,
    kind: 'code',
    title: heading,
    firstLines: lines.filter((l) => l.trim()).slice(0, 8).map((l) => clip(l)),
  };
  if (gate) {
    rec.gated = gate[1];
    rec.offByDefault = flags[gate[1]] === false;
  }
  return rec;
});

writeFileSync(outPath, `${JSON.stringify(out, null, 2)}\n`);
mkdirSync(publicDir, { recursive: true });
copyFileSync(nbPath, publicNbPath);
console.log(
  `extract-notebook: ${out.length} cells (${out.filter((c) => c.kind === 'code').length} code) -> ${outPath} & ${publicNbPath}`,
);
