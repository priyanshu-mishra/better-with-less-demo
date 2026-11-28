# Build Spec — Better with Less Studio v3 "The Programme"

Status: direction locked by the user ("The Programme", kind assigned, `seed:28e6e02bf00c186d`). Build path: **code-led**, because no image generation is available.

## Authoritative inputs (every worker reads these)

| What | Path |
|---|---|
| Project root (ROOT) | `/Users/priyanshum/Desktop/FSFM/NLP/course_files_export/Presentation/better_with_less_studio` |
| Product truth | `ROOT/PRODUCT.md` |
| Visual system (tokens, rules, components) | `ROOT/DESIGN.md` |
| Direction contract | `ROOT/.impeccable/surfaces/apps-web-src-app-tsx.md`. Read with `"<skill>/scripts/impeccable" surface-brief read apps/web/src/App.tsx`. |
| Craft floor (read before any UI edit) | `/Users/priyanshum/.claude/plugins/cache/impeccable/impeccable/4.8.0/skills/impeccable/reference/craft-floor.md` |
| Data | `ROOT/shared/precomputed_traces.json` (schema_version 3) and `ROOT/shared/paper_data.json` |
| Data contract | `ROOT/claude_handoff/04_V2_DATA_CONTRACT.md` |
| This spec | `/private/tmp/claude-501/-Users-priyanshum-Desktop-FSFM-NLP-course-files-export-Presentation-better-with-less-studio/f4c3d131-757e-4681-923b-51f1cb79abf8/scratchpad/build_spec.md` |

`<skill>` = `/Users/priyanshum/.claude/plugins/cache/impeccable/impeccable/4.8.0/skills/impeccable`

**Decisions recorded here:**
- The old `LectureDeck` module is **dropped, not rebuilt**. The real deck is shown first.
- The old `chapters/`, `modules/`, `components/` folders and the `dev` fixture are **legacy**: readable for logic, never imported, deleted at integration.

---

## §1 Shared contracts (frozen by Phase 0; scene workers code against these)

### 1.1 Directory layout (`apps/web/src/`)

```
main.tsx, App.tsx                   F1
styles/tokens.css, styles/base.css  F1
types/index.ts                      F1   (extended v3 types; @/types)
data/                               F1   load.ts, BundleProvider.tsx, models.ts, selectors.ts, quiz.ts, merchants.ts, live.ts, glossary.ts, format.ts
stage/                              F1   PresenterProvider.tsx, useKeys.ts, routing.ts, Stage.tsx, ReaderLayout.tsx, ActStrip.tsx, ActRail.tsx,
                                         Overview.tsx, Blackout.tsx, ShortcutSheet.tsx, ProgrammeIndex.tsx, LivePanel.tsx
design/                             F1   SceneFrame.tsx, ProvenanceTag.tsx, ModelMark.tsx, Metric.tsx, EmptyModule.tsx, Mark.tsx (pass/fail),
                                         Button.tsx, Segmented.tsx, Slider.tsx, KeyHint.tsx, Depth.tsx (PlainOnly/PhdOnly/PhdPanel), MathBlock.tsx, Hatch.tsx
design/pictograms/                  F2   grid.ts, Pictogram.tsx, glyphs/*.tsx, index.ts
design/charts/                      F2   scales.ts, Axis.tsx, BarRow.tsx, Dumbbell.tsx, LogRuler.tsx, ScatterPlot.tsx, HeatGrid.tsx, ramp.ts
design/assembly/                    F2   DescriptorField.tsx, Assembly.tsx, LeaderLines.tsx, useAssemblyTimeline.ts
scenes/registry.ts                  F1   (frozen; imports each act's meta.ts)
scenes/act0-open/                   W1
scenes/act1-paper/                  W1
scenes/act2-replication/            W2
scenes/act3-showdown/               W3
scenes/act5-reproduce/              W3   (+ ROOT/apps/web/scripts/extract-notebook.mjs, src/data/notebook.generated.json: W3 only)
scenes/act4-extensions/             W4
scenes/act4-lab/                    W5
_legacy/                            F1 moves old chapters/, modules/, components/, lib/, dev/, context/ here; excluded from tsconfig
```

### 1.2 Scene contract (`scenes/registry.ts` and the types F1 exports)

```ts
export type Mode = 'present' | 'read';
export type Depth = 'plain' | 'phd';
export type Prov = 'paper' | 'live' | 'extension' | 'synthetic' | 'pending';
export interface SceneProps { step: number; mode: Mode; depth: Depth; active: boolean; theme: 'light' | 'theatre' }
export interface SceneMeta { id: string; act: 0|1|2|3|4|5; title: string; idea: string; steps: number; core: boolean;
  provenance: Prov[]; keys?: Record<string, string>; notes?: string /* presenter notes, plain text */ }
export interface SceneDef extends SceneMeta { load: () => Promise<{ default: React.ComponentType<SceneProps> }> }
```

- Each act directory exports `meta.ts`, which holds that act's `SceneMeta[]`. Only the owner of that directory edits it.
- `registry.ts` concatenates the metas in act order and binds the lazy `load` functions. It is never edited after Phase 0.
- **`title` is the scene's one idea**, written as a lowercase sentence.
- `step` runs from `0` to `steps-1`.
- In read mode, the frame scrubs `step` by scroll progress through the scene. A scene must render correctly at every step value, and must render its final state when `active` is false or when reduced motion is on.
- Scene-local keys: the scene handles them with `useSceneKeys(map)` from `stage/useKeys.ts`. They are active only while `active` is true, and are listed in `meta.keys` so the footer shows them.

### 1.3 Scene list (ids are fixed; ★ = core path)

| act | id | title (one idea, lowercase) | steps | core | owner |
|---|---|---|---|---|---|
| 0 | `open` | you guessed these on slide 3. watch our tiny model read them. | 6 | ★ | W1 |
| 1 | `problem` | 50 million swipes a day, and one in five can't be read. | 3 | ★ | W1 |
| 1 | `architectures` | three ways to read a receipt. | 4 | ★ | W1 |
| 1 | `headline` | 4,700× smaller, about as accurate, and inside the 100 ms budget. | 3 | ★ | W1 |
| 2 | `build` | we built a bank that doesn't exist. | 3 | | W2 |
| 2 | `xray` | one receipt, every reader. | 3 | ★ | W2 |
| 2 | `scoreboard` | our numbers, next to the paper's. | 3 | ★ | W2 |
| 3 | `showdown` | a 290× bigger general model: close on accuracy, far on everything else. | 6 | ★ | W3 |
| 4 | `quiz` | rematch: you against the models. | 9 | ★ | W4 |
| 4 | `attention` | where the writer looks. | 3 | ★ | W4 |
| 4 | `trie` | only names that exist in this zip. | 3 | | W4 |
| 4 | `rerank` | the baseline the paper skipped. | 3 | | W4 |
| 4 | `embedding` | the matcher's crowded map. | 3 | | W5 |
| 4 | `stress` | break it on purpose. | 6 | ★ | W5 |
| 4 | `gate` | when to say "i don't know". | 3 | ★ | W5 |
| 5 | `notebook` | one notebook, one free gpu, everything you saw. | 4 | ★ | W3 |
| 5 | `limits` | what we can and can't claim. | 2 | ★ | W3 |

Owners may reword a title or change `steps` in their own `meta.ts`. Ids and order are fixed.

