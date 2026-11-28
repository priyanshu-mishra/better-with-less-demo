import type { ReactNode } from 'react';
import rawNotebook from '@/data/notebook.generated.json';
import { EmptyModule, Glyph, ProvenanceTag, SceneFrame } from '@/design';
import type { SceneProps } from '@/types';

interface NotebookCell {
  index: number;
  kind: 'md' | 'code';
  title: string;
  firstLines: string[];
  gated?: string;
  offByDefault?: boolean;
}

const CELLS = rawNotebook as NotebookCell[];
const CODE_CELLS = CELLS.filter((c) => c.kind === 'code');

/** the programme sets titles with a middle dot, never an em dash */
const plain = (t: string) => t.replace(/ — /g, ' · ');

function colabUrlFromRepo(repoUrl: string): string | undefined {
  const clean = repoUrl.replace(/\/+$/, '').replace(/\.git$/, '');
  const m = clean.match(/^https?:\/\/github\.com\/([^/]+\/[^/]+)$/i);
  if (!m) return undefined;
  return `https://colab.research.google.com/github/${m[1]}/blob/main/notebooks/colab_train_and_eval.ipynb`;
}

function CellRow({ cell, maxLines = 4 }: { cell: NotebookCell; maxLines?: number }) {
  const optional = !!cell.offByDefault;
  const num = String(cell.index + 1).padStart(2, '0');
  const lines = cell.firstLines.slice(0, maxLines);

  return (
    <article
      className={`flex min-w-0 flex-col gap-m1 border-2 p-m2 ${
        optional ? 'border-dashed border-muted' : 'border-ink'
      }`}
    >
      <header className="flex flex-wrap items-center gap-x-m2 gap-y-m1">
        <span className="flex items-center gap-[6px] label tabular-nums text-muted">
          <Glyph name="notebook" size={24} />
          cell {num}
        </span>
        <h3 className="text-body font-semibold leading-tight text-ink">{plain(cell.title)}</h3>
        {optional && (
          <span className="ml-auto flex items-center gap-m1">
            {cell.gated && (
              <span className="font-mono text-[16px] text-muted present:text-[18px]">{cell.gated}</span>
            )}
            <span className="label border-2 border-dashed border-muted px-m1 py-[2px] text-muted">
              off by default
            </span>
          </span>
        )}
        {!optional && cell.gated && (
          <span className="ml-auto font-mono text-[16px] text-muted present:text-[18px]">
            {cell.gated}
          </span>
        )}
      </header>
      {lines.length > 0 && (
        <pre className="overflow-x-auto whitespace-pre-wrap break-words border-t-2 border-ink/20 pt-m1 font-mono text-[15px] leading-snug text-ink-muted present:text-[18px]">
          {lines.join('\n')}
        </pre>
      )}
    </article>
  );
}

function SetupStep() {
  const intro = CELLS[0];
  const setupCells = CODE_CELLS.filter((c) => c.index <= 4);
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-m2">
      {intro && (
        <div className="flex flex-wrap items-center justify-between gap-m2 border-2 border-ink px-m3 py-m2">
          <div className="flex items-center gap-m2">
            <Glyph name="notebook" size={32} />
            <div>
              <p className="text-body font-semibold text-ink">{plain(intro.title)}</p>
              <p className="label text-muted">
                {CELLS.length} cells total · {CODE_CELLS.length} code cells · notebooks/colab_train_and_eval.ipynb
              </p>
            </div>
          </div>
          <ProvenanceTag prov="live" />
        </div>
      )}
      <div className="grid grid-cols-1 gap-m2 @q-l/scene:grid-cols-2">
        {setupCells.map((c) => (
          <CellRow key={c.index} cell={c} maxLines={6} />
        ))}
      </div>
    </div>
  );
}

function TrainStep() {
  const trainCells = CODE_CELLS.filter((c) => c.index === 6 || c.index === 10 || c.index === 12);
  return (
    <div className="grid min-h-0 flex-1 grid-cols-1 gap-m2 @q-l/scene:grid-cols-3">
      {trainCells.map((c) => (
        <CellRow key={c.index} cell={c} maxLines={7} />
      ))}
    </div>
  );
}

