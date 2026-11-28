import { EmptyModule, MathBlock, ModelMark, ProvenanceTag, SceneFrame } from '@/design';
import { DescriptorField, cellsFromNoiseTags } from '@/design/assembly';
import { Pictogram, type PictogramName } from '@/design/pictograms';
import { COLOR_CLASSES, getPreset, int, paperMeta, paperProprietary, paperRows, params, times, useBundle } from '@/data';
import type { SceneProps, Table2Model, Table3Model } from '@/types';

interface ArchSpec {
  id: 'prop_encoder' | 'prop_decoder' | 'prop_encdec';
  llmId: 'sbert_ootb' | 'llama3_ft' | 'flan_t5_ft';
  t3Model: Table3Model['model'];
  color: 'matcher' | 'writer' | 'translator';
  stages: Array<{ glyph: PictogramName; title: string; detail: string; mono?: boolean }>;
}

const CONTRASTIVE_TEX = String.raw`L = (1 - \text{pos\_sim}) + \max(0,\ \text{neg\_sim} - \text{margin}), \quad \text{margin} = 0.5`;

function IsoSlab({
  cx,
  cy,
  rx,
  ry,
  h,
  topFill,
  leftFill,
  rightFill,
  stroke,
}: {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  h: number;
  topFill: string;
  leftFill: string;
  rightFill: string;
  stroke: string;
}) {
  const top = `${cx - rx},${cy} ${cx},${cy - ry} ${cx + rx},${cy} ${cx},${cy + ry}`;
  const left = `${cx - rx},${cy} ${cx},${cy + ry} ${cx},${cy + ry + h} ${cx - rx},${cy + h}`;
  const right = `${cx},${cy + ry} ${cx + rx},${cy} ${cx + rx},${cy + h} ${cx},${cy + ry + h}`;
  return (
    <g stroke={stroke} strokeWidth={2} strokeLinejoin="miter">
      <polygon points={left} fill={leftFill} />
      <polygon points={right} fill={rightFill} />
      <polygon points={top} fill={topFill} />
    </g>
  );
}