### 1.4 Data layer API (`@/data`; F1 implements, everyone consumes)

- **Loading.** `load.ts` loads both JSON files with dynamic `import('@shared/precomputed_traces.json')` and `import('@shared/paper_data.json')`, so each ships as its own hashed chunk. `BundleProvider` exposes `useBundle(): { traces: TraceBundle; paper: PaperData }`. While loading it shows a single dashed module labelled "loading the programme".
- **Selectors.** Every one returns `undefined` when the field is missing; the caller then renders `<EmptyModule>`. They never throw.
  - `getEval(id)`, `evalRows(filter?)`
  - `getPreset(id)`, `presetModel(presetId, modelId, variant: 'base'|'trie' = 'base')`
  - `quizPresets()`: the four, in Q1 to Q4 order
  - `paperRows()`: from `table_2_speed_cost`
  - `paperProprietary()`: from `table_3_proprietary`
  - `businessMetrics()`, `splits()`
  - `stress()`, `embedding()`, `gateSweep()`, `crossEncoderExample(presetId)`, `rescoring()`, `llmMeta()`
  - `isCorrect(trace, preset)`: compares `matched_merchant_id` to `ground_truth_id`, falling back to a normalised name match
  - `tally(modelId, presets, variant)`: returns `{ right, total }`. Use it, never a hand-written count.
- **v3 types** (add to `types/index.ts`, all optional and additive):
  - `EvalModel`: `family?: 'llm' | string; base_model?: string; acc_raw_exact?: number; train_s?: number; infer_ms_p95?: number; index_time_s?: number; bm25_recall_at5?: number; bm25_recall_at5_by_split?: Record<string, number>`
  - `LlmMeta`: `{ base_model: string; params_m: number; variants: { id: string; label: string; description: string }[]; prompt_example: string; prompt_example_chat_template?: string; note: string }`
  - `TraceBundle.llm_meta?`
  - Preset `models[]` may include `small_llm_*` ids, and so may `stress_test` results keys.
  - `meta.schema_version: 3`
- **`models.ts`** is the registry for display only. Numbers such as params always come from eval rows or paper rows.