function EvalStep() {
  const evalCells = CODE_CELLS.filter((c) => c.index === 8 || c.index === 14 || c.index === 16 || c.index === 18 || c.index === 20);
  const core = evalCells.filter((c) => !c.offByDefault);
  const gated = evalCells.filter((c) => c.offByDefault);
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-m2">
      <div className="grid grid-cols-1 gap-m2 @q-l/scene:grid-cols-3">
        {core.map((c) => (
          <CellRow key={c.index} cell={c} maxLines={3} />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-m2 @q-l/scene:grid-cols-2">
        {gated.map((c) => (
          <CellRow key={c.index} cell={c} maxLines={0} />
        ))}
      </div>
    </div>
  );
}

function RunStep() {
  const repoUrl = (import.meta.env.VITE_REPO_URL as string | undefined)?.trim();
  const colabUrl = repoUrl ? colabUrlFromRepo(repoUrl) : undefined;

  return (
    <div className="grid min-h-0 flex-1 grid-cols-1 items-start gap-m2 @q-l/scene:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <section className="flex flex-col gap-m2 border-2 border-ink p-m2">
        <div className="flex items-center justify-between gap-m2">
          <h3 className="label text-ink">open and run</h3>
          <Glyph name="gpu" size={24} />
        </div>
        <div className="flex flex-wrap items-center gap-m2">
          <a
            href="./colab_train_and_eval.ipynb"
            download="colab_train_and_eval.ipynb"
            className="label inline-flex h-touch items-center gap-m1 border-2 border-ink bg-ink px-m3 text-paper no-underline transition-colors duration-d1 hover:border-writer-ink hover:bg-writer-ink"
          >
            <Glyph name="notebook" size={24} />
            download .ipynb notebook
          </a>
          {colabUrl && (
            <a
              href={colabUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="label inline-flex h-touch items-center gap-m1 border-2 border-ink bg-paper px-m3 text-ink no-underline transition-colors duration-d1 hover:bg-sage hover:text-navy"
            >
              <Glyph name="gpu" size={24} />
              open in colab
            </a>
          )}
          {repoUrl && (
            <a
              href={repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="label inline-flex h-touch items-center gap-m1 border-2 border-ink bg-paper px-m3 text-ink no-underline transition-colors duration-d1 hover:bg-sage hover:text-navy"
            >
              <Glyph name="arrow" size={24} />
              view repository
            </a>
          )}
        </div>
        {!repoUrl && <EmptyModule label="repo link pending" reason="the Colab and GitHub links appear on the published site" className="!min-h-0" />}
      </section>

      <section className="flex flex-col gap-m2 border-2 border-ink p-m2">
        <div className="flex items-center justify-between gap-m2">
          <h3 className="label text-ink">fast mode (lecture) vs full mode</h3>
          <ProvenanceTag prov="synthetic" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b-2 border-ink">
                <th className="label py-[6px] pr-m2 text-muted">mode</th>
                <th className="label py-[6px] pr-m2 text-muted">merchants</th>
                <th className="label py-[6px] pr-m2 text-muted">zips</th>
                <th className="label py-[6px] pr-m2 text-muted">epochs</th>
                <th className="label py-[6px] text-muted">colab runtime</th>
              </tr>
            </thead>
            <tbody className="divide-y-2 divide-ink/20 tabular-nums">
              <tr>
                <td className="py-m1 pr-m2 font-mono text-[18px] font-semibold text-ink">lecture</td>
                <td className="py-m1 pr-m2 text-[19px]">5,000</td>
                <td className="py-m1 pr-m2 text-[19px]">1,200</td>
                <td className="py-m1 pr-m2 text-[19px]">12</td>
                <td className="py-m1 text-[19px]">≈1–2 min on T4</td>
              </tr>
              <tr>
                <td className="py-m1 pr-m2 font-mono text-[18px] font-semibold text-ink">full</td>
                <td className="py-m1 pr-m2 text-[19px]">100,000</td>
                <td className="py-m1 pr-m2 text-[19px]">10,000</td>
                <td className="py-m1 pr-m2 text-[19px]">20</td>
                <td className="py-m1 text-[19px]">≈15–25 min on L4 / A100</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="text-[19px] leading-snug text-ink-muted">
          The notebook ships with no saved outputs; running it top-to-bottom regenerates every checkpoint, metric table, diagnostic plot, and static trace bundle.
        </p>
        <div className="flex flex-col gap-[6px] border-t-2 border-ink pt-m2">
          <p className="label text-muted">local commands (apple silicon / cuda / cpu)</p>
          <ul className="flex flex-col gap-[6px]">
            {[
              { cmd: 'make train-lecture', desc: 'builds synthetic data, tokenizers, and all models' },
              { cmd: 'make eval-llm', desc: 'runs the Qwen2.5-0.5B zero-shot, few-shot and LoRA baseline' },
              { cmd: 'make export-traces', desc: 'writes shared/precomputed_traces.json (schema v3)' },
              { cmd: 'make serve-api', desc: 'starts FastAPI on :8000 for live typed-in receipts' },
            ].map((item) => (
              <li key={item.cmd} className="flex flex-wrap items-baseline gap-x-m2 gap-y-0">
                <code className="font-mono whitespace-nowrap text-[18px] leading-snug text-ink">{item.cmd}</code>
                <span className="text-[19px] leading-snug text-ink-muted">{item.desc}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}

function NotebookPhd() {
  const qlora = CELLS.find((c) => c.gated === 'RUN_LLAMA3_QLORA');
  const tunnel = CELLS.find((c) => c.gated === 'LAUNCH_TUNNEL');
  return (
    <div className="grid grid-cols-1 gap-m3 @q-l/scene:grid-cols-2">
      <div className="flex flex-col gap-m1 border-2 border-dashed border-muted p-m2">
        <p className="label text-ink">optional cell · llama-3 8b 4-bit qlora (off by default)</p>
        <p className="text-body text-ink-muted">
          Gated by <code className="font-mono text-mono text-ink">RUN_LLAMA3_QLORA = False</code>. Loads{' '}
          <code className="font-mono text-mono text-ink">meta-llama/Meta-Llama-3-8B-Instruct</code> in 4-bit NF4 with double quantisation and{' '}
          <code className="font-mono text-mono text-ink">bf16</code> compute; LoRA <code className="font-mono text-mono text-ink">r=16</code>,{' '}
          <code className="font-mono text-mono text-ink">alpha=32</code>, <code className="font-mono text-mono text-ink">dropout=0.05</code> on{' '}
          <code className="font-mono text-mono text-ink">q_proj</code> / <code className="font-mono text-mono text-ink">v_proj</code>. Runs the Section 3.2.1 prompt on{' '}
          <code className="font-mono text-mono text-ink">SWA * EARLYBRD XQQJWQ9V4F4</code>.
        </p>
        {qlora && (
          <pre className="overflow-x-auto whitespace-pre-wrap break-words border-t-2 border-ink/20 pt-m1 font-mono text-[15px] leading-snug text-ink present:text-[18px]">
            {qlora.firstLines.slice(0, 6).join('\n')}
          </pre>
        )}
      </div>
      <div className="flex flex-col gap-m1 border-2 border-dashed border-muted p-m2">
        <p className="label text-ink">optional cell · cloudflare quick tunnel (off by default)</p>
        <p className="text-body text-ink-muted">
          Gated by <code className="font-mono text-mono text-ink">LAUNCH_TUNNEL = False</code>. Downloads{' '}
          <code className="font-mono text-mono text-ink">cloudflared</code>, starts{' '}
          <code className="font-mono text-mono text-ink">uvicorn services.inference.main:app --port 8000</code>, opens a{' '}
          <code className="font-mono text-mono text-ink">trycloudflare.com</code> URL, and prints <code className="font-mono text-mono text-ink">/api/health</code> for the Live Panel (press L).
        </p>
        {tunnel && (
          <pre className="overflow-x-auto whitespace-pre-wrap break-words border-t-2 border-ink/20 pt-m1 font-mono text-[15px] leading-snug text-ink present:text-[18px]">
            {tunnel.firstLines.slice(0, 6).join('\n')}
          </pre>
        )}
      </div>
    </div>
  );
}

export default function Notebook({ step }: SceneProps) {
  const leads: ReactNode[] = [
    'GPU check, dependencies, and fast (lecture) vs full mode configuration.',
    'One pipeline trains the three specialists, cross-encoder, Qwen baseline, and exports the JSON traces.',
    'Metrics table, three diagnostic plots, portable archive, and two gated optional cells.',
    'Download the standalone notebook directly, run on a free Colab T4, or reproduce locally with the make commands.',
  ];

  let figure: ReactNode;
  switch (step) {
    case 0:
      figure = <SetupStep />;
      break;
    case 1:
      figure = <TrainStep />;
      break;
    case 2:
      figure = <EvalStep />;
      break;
    default:
      figure = <RunStep />;
  }

  return (
    <SceneFrame lead={leads[Math.min(step, leads.length - 1)]} phd={<NotebookPhd />}>
      {figure}
    </SceneFrame>
  );
}