/** Compact 3D isometric Transformer layer stack schematic — flat deck colours, 2 px ink edges, zero shadows. */
function IsoTransformerStack({
  kind,
  active,
  present,
}: {
  kind: 'matcher' | 'writer' | 'translator';
  active: boolean;
  present: boolean;
}) {
  const stroke = active ? 'rgb(var(--ink))' : 'rgb(var(--ink-muted))';
  const paper = 'rgb(var(--paper))';
  const sideDark = active ? 'rgb(var(--ink))' : 'rgb(var(--ink-muted))';
  const field =
    kind === 'matcher'
      ? 'rgb(var(--matcher))'
      : kind === 'writer'
        ? 'rgb(var(--writer))'
        : 'rgb(var(--translator))';
  const topActive = active ? field : paper;

  const caption =
    kind === 'matcher'
      ? 'bidirectional encoder'
      : kind === 'writer'
        ? 'causal decoder'
        : 'encoder → context → decoder';

  const ariaLabel =
    kind === 'matcher'
      ? '3D isometric stack of four encoder layers with bidirectional attention arrows'
      : kind === 'writer'
        ? '3D isometric stack of four decoder layers with causal forward arrows'
        : '3D isometric twin stack of three encoder layers bridged through a context vector to three decoder layers';

  return (
    <div
      className={`flex shrink-0 items-center justify-center gap-m2 border-b-2 px-m2 py-[6px] @q-l/scene:justify-between ${
        active ? 'border-ink bg-paper' : 'border-muted bg-paper'
      }`}
    >
      <svg
        role="img"
        aria-label={ariaLabel}
        viewBox="0 0 280 86"
        className={`w-full max-w-[260px] shrink-0 ${present ? 'h-[72px]' : 'h-[82px]'}`}
      >
        {kind === 'matcher' && (
          <>
            {[0, 1, 2, 3].map((i) => (
              <IsoSlab
                key={i}
                cx={112}
                cy={64 - i * 13}
                rx={64}
                ry={12}
                h={6}
                topFill={topActive}
                leftFill={paper}
                rightFill={sideDark}
                stroke={stroke}
              />
            ))}
            {/* Vertical bidirectional flow rail */}
            <g stroke={stroke} strokeWidth={2} fill="none" strokeLinecap="square">
              <line x1={22} y1={20} x2={22} y2={68} />
              <polyline points="17,25 22,20 27,25" />
              <polyline points="17,63 22,68 27,63" />
            </g>
            {/* Horizontal bidirectional token attention arrows */}
            {[26, 44, 62].map((y) => (
              <g key={y} stroke={stroke} strokeWidth={2} fill="none" strokeLinecap="square">
                <line x1={198} y1={y} x2={256} y2={y} />
                <polyline points={`204,${y - 5} 198,${y} 204,${y + 5}`} />
                <polyline points={`250,${y - 5} 256,${y} 250,${y + 5}`} />
              </g>
            ))}
          </>
        )}

        {kind === 'writer' && (
          <>
            {[0, 1, 2, 3].map((i) => (
              <IsoSlab
                key={i}
                cx={112}
                cy={64 - i * 13}
                rx={64}
                ry={12}
                h={6}
                topFill={topActive}
                leftFill={paper}
                rightFill={sideDark}
                stroke={stroke}
              />
            ))}
            {/* Upward autoregressive generation rail */}
            <g stroke={stroke} strokeWidth={2} fill="none" strokeLinecap="square">
              <line x1={22} y1={68} x2={22} y2={20} />
              <polyline points="17,25 22,20 27,25" />
            </g>
            {/* Causal forward-only arrows */}
            {[26, 44, 62].map((y) => (
              <g key={y} stroke={stroke} strokeWidth={2} fill="none" strokeLinecap="square">
                <rect x={196} y={y - 3} width={6} height={6} fill={stroke} stroke="none" />
                <line x1={202} y1={y} x2={256} y2={y} />
                <polyline points={`250,${y - 5} 256,${y} 250,${y + 5}`} />
              </g>
            ))}
          </>
        )}

        {kind === 'translator' && (
          <>
            {/* Left 3-slab encoder stack */}
            {[0, 1, 2].map((i) => (
              <IsoSlab
                key={`e${i}`}
                cx={62}
                cy={60 - i * 15}
                rx={46}
                ry={11}
                h={6}
                topFill={topActive}
                leftFill={paper}
                rightFill={sideDark}
                stroke={stroke}
              />
            ))}
            {/* Context bridge */}
            <g stroke={stroke} strokeWidth={2} fill="none" strokeLinecap="square">
              <line x1={114} y1={44} x2={164} y2={44} />
              <polyline points="158,39 164,44 158,49" />
              <rect x={133} y={38} width={12} height={12} fill={active ? field : paper} stroke={stroke} strokeWidth={2} />
            </g>
            {/* Right 3-slab decoder stack */}
            {[0, 1, 2].map((i) => (
              <IsoSlab
                key={`d${i}`}
                cx={218}
                cy={60 - i * 15}
                rx={46}
                ry={11}
                h={6}
                topFill={paper}
                leftFill={topActive}
                rightFill={sideDark}
                stroke={stroke}
              />
            ))}
          </>
        )}
      </svg>
      <span className={`label hidden text-right @q-l/scene:inline ${active ? 'text-ink' : 'text-muted'}`}>
        {caption}
      </span>
    </div>
  );
}

/**
 * Act 1, scene 2: three ways to read the same receipt (ex_swa).
 * Steps 0–2 light one frame each (Matcher, Writer, Translator); step 3 lights all three and shows the paper size drop.
 */