| id | display name | family label | colour token | pictogram | pattern |
|---|---|---|---|---|---|
| `prop_decoder` | The Writer | decoder-only | writer | `writer` | solid |
| `prop_encdec` | The Translator | encoder-decoder | translator | `translator` | solid |
| `prop_encoder` | The Matcher | encoder-only | matcher | `matcher` | solid |
| `bm25_cross_encoder` | BM25 → tiny cross-encoder | retrieve + rerank | extension | `rerank` | solid |
| `esd` | ESD (string distance) | baseline | baseline | `esd` | solid |
| `rulebased` | Rules | baseline | baseline | `rules` | solid |
| `small_llm_zeroshot` | Qwen2.5-0.5B · zero-shot | general LLM | llm | `llm` | outline |
| `small_llm_fewshot` | Qwen2.5-0.5B · few-shot | general LLM | llm | `llm` | hatch |
| `small_llm_lora` | Qwen2.5-0.5B · LoRA | general LLM | llm | `llm` | solid |

  Paper-only models (Llama-3 8B, Flan-T5 220M, SBERT 22.7M, and the paper's proprietary three) are keyed from `paper_data` row ids. The LLMs are drawn in llm colour with a `paper` tag.
- **`quiz.ts`** holds the deck-verbatim quiz. This is the only place quiz text is typed by hand. A dev-only `console.warn` fires if the trace `raw_text` differs.

  ```ts
  export const QUIZ = [
    { q: 1, presetId: 'quiz_wmt',    trap: 'abbreviation',     raw: 'WMT * NBR3341 AR',    zip: '72716', answer: 'Walmart' },
    { q: 2, presetId: 'quiz_blmgrb', trap: 'aggregator trap',  raw: 'GOOGLE * BLMGRB 71X', zip: '10022', answer: 'Bloomberg Terminal' },
    { q: 3, presetId: 'quiz_nflx',   trap: 'buried ticker',    raw: 'AUTO DBT NFLX * 8Q7N', zip: '95032', answer: 'Netflix' },
    { q: 4, presetId: 'quiz_swvc',   trap: 'lookalike brands', raw: 'SWVC EXP 991 TX',     zip: '75235', answer: 'Southwest Vacations' },
  ] as const;
  ```
- **`merchants.ts`** maps merchant name or id to a pictogram, using the table in §1.6. Anything unmapped falls back to `storefront`.
- **`live.ts`** ports `_legacy/lib/apiClient.ts`: health ping, arena run, attention, stress, embedding. It uses the same normalisers and adds an optional `trie_mode`. `useLive()` exposes `{ online, baseUrl, setBaseUrl, recheck }`.
- **`format.ts`**: `pct(x, dp=1)`, `ms(x)`, `params(m)` (gives 1.72M / 494M / 8B), and `times(a, b)` (gives "≈290×").
- **`glossary.ts`**: the programme index. Each entry is `{ term, plain, phd?, scenes: sceneId[] }`. Seed it from `_legacy/components/GlossaryDrawer.tsx`. Scene owners may append terms only through a PR note to integration; they do not edit this file.

### 1.5 Presenter runtime (stage/)

- `PresenterProvider` holds `{ mode, sceneIndex, step, depth, theme, coreOnly, overlay }`.
  - Persisted with try/catch under the keys `bwl3_depth`, `bwl3_theme`, `bwl3_mode`, `bwl3_core`.
  - Hash routing: `#/<sceneId>/<step>`. `?present` forces presenter mode.
  - Default mode: reader. Presenter mode is the default only if `?present` is set or the last mode was presenter.
- **Keys** (global; suspended while focus is in an input, textarea or contenteditable):

| Key | Action |
|---|---|
| → / Space / PageDown | next step, then next scene |
| ← / Shift+Space / PageUp | previous |
| Shift+→ / Shift+← | next or previous scene |
| Home / End | first or last scene |
| 0–5 | first scene of that act |
| G | overview |
| S | core only |
| D | depth |
| T | theme |
| F | fullscreen |
| P | mode |
| B / W | black or white screen (any key returns) |
| L | live panel |
| ? or / | shortcut sheet |
| I | programme index |
| Esc | close overlay |

  With core-only on, navigation skips non-core scenes.
- **`Stage`:** a 1600×900 box, `transform: scale(min(vw/1600, vh/900))` from its centre, letterboxed in the ground colour.
  - Below 1280×720, presenter mode shows a one-line notice ("window too small for the stage, press P for reader mode") and switches to reader automatically.
  - The stage sets the CSS var `--mode: present` and a container name `scene`.
- **`ReaderLayout`:** the act rail on the left (sticky, at ≥1024 px), with scenes stacked, each wrapped in `SceneFrame`.
  - Reader step = `floor(progress × steps)`, using IntersectionObserver plus a scroll listener throttled with rAF.
  - A "present from here" button sits on each scene and is visible on hover and focus.
- **`SceneFrame`** layout:
  - act strip at the top (presenter) or rail (reader)
  - **title** (h2, lowercase, `title` type)
  - optional `lead` takeaway
  - the figure slot
  - footer band: provenance tags, citation "Ding et al. 2025 · arXiv:2509.25803v1" when `paper` is present, key hints, and the depth state

  **No eyebrow or kicker above the title.** `PhdPanel` content expands inline below the figure when depth is `phd`, and never inside a modal.
- **Overlays.** Overview, ShortcutSheet, ProgrammeIndex and LivePanel are full-height fields sliding in from the right, with a 2 px ink edge. They take focus on open, return it on close, and close on Esc.
- **Presenter notes window** (stretch, integration): `?notes` shows the current scene's `notes` plus the next scene's title, synced over BroadcastChannel `bwl3`.

### 1.6 Pictogram set (F2 authors; DESIGN.md "Pictogram grammar" is law)

R = required in Phase 0; O = optional, which F2 should still do if time allows.

Merchants:

| glyph | intent | used for |
|---|---|---|
| `coffee` R | cup on saucer, two steam strokes | Blue Bottle Coffee |
| `food` R | bowl with a 45° spoon | Panera Bread |
| `grocery` R | basket with handle | Trader Joe's |
| `retail` R | shopping bag | Walmart, Walmart Supercenter |
| `tv-shopping` O | screen containing a bag | Home Shopping Network |
| `software` R | window frame with `< >` strokes | Microsoft |
| `advertising` O | billboard on two posts | Google Ads |
| `payments` R | card with a stripe and chip module | Google Pay, Southwest Credit Services, Automated Banking Services |
| `airline` R | aircraft, plan view at 45° | Southwest Air, Southwest Airlines |
| `vacation` R | suitcase with a sun arc | Southwest Vacations, Airbnb Booking |
| `fuel` R | pump with hose | Family Express |
| `streaming` R | screen with play triangle | Netflix |
| `terminal` R | monitor with a rising chart line plus keyboard bar | Bloomberg Terminal |
| `sport-shop` O | pennant (not a sports figure) | NFL Shop |
| `storefront` R | awning over door | fallback / any merchant |

Concepts:

| glyph | intent | used for |
|---|---|---|
| `receipt` R | slip with zig-zag tear and three lines | raw descriptor; act 0 |
| `pos` R | card reader with keypad modules | callback to the deck cover; problem scene |
| `catalogue` R | drawer with stacked cards | merchant directory (7.8M / 5,000) |
| `zip` R | map pin | ZIP code |
| `clock` R | clock face with one hand at 45° | latency |
| `chip` R | square with pins | parameters / model size |
| `gate` R | two posts with a horizontal bar | dual safety gate |
| `balance` R | beam scale | showdown act; limits |
| `notebook` R | spiral binding with `[ ]` cell marks | Colab notebook; act 5 |
| `gpu` O | board with fan circle | M4 Pro / T4 |
| `paper` R | page with folded corner | PAPER provenance; act 1 |
| `flask` R | flask with liquid line | EXTENSION; act 4 |
| `noise` R | zig-zag over a straight line | stress test |
| `eye` R | eye outline | attention |
| `map` O | three dots and a ring | embedding |
| `lock` O | padlock | confidential real data (synthetic note) |

Models and marks:

| glyph | intent |
|---|---|
| `writer` R | pen nib |
| `translator` R | two opposed arrows on one axis (read → write) |
| `matcher` R | target rings with a dot |
| `llm` R | 3×3 block of modules (the large generalist) |
| `rules` R | straightedge with tick marks |
| `esd` R | calipers |
| `rerank` R | funnel |
| `check` R | 45° check |
| `cross` R | 45° cross |
| `arrow` R | right arrow (next) |

Act pictograms: 0 `receipt`, 1 `paper`, 2 `chip`, 3 `balance`, 4 `flask`, 5 `notebook`.

---

## §2 Phase 0 — Foundation

Run two workers in parallel. F1 must land first for typecheck; F2 codes against the names in §1 and lands right after.

### Brief F1 — runtime, tokens, data, primitives (paste-ready)

> You are Foundation worker F1 for Better with Less Studio v3, "The Programme", a full visual redesign of `apps/web`.
>
> **Ground rules:**
> 1. Read, in order: `ROOT/PRODUCT.md`, `ROOT/DESIGN.md`, the direction contract (`"<skill>/scripts/impeccable" surface-brief read apps/web/src/App.tsx`, run from ROOT), and §1 of `/private/tmp/claude-501/-Users-priyanshum-Desktop-FSFM-NLP-course-files-export-Presentation-better-with-less-studio/f4c3d131-757e-4681-923b-51f1cb79abf8/scratchpad/build_spec.md`.
> 2. Read `<skill>/reference/craft-floor.md` before your first UI edit. `<skill>` = `/Users/priyanshum/.claude/plugins/cache/impeccable/impeccable/4.8.0/skills/impeccable`.
> 3. `graphify-out/graph.json` exists. Run `graphify query "<question>"` before grepping or reading source, and `graphify update .` after your edits.
> 4. Node: `source "$HOME/.nvm/nvm.sh"` before any npm or npx. Work in `ROOT/apps/web`.
> 5. Keep PRODUCT.md terminology exactly: The Writer / The Translator / The Matcher, the credits line, the seven paper authors, and provenance PAPER / LIVE DEMO / EXTENSION, with synthetic data labelled.
> 6. Never copy the direction contract text into source, comments, DOM, or bundles.
>
> **You own:** `src/main.tsx`, `src/App.tsx`, `src/styles/`, `src/types/index.ts`, `src/data/` (except `notebook.generated.json`), `src/stage/`, `src/design/*.tsx` (not `design/pictograms`, `design/charts`, `design/assembly`, which belong to F2), `src/scenes/registry.ts`, every `src/scenes/*/meta.ts` and stub scene file (create them; hand them over afterwards), `tailwind.config.js`, `postcss.config.js`, `package.json`, `tsconfig.json`, `index.html`, and `vite.config.ts`.
>
> **Tasks:**
> 1. **Legacy.** Move `src/chapters`, `src/modules`, `src/components`, `src/lib`, `src/context` and `src/dev` into `src/_legacy/`. Exclude `src/_legacy` in `tsconfig.json`. Nothing outside `_legacy` imports from it. Delete nothing.
> 2. **Dependencies.**
>    - Add `@fontsource-variable/archivo`, `@fontsource-variable/martian-mono`, `d3-scale`, `d3-shape`, `d3-array`, `d3-format`, `@types/d3-scale`, `@types/d3-shape`, `@types/d3-array`, `@types/d3-format`, and `@tailwindcss/container-queries`.
>    - After installing, list `node_modules/@fontsource-variable/archivo/*.css` and import the file that carries **both** the wght and wdth axes (likely `full.css` or `wdth.css`; confirm by grepping `font-variation`/`font-stretch` ranges). Do the same for Martian Mono.
>    - Leave the old dependencies in place; integration removes them.
> 3. **Tokens (`styles/tokens.css`).**
>    - Every DESIGN.md colour as an RGB-channel CSS var (`--ink: 0 45 73;`) on `:root`. Theatre overrides go under `[data-theme="theatre"]`, and `prefers-color-scheme: dark` does **not** auto-switch (a projector room is chosen, not inferred).
>    - Type vars per mode: under `[data-mode="present"]`, `--t-display: 96px; --t-title: 64px; --t-heading: 40px; --t-lead: 30px; --t-body: 24px; --t-label: 18px; --t-mono: 22px`. Under `[data-mode="read"]`, use the clamp values from DESIGN.md.
>    - Spacing m1–m16. `--ease: cubic-bezier(.2,0,0,1)`. `--d1: 160ms; --d2: 240ms; --d3: 420ms; --dwipe: 480ms`.
>    - Act field vars `--act-0` … `--act-5`.
>    - The hatch pattern as `--hatch` (`repeating-linear-gradient(45deg, rgb(var(--ink)) 0 1.5px, transparent 1.5px 8px)`).
>    - Under reduced motion, all durations are 0.
> 4. **`tailwind.config.js`.**
>    - Map colours to the vars with `rgb(var(--x) / <alpha-value>)`.
>    - fontSize keys `display`, `title`, `heading`, `lead`, `body`, `label`, `mono` mapped to the vars.
>    - fontFamily `sans` (Archivo Variable, Archivo, Arial, sans-serif) and `mono` (Martian Mono Variable…).
>    - spacing `m1`–`m16`. `borderRadius: { none: '0', DEFAULT: '0' }` with no other radii. `boxShadow: {}`.
>    - Add the container-queries plugin. Purge the old palette.
> 5. **`styles/base.css`:** browser surfaces per DESIGN.md (selection, caret, focus ring, scrollbar, link underline), `font-variant-numeric: tabular-nums` on numbers, and `font-variation-settings` helpers `.wdth-75` / `.wdth-100`.
> 6. **`types/index.ts`:** keep the existing v2 types and add the v3 fields from §1.4.
> 7. **`data/`:** implement §1.4 exactly, including `quiz.ts`, `merchants.ts` (glyph names from §1.6, as strings), `live.ts` ported from `_legacy/lib/apiClient.ts`, and `glossary.ts` seeded from the legacy GlossaryDrawer.
> 8. **`stage/`:** implement §1.5 exactly. Make it keyboard-complete and screen-reader sane:
>    - each scene is a `<section aria-labelledby>`
>    - the act strip is `nav` with `aria-current`
>    - step changes are announced in a polite live region ("scene 3 of 17, step 2 of 4")
> 9. **`design/*.tsx` primitives** per DESIGN.md Components: SceneFrame, ProvenanceTag, ModelMark (takes `modelId` and renders a registry entry; the pictogram comes through F2's `<Pictogram name>`, so import from `@/design/pictograms` and stub a square module there if F2 has not landed yet), Metric `{value, unit, prov, label}`, EmptyModule `{label, reason, w, h}`, Mark `{ok}`, Button, Segmented, Slider (big, square thumb 32 px, ink), KeyHint, Depth (`PlainOnly`, `PhdOnly`, `PhdPanel`), MathBlock (lazy KaTeX), Hatch.
>    - Zero radius, zero shadow, 2 px ink edges, label type caps wdth 75.
>    - **Never a kicker above a heading.**
> 10. **Scenes.** Write every `scenes/<dir>/meta.ts` with the §1.3 rows, plus one stub component per scene. The stub renders SceneFrame with its title, a dashed EmptyModule reading "scene in progress", and its step index. Wire `registry.ts`.
> 11. **`App.tsx`:** BundleProvider → PresenterProvider → (Stage | ReaderLayout), plus overlays. The reader footer carries the credits line verbatim ("Saurabh Patil · Priyanshu Mishra · Devesh Thavalam · Anshit Kumar · Neural Networks Nov 2026"), the paper citation with all seven authors, and the provenance legend.
>
> **Acceptance:**
> - `npm run typecheck` and `npm run build` pass, with the traces JSON in its own chunk.
> - All 17 stubs are navigable with every key in §1.5.
> - Hash deep links restore scene and step.
> - Reader mode works at 390, 1024 and 1440 px. Presenter mode scales correctly at 1280×720, 1440×900 and 1920×1080.
> - At 1280 presenter scale, no rendered text is below 14 px.
> - Theatre theme and reduced motion both work.
> - No rounded corners or shadows anywhere.
>
> **Do not touch:** `design/pictograms`, `design/charts`, `design/assembly` (F2), any `ml/` or `services/` files, `shared/*.json`, or PRODUCT.md / DESIGN.md.
>
> **Report:** files created, the font CSS entry you chose, and anything in §1 you had to deviate from, with the reason.

### Brief F2 — pictograms, charts, the Assembly (paste-ready)

> You are Foundation worker F2 for Better with Less Studio v3, "The Programme", a redesign of `apps/web`.
>
> **Ground rules:**
> 1. Read `ROOT/PRODUCT.md`, `ROOT/DESIGN.md` (especially Shapes → Pictogram grammar, Colors → One Ramp Rule, Components → Descriptor field / The Assembly / Charts), the direction contract (`"<skill>/scripts/impeccable" surface-brief read apps/web/src/App.tsx`, from ROOT), and §1 of `/private/tmp/claude-501/-Users-priyanshum-Desktop-FSFM-NLP-course-files-export-Presentation-better-with-less-studio/f4c3d131-757e-4681-923b-51f1cb79abf8/scratchpad/build_spec.md`.
> 2. Read `<skill>/reference/craft-floor.md` before any UI edit. `<skill>` = `/Users/priyanshum/.claude/plugins/cache/impeccable/impeccable/4.8.0/skills/impeccable`.
> 3. Run `graphify query "<question>"` before grepping, and `graphify update .` at the end.
> 4. Run `source "$HOME/.nvm/nvm.sh"` first.
> 5. Keep PRODUCT.md terminology. Never paste the direction contract into source.
>
> **You own only:** `src/design/pictograms/`, `src/design/charts/`, `src/design/assembly/`.
>
> **Tasks:**
> 1. **Pictograms.**
>    - `grid.ts` defines the 96-unit viewBox, 8-unit module, live-area inset, and helper `p(x, y)` that converts module coordinates to units.
>    - `Pictogram.tsx`: `<Pictogram name size={24|32|48|96|280} title? draw?: boolean | number /* 0–1 progress */ />`. It uses `currentColor`, stroke 8, round caps and joins, `pathLength=1`, and `data-order` on each path. With `draw`, it animates `stroke-dashoffset` (120 ms per path, 40 ms stagger, `--ease`); under reduced motion it renders complete.
>    - Author **every R glyph** in §1.6, and O glyphs if time allows. Each glyph file exports `{ name, intent, paths: Array<{d: string; order: number; fill?: boolean}> }`.
>    - Rules: endpoints on grid intersections; 0°/45°/90° strokes only; arcs with whole-module radii; at most one filled mass; nothing below 24 px.
>    - Build a dev-only gallery route reached by the hash `#/__pictograms`. It shows every glyph at 24, 48 and 280, on paper and on each model field, so the set can be reviewed as a family. Hide it from the registry and the overview.
>    - **The set is the bet:** consistent optical weight, no clip-art. Redraw anything that looks like a generic icon library.
> 2. **Charts** (d3-scale and d3-shape for maths only; all marks are hand-written SVG):
>    - `ramp.ts`: `rampInk(t)` returns an 8-step ink opacity or stroke width per the One Ramp Rule. `rampWeight(t)` returns a stroke width of 1–8 px.
>    - `Axis`: label type, 2 px ink baseline, no gridlines (or optional 1 px muted gridlines at major ticks only).
>    - `BarRow`: horizontal bars, with field + 2 px edge + direct label, model pattern from the registry (solid, outline, hatch), and a value in figure or label type.
>    - `Dumbbell`: log x for params.
>    - `LogRuler`: latency 0.01–1000 ms with the SLA tick.
>    - `ScatterPlot`: SVG, with an optional canvas path above 500 points.
>    - `HeatGrid`: an n×m grid on the one ramp with a crosshair selection.
>    - All of them: container-width responsive (ResizeObserver), a `role="img"` plus a visually hidden data table summary, and no colour-only encodings.
> 3. **Assembly:**
>    - **`DescriptorField`:** props `{ text, zip?, cells?: Array<{state: 'noise'|'stem'|'hash'|'idle'; intensity?: number}>, size: 'hero'|'md'|'sm', model?: ModelId }`. It renders up to 22 char cells, extending past 22 with a visible "truncated at 22" mark when longer. Spaces show as an empty cell with a centred dot.
>    - **Cell states from data:**
>      - The attention `src_tokens` are mapped onto character spans by greedy left-to-right matching of the token text (case-insensitive, ignoring `▁`, `Ġ` and `##`), so each character gets an intensity.
>      - noise / stem / hash come from `paper_data` `noise_tags` when present, otherwise from the intensity threshold (≥ the median is stem). Expose `cellsFromAttention(text, attention)` and `cellsFromNoiseTags(text, tags)`.
>    - **`LeaderLines`:** orthogonal or 45° routes on the module grid from cells to output tokens. Width comes from `rampWeight(weight)`.
>    - **`Assembly`:** props `{ preset, modelId, variant: 'base'|'trie', play: boolean, onDone? }`. It runs the DESIGN.md sequence using the real `predicted_name` tokens (`token_steps` when present, else words), then the `matched_merchant_name` "directory" line, then the merchant pictogram via `merchants.ts`, then `<Mark ok={isCorrect}>`. Timing is real `latency_ms` × 8, capped at 1200 ms. It must also accept `step`-driven progress (`progress: 0–1`) so presenter steps and reader scroll can scrub it.
>    - It never shows a cleaned-up prediction. "google boomb" is shown exactly as generated.
>
> **Acceptance:**
> - Typecheck and build pass.
> - The gallery shows all R glyphs and they read as one family at 24 px and at 280 px.
> - The Assembly plays the four quiz presets correctly from traces, in both light and theatre themes, with reduced motion handled.
> - The charts render the six models of `eval_metrics` with patterns.
>
> **Do not touch** anything outside your three directories. If you need something from `@/data` or `@/design` that is missing, stub it locally inside your directory and list it in your report.
>
> **Report:** the glyph list with status, the component APIs, and any stubs that need promotion.

---

## §3 Phase 1 — Scene owners (4–5 workers in parallel, after F1 and F2 land)

### Common ground rules (each brief repeats them)

1. Read `ROOT/PRODUCT.md`, `ROOT/DESIGN.md`, the direction contract (`"<skill>/scripts/impeccable" surface-brief read apps/web/src/App.tsx`, from ROOT), and §1 of `/private/tmp/claude-501/-Users-priyanshum-Desktop-FSFM-NLP-course-files-export-Presentation-better-with-less-studio/f4c3d131-757e-4681-923b-51f1cb79abf8/scratchpad/build_spec.md`.
2. Read `<skill>/reference/craft-floor.md` before any UI edit. `<skill>` = `/Users/priyanshum/.claude/plugins/cache/impeccable/impeccable/4.8.0/skills/impeccable`.
3. Run `graphify query "<question>"` before grepping or reading source. Run `graphify update .` when done.
4. Run `source "$HOME/.nvm/nvm.sh"` first.
5. **Write only inside your owned directories.** Never edit `src/design/**`, `src/stage/**`, `src/data/**`, `src/types/**`, `registry.ts`, or another act's directory. A missing primitive goes in your own `local/` folder and is listed in your report.
6. **Every number** comes from a selector in `@/data`. There are no hard-coded measured or paper values, and no hand-written counts. Every number gets a provenance tag: `paper` for paper_data, `live` for our traces/eval, `extension` for our extensions, plus `synthetic` wherever our data appears.
7. **Keep terminology exact.** The Writer / The Translator / The Matcher, the credits line, and the paper authors. Quiz strings come only from `@/data/quiz` and traces.
8. **Scene titles are lowercase one-idea sentences.** No kicker or eyebrow, no cards, no rounded corners, no shadows, no gradients except the hatch, no emoji, mono only for descriptors, tokens, code and IDs.
9. Each scene must work in presenter mode at 1600×900 (scaled to 1280×720, 1440×900 and 1920×1080), in reader mode at 390, 1024 and 1440, in light and theatre themes, with Plain and PhD depth, with reduced motion, and from the keyboard alone. When data is absent, render EmptyModule in the exact slot.
10. **Show real outputs, including mistakes.** Never clean up a prediction.
11. Never paste the direction contract text into source.

**Report back:** files, scenes done, screenshots taken (presenter 1440×900 and reader 390) as paths, primitives in `local/` proposed for promotion, and data gaps.

### Brief W1 — Act 0 Open + Act 1 The paper in one minute (paste-ready)

> You are scene worker W1 for Better with Less Studio v3, "The Programme". [Paste the Common ground rules above.]
>
> **You own:** `src/scenes/act0-open/`, `src/scenes/act1-paper/`. That covers the scenes `open`, `problem`, `architectures` and `headline`.
>
> **`open`** (★, 6 steps). This is the first viewport and the direction's signature; build it to the FIRST VIEWPORT block of the direction contract.
> - **Layout:**
>   - act strip at the top
>   - a hero `DescriptorField` of Q1, about 62% of the width, with its ZIP module beside it
>   - the `Assembly` (Writer, `variant: 'base'`) below the field
>   - the merchant pictogram at 280 px on the right
>   - a `LogRuler` from 0 to 100 ms with the SLA tick at the bottom left
>   - the footer: "you guessed these on slide 3 · our 1.72m-parameter writer, trained by us", with tags `live` + `synthetic` and the key hint `[→] next`
> - **Steps:**
>   - 0: the quiz receipt alone. Q1 is shown; presenter says "remember?".
>   - 1 to 4: Q1 through Q4, each playing the Assembly.
>   - 5: the honest tally, `tally('prop_decoder', quizPresets(), 'base')`, as four pass/fail modules with each wrong answer named, plus one line: "the writer's raw guess is snapped to a real merchant in that zip". This must be computed, never hard-coded "3 of 4".
> - **PhD depth:** show the BPE-500 tokenization (`presets[].tokenization.bpe_500`) as a token row under the field.
>
> **`problem`** (★, 3 steps):
> 1. 50M+ transactions a day, 7.8M merchants, a 100 ms budget (`paper_data.meta.production_scale`), shown as three Metrics with the `pos`, `catalogue` and `clock` pictograms.
> 2. "Out of 100 receipts": 100 modules on a 10×10 grid, filling in turn as 63 rules (ink), 17 string-distance (silver), and 20 unreadable (hatch, labelled "rawcleansed: the hard 20%"). Read the splits from `paper_data.dataset_splits`.
> 3. Why it matters: unmatched receipts become call-centre questions, and +14 pp coverage after deployment. Tag the $13.2M figure explicitly as "the authors' estimate", from `table_4_business_metrics`.
> - **PhD:** the weighted-accuracy formula in KaTeX with weights 63 / 8.5 / 8.5 / 20.
>
> **`architectures`** (★, 4 steps). The same receipt, `SWA * EARLYBRD XQQJWQ9V4F4` (paper example `ex_swa`), goes through three flows drawn on the grid as an edition: three identical frames side by side, each headed by its ModelMark.
> - Matcher: text → encoder → vector → nearest of the catalogue.
> - Writer: text → decoder writes the name token by token → directory search.
> - Translator: text → encoder → context → decoder → name.
> - Steps 1–3 light one frame each (fill = active, others outline). Step 4 shows all three, with paper sizes (Llama-3 8B → 1.72M; Flan-T5 220M → 1.52–1.53M; SBERT 22.7M → 11.03–11.07M) taken from paper_data and tagged `paper`.
> - **PhD:** D, L, vocab and tokenizer per model from `table_3_proprietary`; the Eq.1 contrastive loss (margin 0.5).
>
> **`headline`** (★, 3 steps):
> 1. A size–accuracy `Dumbbell` on a log params axis, per family: the paper's OOTB/fine-tuned LLM vs the proprietary model (72.89 vs 72.07; 68.31 vs 70.14; 54.63 vs 60.06).
> 2. A `LogRuler` of latency: Llama-3 735 ms (✕ SLA) vs the Writer 95.02 ms (✓).
> 3. One line: "comparable accuracy at a fraction of the size, latency and cost". The paper's own fine-tuned Llama-3 is 0.8 points *more* accurate; say so.
> - Everything here is tagged `paper`.
> - **PhD:** the $/1M train and run table from `table_2_speed_cost`, and the visible discrepancy note "Encoder-Only: 11.3M / 7.62 ms (Table 2) vs 11.03M / 11.62 ms (Table 3)".
>
> **Acceptance:** the common rules, plus:
> - `open` plays all four quiz receipts with real outputs ("google boomb" included).
> - The tally is computed.
> - Act 1 takes about one minute to present at one step every ~6 s.

### Brief W2 — Act 2 Our replication (paste-ready)

> You are scene worker W2 for Better with Less Studio v3, "The Programme". [Paste the Common ground rules above.]
>
> **You own:** `src/scenes/act2-replication/`, which covers the scenes `build`, `xray` and `scoreboard`. The act field is sage. You may read `src/_legacy/chapters/LiveXRay/*` (ModelRace, WriterSteps, NoiseAnatomy) for logic only; never import from it.
>
> **`build`** (3 steps; tags `live` + `synthetic`):
> 1. "5,000 merchants that don't exist" (`traces.meta.catalog_size`), with the `catalogue` pictogram and a `lock` note: "real bank descriptors are confidential, so we built our own".
> 2. Noise anatomy as an **edition**: one merchant across `stress_test.levels` 0–5, as identical DescriptorFields that grow noisier, each labelled with its level.
> 3. Training facts: device `meta.device`, seed, difficulty, three models, and "≈3–4 min on an M4 Pro". The duration comes from data if exported; otherwise use EmptyModule (do not invent it).
> - **PhD:** the four split definitions and Jaccard hard negatives (0.75 < J < 1).
>
> **`xray`** (★, 3 steps):
> - **Layout:** a receipt picker (Segmented with the 8 paper examples and 4 quiz presets, keys 1–9) above an **edition** of model frames. Each frame is identical: ModelMark, `predicted_name` (verbatim, mono), the `matched_merchant_name` line, a confidence bar on the one ramp, `latency_ms`, and a pass/fail Mark. Show frames for the Writer, Translator, Matcher, BM25→CE, ESD and Rules. Qwen variants appear only in act 3.
> - **Steps:** 0 shows the receipt; 1 reveals the frames; 2 highlights the fastest and the most accurate.
> - **Live:** when `useLive().online`, show a text input (ZIP plus descriptor) that runs `live.arena` and tags results `live` with "live engine". When offline, show an EmptyModule hint: "press L to connect a live engine".
> - **PhD:** `WriterSteps`, i.e. the token-by-token top-5 per step (`token_steps[].top5`), and the gate pass/fail with confidence and similarity.
>
> **`scoreboard`** (★, 3 steps):
> - A table-like board with three column groups: **our** Rawcleansed accuracy, **our** weighted accuracy, and **our** p50 latency for our six models (`eval_metrics.models` where `family !== 'llm'`). A separate block on the right holds the **paper's** numbers for the same three families, tagged `paper`. Never mix them in one column.
> - Step 1 shows the Writer. Step 2 shows all. Step 3 is the honest deviation callout: "our translator beats our writer on the hard 20% (paper: writer 72% > translator 66%)". Compute that from data and show it only if it is still true.
> - **PhD:** the per-split columns (rule, ESD_RD, ESD_ZS, raw), p95, index time, and the "±2.5 pt standard error at 300 rows" note.
>
> **Acceptance:** the common rules, plus:
> - All 12 presets work offline.
> - The live input degrades gracefully.
> - Paper and our numbers are never in the same column.

### Brief W3 — Act 3 Showdown + Act 5 Reproduce (paste-ready)

> You are scene worker W3 for Better with Less Studio v3, "The Programme". [Paste the Common ground rules above.]
>
> **You own:** `src/scenes/act3-showdown/`, `src/scenes/act5-reproduce/`, `apps/web/scripts/extract-notebook.mjs`, and `src/data/notebook.generated.json` (your one exception inside `src/data`). That covers the scenes `showdown`, `notebook` and `limits`.
>
> **`showdown`** (★, 6 steps). Act 3 is drenched in electric blue `#002EFF`. Text directly on the blue is white, sage or cyan only. Data sits in paper panels set into the field. The framing is decided and must be followed exactly; it mirrors the paper's real claim.
> - **Thesis on screen:** "comparable accuracy at a fraction of the size, latency and cost", not "small is always more accurate".
> - **Data:** `llm_meta`, and `eval_metrics.models` rows with `family: 'llm'` (`small_llm_zeroshot`, `small_llm_fewshot`, `small_llm_lora`, with `acc_raw`, `acc_raw_exact`, `weighted_acc`, `infer_ms_p50`, `params_m`, `train_s`), plus `prop_decoder`. Any missing variant (for example LoRA) renders as a pending EmptyModule in its slot.
> - **Steps:**
>   1. **The contenders.** The Writer (1.72M) vs Qwen2.5-0.5B-Instruct (494M, computed ≈290×), drawn as two `chip` modules at true area ratio or a stated log scale. Add `llm_meta.variants` descriptions.
>   2. **Untuned general model loses clearly.** BarRow of Rawcleansed and weighted accuracy for the Writer vs zero-shot and few-shot.
>   3. **Tuned, it edges ahead.** Add LoRA. It beats the Writer on accuracy (Rawcleansed .857 vs .780 at the time of writing; read from data). State plainly: "the fine-tuned LLM is more accurate, just as the paper's fine-tuned Llama-3 8B was (72.89% vs 72.07%)". Pull the paper pair from paper_data and tag it `paper`.
>   4. **It leans on the directory.** `acc_raw_exact` (exact string before the BM25 snap; zero/few-shot 0%, LoRA 24%) beside `acc_raw` after the snap. One line explains: "every model's raw guess is snapped to a real merchant in that zip; the general model needs the snap far more."
>   5. **Size and speed.** Params on a log scale (≈290×). p50 latency on a LogRuler with the 100 ms SLA. Then the honest note that on our M4 the latency gap is small (LoRA ≈56 ms vs Writer ≈44 ms), unlike the paper's 735 ms vs 95 ms. Explain why: batch-1 MPS on one laptop, a 0.5B model rather than 8B, and no production load. Add a `train_s` comparison only if both rows have it.
>   6. **Per-receipt edition** on the four quiz presets: Writer vs the three Qwen variants (`presets[].models`), showing verbatim `predicted_name` → `matched_merchant_name` with pass/fail. Highlight two computed facts:
>      - Q2, where the Writer is right via the snap while LoRA says "Google" → Google Pay.
>      - Q3, where all LLM variants miss.
>      Both highlights are computed from data (show each only if still true).
> - **PhD:** `llm_meta.prompt_example` in mono, the chat template, LoRA r=16 from the variant description, fp16 on MPS, the confidence note ("mean token probability, uncalibrated"), and `llm_meta.note` verbatim.
> - Tags: `live` + `synthetic` on our rows, and `paper` on the Llama-3 comparison.
>
> **`notebook`** (★, 4 steps; act field paper):
> - Write `scripts/extract-notebook.mjs`. It reads `ROOT/notebooks/colab_train_and_eval.ipynb` and writes `src/data/notebook.generated.json` with `[{index, kind: 'md'|'code', title, firstLines: string[≤8], gated?: string}]`. Add `"prebuild": "node scripts/extract-notebook.mjs"` to `package.json` **by putting it in your report for integration to add**; do not edit package.json yourself. Commit the generated JSON so the build works without the script.
> - **Composition:** the notebook as a numbered programme of its 15 cells, each a module row with the `notebook` pictogram, title, and first code lines in mono. Optional cells (Llama-3 QLoRA, the cloudflared tunnel) carry a dashed edge and an "off by default" label.
> - **Steps:**
>   1. Setup.
>   2. Train all three and export traces (`ml.train_all`, `ml.export_traces`).
>   3. Evaluate: the metrics table and the three plots named in the digest.
>   4. Run it yourself: "Open in Colab" plus repo links (Button), `make train-lecture` / `make export-traces` / `make serve-api`, and the lecture vs full mode table (5,000 / 1,200 ZIPs ≈1–2 min on a T4 vs 100,000 / 10,000 ≈15–25 min).
> - Read the repo URL from `import.meta.env.VITE_REPO_URL`, falling back to EmptyModule "repo link pending". The Colab link is derived from it.
> - **PhD:** the QLoRA cell config and the tunnel cell.
>
> **`limits`** (★, 2 steps):
> 1. What we can't claim, as a list of plain lines, each with its pictogram:
>    - synthetic data, not JPMorgan's
>    - the paper's "large" model was Llama-3 8B, not GPT-4
>    - one bank and one task
>    - $13.2M is the authors' estimate
>    - our deviations: the Translator beats the Writer, and the LoRA LLM beats the Writer on accuracy
>    - the Matcher sizes 11.3M vs 11.03M, and 7.62 vs 11.62 ms in the paper
> 2. Credits: the line verbatim, the paper citation with all seven authors, arXiv id, and the course. End with a quiet close ("thank you · questions").
> - **PhD:** the Skeptic Q&A, ported in substance from `_legacy/chapters/PhdExtensions/SkepticQA.tsx`.
>
> **Acceptance:** the common rules, plus:
> - The showdown never states "small wins on accuracy".
> - Every highlighted claim is computed.
> - A missing LoRA renders as pending.
> - The notebook JSON is generated and committed.

### Brief W4 — Act 4a Extensions: quiz, attention, trie, rerank (paste-ready)

> You are scene worker W4 for Better with Less Studio v3, "The Programme". [Paste the Common ground rules above.]
>
> **You own:** `src/scenes/act4-extensions/`, which covers the scenes `quiz`, `attention`, `trie` and `rerank`. The act field is cyan `#A0FFFF`, with navy ink. Tags: `extension` + `live` + `synthetic`. Legacy for logic only: `_legacy/chapters/StressQuiz/WarmupQuiz.tsx`, `_legacy/chapters/LiveXRay/AttentionXRay.tsx`, `_legacy/chapters/PhdExtensions/TrieInspector.tsx`, `RescoringPanel.tsx`, `MissingBaseline.tsx`.
>
> **`quiz`** (★, 9 steps: for each question, Q then reveal; plus a final summary):
> - Text comes from `@/data/quiz` (deck-verbatim: `GOOGLE * BLMGRB 71X`, `AUTO DBT NFLX * 8Q7N`), with the trap name shown as a plain label beside the field, not above a heading.
> - **Question step:** a hero DescriptorField and the prompt "what merchant is this?", with a room-vote tally (four big buttons A to D, keys A–D, a local counter only, nothing persisted).
> - **Reveal step:** the answer, then an **edition** of three decoding paths for the Writer: production (`models`), Zip-trie (`models_trie`), and ZIP-catalogue rescoring (`trie_rescore` top entry). Each shows its verbatim output and pass/fail.
> - **Summary step:** a 4×3 grid of pass/fail per path, computed. Add the PhD note: "rescoring is right on all 12 presets, but on the full splits it fixes 26 and breaks 48 against greedy+trie", using `rescoring_eval.flips` for the counts.
>
> **`attention`** (★, 3 steps):
> - `presets[].attention` for the Writer, on a quiz receipt (default Q2) or a picked preset.
> - DescriptorField intensities come from `layer_avg` via F2's `cellsFromAttention`, and LeaderLines run to `gen_tokens`.
> - The claim line is computed, not asserted: compute the share of attention mass on stem vs noise cells and only say "looks at the merchant, not the noise" when the stem share is ≥65%. Otherwise say what the data shows.
> - **PhD:** a layer and head picker (`layers`, `heads_last`), and the renormalisation note.
>
> **`trie`** (3 steps):
> 1. The idea: "only names that exist in this ZIP", with the `zip` and `catalogue` pictograms.
> 2. Step-by-step decoding with `token_steps[].allowed_count` and `unconstrained_top5` vs masked `top5` (masked candidates struck through with a cross mark).
> 3. A decoding ablation BarRow from `rescoring_eval.methods`: greedy+snap / greedy+trie / rescoring, showing Raw, weighted accuracy and p50.
>
> **`rerank`** (3 steps):
> 1. The baseline the paper skipped: ZIP-BM25 top-5.
> 2. The tiny cross-encoder re-scores it (`cross_encoder_examples` for the picked preset: `bm25_score` vs `ce_score` bars and the winner).
> 3. The eval row `bm25_cross_encoder`: Rawcleansed, weighted accuracy, p50, params, and `bm25_recall_at5`.
>
> **Acceptance:** the common rules, plus:
> - Quiz strings match the deck exactly.
> - Every claim is computed with its threshold.
> - Room voting works from the keyboard.

### Brief W5 — Act 4b Lab: embedding, stress, gate (paste-ready)

> You are scene worker W5 for Better with Less Studio v3, "The Programme". [Paste the Common ground rules above.]
>
> **You own:** `src/scenes/act4-lab/`, which covers the scenes `embedding`, `stress` and `gate`. The act field is cyan, with navy ink. Legacy for logic only: `_legacy/chapters/PhdExtensions/EmbeddingMap.tsx`, `_legacy/chapters/StressQuiz/StressTester.tsx`, `_legacy/chapters/WhySmallWins/DualGate.tsx`.
>
> **`embedding`** (3 steps; `extension`):
> - A ScatterPlot of `embedding_space.points`: canonical anchors are ink squares with labels; receipts are dots; wrong-nearest receipts get a fail ring and a cross mark.
> - Step 1 shows the anchors. Step 2 shows the receipts. Step 3 highlights one hard-negative group (Southwest family) with its connecting lines, plus the computed facts: `explained_variance` sum ("PC1+PC2 explain N%: the space has nearly collapsed") and the wrong-nearest share from `nearest_accuracy`.
> - A group picker (Segmented) chooses the highlighted group.
> - **PhD:** the method, explained variance, and n anchors / n txns.
>
> **`stress`** (★, 6 steps = levels 0–5):
> - The **edition**: rows of models (the Writer, Translator, Matcher, BM25→CE, ESD and Rules, plus the Qwen variants when present in results, which follow the registry patterns) × columns of noise levels. Cells are pass/fail Marks.
> - A merchant picker covers `stress_test.merchants`. Above the grid sits a DescriptorField with that merchant's `raw_text` at the current level (step = level).
> - Each step reveals one more column. At the end, a computed line names who breaks first and who survives longest.
> - **PhD:** a per-cell tooltip or inline panel with prediction, confidence and latency, plus the noise operator description per level.
>
> **`gate`** (★, 3 steps):
> - Two big Sliders, τ_conf and τ_sim, each 0.5–1.0 in steps of 0.05, snapping to the 11×11 `gate_sweep` grid.
> - Readouts: coverage and selective precision as figure-type Metrics, plus `false_enrichment_rate`.
> - A HeatGrid of precision over the grid on the one ramp, with the current cell crosshaired.
> - Steps: 1 at the 0.5/0.5 preset, 2 at the 0.8/0.8 preset, 3 free play (arrow keys on the focused slider).
> - The `gate` pictogram goes on a pass/fail sign showing what happens to a receipt below threshold ("shows the raw text instead").
> - Tags: `live` + `synthetic` (the paper's Fig. 5 gate, implemented by us).
> - **PhD:** the selective-prediction definitions in KaTeX.
>
> **Acceptance:** the common rules, plus:
> - The sliders are keyboard and screen-reader labelled.
> - The grid is readable at 10 m (cells ≥ 48 stage px).
> - A missing Qwen in stress results simply omits that row.

If only four workers are available, W2 takes W5's scenes after finishing act 2.

---

## §4 Phase 2 — Integration (1 worker, paste-ready)

> You are the integration worker for Better with Less Studio v3, "The Programme".
>
> **Ground rules:**
> - Read `ROOT/PRODUCT.md`, `ROOT/DESIGN.md`, the direction contract (`"<skill>/scripts/impeccable" surface-brief read apps/web/src/App.tsx`), and all of `/private/tmp/claude-501/-Users-priyanshum-Desktop-FSFM-NLP-course-files-export-Presentation-better-with-less-studio/f4c3d131-757e-4681-923b-51f1cb79abf8/scratchpad/build_spec.md`.
> - Read `<skill>/reference/craft-floor.md` before any UI edit (`<skill>` = `/Users/priyanshum/.claude/plugins/cache/impeccable/impeccable/4.8.0/skills/impeccable`).
> - Run `graphify query` before grepping. Run `source "$HOME/.nvm/nvm.sh"` first.
> - Keep provenance tags, PRODUCT.md terminology, and credits. Never paste the direction contract into source.
>
> **Tasks:**
> 1. **Promote** `local/` primitives that two or more acts duplicate into `src/design/`, and update their imports. Add the glossary terms the workers reported. Add `"prebuild": "node scripts/extract-notebook.mjs"` to `package.json`.
> 2. **Presenter notes window (stretch).** `?notes` renders the current scene's `meta.notes` plus the next title and a timer, synced via BroadcastChannel `bwl3`. Seed the notes from `ROOT/04_PRESENTER_SCRIPTS.md` in substance, one short paragraph per scene, written by you.
> 3. **Cleanup.**
>    - Delete `src/_legacy/` once nothing references it (grep). The LectureDeck is dropped.
>    - Remove the dependencies `recharts`, `@fontsource-variable/fraunces`, `@fontsource-variable/instrument-sans`, and `@fontsource/jetbrains-mono`, and `lucide-react` unless still used.
>    - Update `vite.config.ts` `manualChunks` (drop recharts; add `vendor-d3`).
> 4. **Quiz text.** Grep the whole repo for `71XA` and `8Q7NA`.
>    - Update `PRODUCT.md` (the Slide-3 quiz line) and `claude_handoff/CLAUDE.md` to the deck-exact `GOOGLE * BLMGRB 71X` and `AUTO DBT NFLX * 8Q7N`. The user decided this.
>    - Leave `ml/` data files to the ML worker; just report any remaining hits.
> 5. **Backend fix** (`ROOT/services/inference/main.py`). Browsers send Private Network Access preflights when an https GitHub Pages origin calls `http://localhost:8000`.
>    - Add an outermost middleware: for any OPTIONS request carrying `Access-Control-Request-Private-Network: true`, add `Access-Control-Allow-Private-Network: true` to the response.
>    - It must wrap `CORSMiddleware` so it also applies to CORS preflight responses. Add it with `app.add_middleware` *after* CORSMiddleware, or as a pure ASGI wrapper.
>    - Also fix the invalid `allow_origins=[…, "*"]` + `allow_credentials=True` combination: set `allow_credentials=False`, since no cookies are used.
>    - Add a pytest in `services/inference/tests/` asserting the header on a preflight.
>    - Run `make test`.
> 6. **GitHub Pages readiness.**
>    - `npm run build` is clean with `base: './'`.
>    - Hash routes deep-link correctly when opened from `dist/` with `npx vite preview`.
>    - No external network requests at load (fonts are self-hosted).
>    - The traces load in their own chunk.
> 7. **QA.** One batched screenshot round, saved to `ROOT/.impeccable/review/`:
>    - presenter at 1440×900 and 1920×1080, every core scene, light and theatre themes
>    - reader at 1440 and 390
>    - Plain and PhD depth
>    - reduced motion
>    - keyboard-only, through all 17 scenes
>
>    Fix overflow, text below 14 px, and contrast. Then name the captures `desktop.png` (reader 1440 full page), `mobile.png` (390), and `present-<sceneId>.png`.
> 8. **Detector and graph.** Run `"<skill>/scripts/impeccable" detect --json apps/web/src` once, fix the mechanical findings, and list the rest. Run `graphify update .`.
>
> **Report:** what you deleted, the dependency diff, the backend test result, screenshot paths, detector findings left, and every open issue. Do not run the finish review yourself; the orchestrator spawns the Impeccable finish reviewer and documenter afterwards.

---

## §5 Phase 3 — Impeccable finish (orchestrator)

1. Spawn `impeccable-finish-reviewer` fresh, with:
   - the request and confirmed answers
   - the artifact path `apps/web/src/App.tsx`
   - the screenshots
   - the direction contract
   - the detector findings
   - the craft-floor path
   - the QUALITY BAR card URLs (none for the assigned grounded direction; it is code-led with no comp)

   Act on its disposition.
2. Then run the documenter with the choice **refresh**. DESIGN.md exists as a pre-build seed and must be refreshed from the shipped build, and it must write `.impeccable/design.json`, which was deliberately skipped in seed mode.