export default function Architectures({ step, mode }: SceneProps) {
  const present = mode === 'present';
  const { paper } = useBundle();
  const preset = getPreset('ex_swa');
  const paperEx = paper.table_1_examples.find((e) => e.id === 'ex_swa');
  const t2 = paperRows();
  const t3 = paperProprietary();
  const scale = paperMeta()?.production_scale;

  const rawText = preset?.raw_text ?? paperEx?.raw_text;
  const zipCode = preset?.zip_code ?? paperEx?.zip_code;
  const merchantName = preset?.ground_truth_name ?? paperEx?.merchant_name;
  const noiseTags = paperEx?.noise_tags;

  if (!rawText || !merchantName || !t2 || !t3) {
    return (
      <SceneFrame lead="one receipt, three model families.">
        <EmptyModule label="paper architecture data" reason="ex_swa or table_2_speed_cost / table_3_proprietary missing" className="flex-1" />
      </SceneFrame>
    );
  }

  const findT2 = (id: string): Table2Model | undefined => t2.find((r) => r.id === id);
  const findT3 = (model: Table3Model['model']): Table3Model | undefined => t3.find((r) => r.model === model);

  const catalogLabel = scale ? `${(scale.merchant_catalog_size / 1e6).toFixed(1)}M merchants` : 'the catalogue';

  const specs: ArchSpec[] = [
    {
      id: 'prop_encoder',
      llmId: 'sbert_ootb',
      t3Model: 'Encoder-Only',
      color: 'matcher',
      stages: [
        { glyph: 'matcher', title: 'encoder', detail: 'reads all tokens at once' },
        { glyph: 'map', title: 'vector', detail: 'maps receipt into merchant space' },
        { glyph: 'catalogue', title: `nearest of ${catalogLabel}`, detail: merchantName },
      ],
    },
    {
      id: 'prop_decoder',
      llmId: 'llama3_ft',
      t3Model: 'Decoder-Only',
      color: 'writer',
      stages: [
        { glyph: 'writer', title: 'decoder', detail: 'writes name token by token' },
        { glyph: 'receipt', title: 'generated name', detail: merchantName, mono: true },
        { glyph: 'catalogue', title: 'directory search', detail: `snaps to ${merchantName}` },
      ],
    },
    {
      id: 'prop_encdec',
      llmId: 'flan_t5_ft',
      t3Model: 'Encoder-Decoder',
      color: 'translator',
      stages: [
        { glyph: 'translator', title: 'encoder → context', detail: 'compresses messy receipt first' },
        { glyph: 'writer', title: 'decoder', detail: 'writes clean name from context' },
        { glyph: 'catalogue', title: 'directory search', detail: `snaps to ${merchantName}` },
      ],
    },
  ];

  const leads = [
    'the matcher embeds the receipt as one vector and looks up the nearest merchant in the catalogue.',
    'the writer reads the receipt and writes the merchant name one token at a time, then snaps it to the directory.',
    'the translator encodes the receipt into a compact context, then decodes the clean name.',
    'each family replaces a general LLM with a tiny specialist built only for receipts.',
  ];

  const allLit = step >= 3;
  const activeColorModel = allLit ? 'prop_decoder' : specs[Math.min(step, 2)].id;
  const cells = noiseTags ? cellsFromNoiseTags(rawText, noiseTags) : undefined;

  return (
    <SceneFrame
      lead={leads[Math.min(step, 3)]}
      figureClassName={present ? 'gap-m2' : 'gap-m3'}
      phd={
        <div className="flex flex-col gap-m3">
          <div>
            <p className="mb-m2">
              paper proprietary configurations (table 3): depth <span className="font-semibold">L</span>, embedding width{' '}
              <span className="font-semibold">D</span>, tokenizer, and vocabulary size.
            </p>
            <div tabIndex={0} role="region" aria-label="paper proprietary configurations (table 3)" className="overflow-x-auto">
              <table className="w-full border-collapse border-2 border-ink text-left text-body">
                <thead>
                  <tr className="border-b-2 border-ink bg-ink text-paper">
                    <th className="label px-m2 py-m1">family</th>
                    <th className="label px-m2 py-m1">tokenizer</th>
                    <th className="label px-m2 py-m1 text-right">vocab</th>
                    <th className="label px-m2 py-m1 text-right">D</th>
                    <th className="label px-m2 py-m1 text-right">L</th>
                    <th className="label px-m2 py-m1 text-right">params</th>
                    <th className="label px-m2 py-m1">index time</th>
                    <th className="label px-m2 py-m1">reindex?</th>
                  </tr>
                </thead>
                <tbody>
                  {t3.map((r) => (
                    <tr key={r.model} className="border-b-2 border-ink last:border-b-0">
                      <td className="px-m2 py-m1 font-semibold">{r.model}</td>
                      <td className="px-m2 py-m1">{r.tokenizer}</td>
                      <td className="px-m2 py-m1 text-right tabular-nums">{int(r.vocab_size)}</td>
                      <td className="px-m2 py-m1 text-right tabular-nums">{r.embedding_dim}</td>
                      <td className="px-m2 py-m1 text-right tabular-nums">{r.layers}</td>
                      <td className="px-m2 py-m1 text-right tabular-nums">{params(r.params_m)}</td>
                      <td className="px-m2 py-m1">{r.index_time_label}</td>
                      <td className="px-m2 py-m1">{r.reindex_on_update ? 'yes (full catalogue)' : 'no'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div>
            <p className="mb-m1">
              eq. 1: the paper's contrastive loss for the matcher (encoder-only), cosine similarity to the right and a wrong merchant name, margin <span className="tabular-nums">0.5</span>:
            </p>
            <MathBlock tex={CONTRASTIVE_TEX} />
          </div>
        </div>
      }
    >
      {/* Shared paper receipt entering all three architectures */}
      <div className="flex shrink-0 flex-col gap-m1 border-2 border-ink bg-paper px-m2 py-m1 @q-l/scene:flex-row @q-l/scene:items-center @q-l/scene:justify-between @q-l/scene:gap-m3">
        <div className="min-w-0 flex-1">
          <DescriptorField text={rawText} zip={zipCode} cells={cells} size="sm" model={activeColorModel} padToWidth={false} />
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-m2">
          <span className="inline-flex items-center gap-m1 text-body font-semibold text-ink">
            <Pictogram name="airline" size={24} decorative />
            <span>{merchantName}</span>
          </span>
          <ProvenanceTag prov="paper" />
        </div>
      </div>

      {/* Edition of three identical frames side by side */}
      <ol
        className={`grid min-h-0 flex-1 grid-cols-1 ${present ? 'gap-m2' : 'gap-m3'} @q-l/scene:grid-cols-3`}
        aria-label="three architectures"
      >
        {specs.map((spec, idx) => {
          const isActive = allLit || step === idx;
          const llmRow = findT2(spec.llmId);
          const propT2 = findT2(spec.id);
          const propT3 = findT3(spec.t3Model);
          const cls = COLOR_CLASSES[spec.color];
          const propParams = propT3?.params_m ?? propT2?.params_m;

          return (
            <li
              key={spec.id}
              className={`flex min-w-0 flex-col border-2 transition-colors ${isActive ? 'border-ink bg-paper' : 'border-muted bg-paper'}`}
              aria-current={step === idx ? 'step' : undefined}
            >
              {/* Frame header: filled model field when active, outlined when idle */}
              <div
                className={`border-b-2 px-m2 py-m1 ${
                  isActive ? `${cls.field} border-ink text-navy` : 'border-muted bg-paper text-muted'
                }`}
              >
                <ModelMark
                  modelId={spec.id}
                  active={isActive}
                  size="sm"
                  paramsM={propParams}
                  showParams={allLit}
                />
              </div>

              {/* 3D isometric Transformer layer stack schematic */}
              <IsoTransformerStack kind={spec.color} active={isActive} present={present} />

              {/* Three-stage flow drawn on the module grid */}
              <div className={`flex min-h-0 flex-1 flex-col justify-between gap-m1 px-m2 ${present ? 'py-[10px]' : 'py-m2'}`}>
                <ol className={`flex flex-col ${present ? 'gap-[6px]' : 'gap-m1'}`}>
                  {spec.stages.map((st, sIdx) => (
                    <li key={st.title} className="flex items-start gap-m2">
                      <span
                        className={`mt-[2px] inline-grid shrink-0 place-items-center border-2 p-[4px] ${
                          isActive ? 'border-ink bg-paper text-ink' : 'border-muted bg-paper text-muted'
                        }`}
                      >
                        <Pictogram name={st.glyph} size={24} decorative />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className={`text-body font-semibold leading-tight ${isActive ? 'text-ink' : 'text-muted'}`}>
                          <span className="label mr-m1 text-muted">{sIdx + 1}.</span>
                          {st.title}
                        </p>
                        <p
                          className={`leading-tight ${st.mono ? 'font-mono text-mono' : 'text-body'} ${
                            isActive ? 'text-ink' : 'text-muted'
                          }`}
                        >
                          {st.detail}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>

                {/* Step 3: reveal paper LLM vs specialist size drop */}
                {allLit ? (
                  llmRow && propParams != null ? (
                    <div className="flex flex-col gap-[4px] border-t-2 border-ink pt-m1">
                      <div className="flex flex-wrap items-center justify-between gap-m1">
                        <div className="flex flex-wrap items-baseline gap-x-m1">
                          <span className="text-body font-semibold leading-tight text-llm-ink tabular-nums">
                            {llmRow.model.split(' (')[0]} {params(llmRow.params_m)}
                          </span>
                          <Pictogram name="arrow" size={24} decorative className="inline-block self-center text-ink" />
                          <span className={`text-body font-semibold leading-tight tabular-nums ${cls.ink}`}>
                            {params(propParams)}
                          </span>
                        </div>
                        <ProvenanceTag prov="paper" />
                      </div>
                      <p className="label text-ink tabular-nums">
                        {times(llmRow.params_m, propParams)} smaller
                        {propT2 && propT3 && propT2.params_m !== propT3.params_m
                          ? ` (${params(propT2.params_m)} T2 / ${params(propT3.params_m)} T3)`
                          : ''}
                      </p>
                    </div>
                  ) : (
                    <EmptyModule label="paper size comparison" reason="table_2_speed_cost row missing" />
                  )
                ) : (
                  <div className={`border-t-2 pt-m1 ${isActive ? 'border-ink' : 'border-muted'}`}>
                    <span className="label text-muted">
                      {propT3 ? `index: ${propT3.index_time_label}` : 'paper architecture'}
                    </span>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </SceneFrame>
  );
}
