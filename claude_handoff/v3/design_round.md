# Better with Less Studio — Design Direction Round (v3 redesign)

Prepared by the design-direction subagent under Impeccable 4.8.0 (`reference/new-work.md`, "Create or replace the visual world"). No project files were edited. This round needs a choice from the user; the locked DESIGN.md and build spec come after that choice.

## How this round ran

- **No decision page.** The orchestrator asked me not to serve it, so the choice goes through the structured question tool, using the options in §9. With no image generation in this harness, the build is **code-led**. There is no build-path toggle and the round asks nothing about it.
- **QUALITY BAR boards not opened.** They are remote `.webp` files on impeccable.style. Opening them would mean downloading files, which needs the user's permission. The URLs are listed in §6 so the orchestrator can open them for whichever world wins.
- **Context:** `impeccable context` ran. PRODUCT.md is loaded, DESIGN.md is missing, and the incumbent world is undocumented. This is a redesign, so the incumbent counts as evidence and anti-reference only.

---

## 1. Concept-seed output (summary)

Command, run from the project root:
`<skill>/scripts/impeccable concept-seed --scope direction --mode experience`

- **SEED REFERENCE:** `seed:28e6e02bf00c186d`. Record this value, never the raw key. `--from` accepts it on this machine.
- **ASSIGNED INDEX: 6.** Build candidate 6 of my ranked grounded list, which is **Otl Aicher–style pictogram identity programme** (see §3).
- **Challengers dealt (six):**
  1. ASCII live scene render (`medium-native-ascii-live-scene-render`)
  2. Film cutting-bench select rail (`operate-a-cutting-bench-select-rail`)
  3. Celestial star atlas (`notation-diagram-systems-star-atlas`)
  4. Factory silkscreen loft (`design-canon-factory-silkscreen-loft`)
  5. Azulejo station hall (`architecture-places-azulejo-station-hall`)
  6. Akari washi light workshop (`paper-folds-pleats-deployable-akari-light-sculpture`)
- **Mode rules (experience):** the work itself leads from the first viewport. The world carries the page's parts and never absorbs them.
- **Build path:** nothing is recorded, and there is no image generation, so the build is code-led.
- **Telemetry, run once after the user answers:**
  `<skill>/scripts/impeccable concept-seed --from seed:28e6e02bf00c186d --scope direction --mode experience --kind <assigned|pick|challenger|canon>`
  - Add `--chosen operate-a-cutting-bench-select-rail` if the challenger wins.
  - For "another hand": `--kind reroll [--register safer|bolder]`. Then run the next roll with `--reroll 1` and the same scope and mode.
- Raw output is saved in the scratchpad at `concept_seed_output.txt`. (An earlier accidental bare `concept-seed --help` call printed an unscoped surface roll. It is void and was not used.)

## 2. Mode and grounding

**Mode: Experience.** The surface is a presenter-led showcase of working models. The room's success is seeing the real trained models do the job, so the work leads and the interface recedes. Self-serve revisits get a scroll "reader" layout of the same scenes (see IA), which covers the Read need without changing the mode.

**Unique mechanism (one sentence).** Three tiny Transformers we trained ourselves take a mangled, at most 22-character card-terminal descriptor plus a ZIP and resolve it to a real merchant in about 40 ms. A general LLM 290× bigger does it worse and slower.

**Audience scene.** A Frankfurt lecture room with the lights half down. A projector at 1440×900 or 1080p comes on straight after a white-ground, navy-and-orange 33-slide deck. A presenter drives from a keyboard or clicker. The back row is 10 m away. Later, the same students open the GitHub Pages link on their laptops.

**Cultural home.** Finance and ML master's students at a Frankfurt business school. Their world includes:
- bank statements and card receipts
- the FT and the Bloomberg Terminal
- arXiv PDFs, Colab notebooks, matplotlib
- the Frankfurt hub (FRA airport, Hauptbahnhof boards)
- German design heritage (Aicher, DB and Lufthansa programmes)
- the school's deck template: navy line illustrations, an orange accent, white ground

**What the first surface must prove.** A messy receipt string becomes a merchant, live, from a 1.72M-parameter model we trained. It must also be honest about what the model got wrong.

**The rut (kept off the list).**
- The category's usual page: a dark ML-demo dashboard with a neon accent, glowing node graphs, a gradient "Small models, big results" hero, and a grid of metric cards.
- Its predictable opposite: a white Distill-style editorial page with a serif display face and hairlines. This is roughly the incumbent (Fraunces + Instrument Sans + teal cards).
- Also in the rut: the hacker terminal (green mono).
- Literal readings of the brief: "Better with Less" as Swiss whitespace minimalism, and "X-ray" as a radiology costume. The receipt is the brief's governing object, so it gets at most one candidate.

## 3. Seven candidate visual systems (ordered by resonance)

These span five material families: mechanical display, paper/print, graphic identity programmes, places/rituals, and screen tools.

1. **Split-flap departures board (Solari; FRA/Hbf).**
   - Why it fits: the descriptor is a fixed-width character row, and flaps settling into a destination is the Writer generating a name. The "time" and "status" columns are the latency and the 100 ms SLA. Everyone here reads these boards daily.
   - How it looks: matte black modules, white caps characters, an amber status column, line colours, and the clack-cascade reveal.
2. **Bank statement and thermal receipt (the literal reading; one allowed).**
   - Why it fits: this is the descriptor's own habitat. Everyone has seen a cryptic line on a statement.
   - How it looks: thermal paper grey-white, fading blue-grey ink, a monospaced 22-column field, perforations, and the statement line-item table.
3. **The deck's own line-illustration programme, extended.**
   - Why it fits: the room has just watched 33 slides of it. The cover is literally a POS terminal, then an orange cube, then merchant icons.
   - How it looks: white ground, single-weight navy line art, and an orange active node.
4. **Bloomberg Terminal (the one tool candidate allowed).**
   - Why it fits: finance students know it by heart, and Q2's answer *is* "Bloomberg Terminal".
   - How it looks: black ground, amber text, `<GO>` function keys, dense mono panes.
5. **Postal sorting frame (Briefverteilzentrum).**
   - Why it fits: routing a garbled address to the right bin by postal code is ZIP-scoped merchant resolution.
   - How it looks: Post-yellow and black, a pigeonhole grid, postmark stamps, barcode strips.
6. **Otl Aicher pictogram identity programme (Munich '72 / Lufthansa).** ← ASSIGNED
   - Why it fits: a German systems-design tradition that reduces messy reality to canonical pictograms on one grid. The deck cover already uses merchant pictograms (coffee, bag, fuel, plane, shop), and the deck palette maps almost one-to-one onto Munich '72's light palette.
   - How it looks: a modular grid, 45°/90° pictograms, flat colour fields, lowercase grotesque, and a systematic colour code.
7. **Library authority file / card catalogue.**
   - Why it fits: a "see" reference that maps variant names to one authority heading is exactly entity resolution.
   - How it looks: manila cards, typewriter text, red rubrics, oak drawer labels.

The family check passes: no more than two candidates share a family.

---

## 4. ASSIGNED DIRECTION, fully raised: "The Programme"

*An Aicher-style identity programme for a working replication.*

**Thesis.** Turn mess into canonical form on one grid. Every concept, model, merchant and number is drawn by one system: a modular grid, flat deck-colour fields, navy ink, and authored pictograms. Pictograms are how a city reduces a thousand shops to five signs, and here they do the same job as resolving `GOOGLE * BLMGRB 71X` to "Bloomberg Terminal". The page refuses the dark-dashboard and Distill-editorial defaults. It is a programme, not a website theme.

**Relation to the deck.** This is the strongest continuation on the table. It keeps the deck's palette, using every one of its eight colours as a field. Navy 002D49 stays as the ink. The deck cover's line pictograms are developed into a full system. The type swaps Arial for a neo-grotesque relative (Arial stays as the fallback). It should feel like the same talk turning into its own working instrument.

### Palette

The rule: deck colours are **fields**, and navy is the **ink**. Every pairing below was checked for contrast.

| Role | Hex | Use | Contrast |
|---|---|---|---|
| Paper | `#FFFFFF` | ground (light) | — |
| Ink | `#002D49` (deck navy) | all text, pictogram strokes, rules | 14.3:1 on white |
| Quiet field | `#D8E4D6` (deck sage) | Act 2 "live" band, idle modules | navy 10.9:1 |
| Writer | field `#FE7C3E` (deck orange) / text `#A8430F` | production winner | navy on orange 5.6:1; text 6.0:1 |
| Translator | field `#AC84EA` (deck lavender) / text `#5B34A8` | — | navy on lavender 4.9:1; text 8.4:1 |
| Matcher | field `#C0C952` (deck olive) / text `#5A5F0C` | — | navy on olive 8.0:1; text 6.8:1 |
| General LLMs (Llama-3, Flan-T5, SBERT, Qwen2.5) | `#002EFF` (deck electric blue) | the "big" side; Act 3 drenched field | white on it 7.4:1 |
| Extensions | `#A0FFFF` (deck cyan) | Act 4 field | navy 12.4:1 |
| Fail / SLA breach | `#C8303F` text, `#EE4E68` field | always paired with a ✕ shape | — |
| Baselines (rules, ESD) | `#5C6B75` | silver-grey | 5.5:1 |

- **Dark "theatre" mode:** ground `#002D49`, ink `#F4F7F5` (13.2:1). Model fields keep their hue (all ≥4.9:1 on navy).
- **Colour strategy:** full palette with named roles, plus one drenched act (the showdown, on electric blue).

### Type (real, available fonts)

**Archivo Variable** (`@fontsource-variable/archivo`, axes wght + wdth 62–125; verify the `wdth.css` entry at install) is the Univers-lineage system face:
- Headlines in lowercase, Aicher-style: wdth 100, wght 600, 72–128 stage-px.
- Body: 26–30 stage-px.
- Labels: wdth 75, caps, +4% tracking, 18 stage-px, tabular numbers (`tnum`).

**Martian Mono Variable** (`@fontsource-variable/martian-mono`, wdth 75–112.5) is set at wdth 87.5, wght 500 for:
- descriptors (the 22-cell field)
- tokens
- code

Fallback stack: Arial, then system.

### Grid and material

- **Base unit:** 8 px. Every element snaps to whole modules.
- **Pictograms:** a 12×12 module grid, strokes at 0°/45°/90° only, round caps, stroke = 1 module.
- **Surfaces:** no shadows, gradients, glass, or rounded "cards". Separation comes from fields and rules only.
- **Authored pictogram set (~24):**
  - merchant categories: coffee, grocery, retail, airline, travel, streaming, software, finance terminal, fuel, lodging, food, phone
  - concepts: receipt/POS, catalogue, gate, clock/latency, chip/params, notebook, GPU, shield/limits
  - models: Writer = pen nib, Translator = two-way arrow, Matcher = target/rings, LLM = large block

### First viewport (scene `open`, 1600×900 stage)

- **Top band:** the act index strip runs across the top, 56 px tall. Six square modules are numbered 0–5. Each module has its act colour and pictogram, and the current act is filled.
- **Top left:** a lowercase mark reading "better with less — a working replication".
- **Top right:** a provenance key reading `LIVE DEMO · SYNTHETIC DATA`.
- **Centre-left, the hero:** a 22-cell descriptor field spanning about 62% of the width. Each cell is an outlined navy module holding one Martian Mono glyph at 64 px: `G O O G L E _ * _ B L M G R B _ 7 1 X A`. A separate ZIP module reads `10022`.
- **Under the field, the decoding.** The Writer reads the descriptor and its attention (real `layer_avg`) is drawn as grid-routed leader lines from the cells to the output line. Line weight follows the single intensity ramp.
- **Output line:** the Writer's real generated tokens appear in Archivo 96 px lowercase: "google boomb".
- **Directory snap:** a second line then snaps to "Bloomberg Terminal" with a ✓ module.
- **Right column:** the merchant pictogram (finance terminal) assembles stroke by stroke on its 12×12 grid at about 280 px.
- **Bottom left:** a latency ruler runs from 0 to 100 ms, with the SLA tick in rose. The Writer's bar stops at 43.4 ms.
- **Bottom strip** (labels face): "you guessed these on slide 3. our 1.72m-parameter writer, trained by us." Next to it is a "→ begin" key hint.
- **Presenter steps:** → cycles Q1 to Q4 with real traces, then reports the honest tally (production path 3 of 4: Q4 resolves to Southwest Airlines ✕), then moves to Act 1.

### Visitor path

1. Cold open on the quiz callback.
2. The paper in one minute on white and navy fields.
3. The replication on a sage field.
4. The showdown drenched in electric blue.
5. The extensions on cyan.
6. Reproduce it, on white again, closing on credits.

The act colour wipes across at each act change like a signage panel sliding. Reader mode keeps the same order as a scroll, with the act index as a sticky left rail.

### Signature interaction: "The Assembly"

Whenever a model resolves a receipt anywhere in the app:
- noise cells drop to a silver hatch
- stem cells fill with the model's colour
- attention leader lines route on the grid
- output tokens set one by one, timed to real latency (scaled 1 ms → 8 ms, capped at 1.2 s)
- the merchant pictogram assembles stroke by stroke
- the result locks with a ✓ or ✕ module

It is one component (`<Assembly>`) reused in the open, the X-ray, the quiz, the trie inspector, and the stress test.

### Cross-surface reach

- **Charts:** flat colour bars on the module grid, with ticks in labels type and no chart chrome.
- **Model identity:** one `ModelMark` (colour field + pictogram + name + params), used everywhere.
- **Provenance:** shape-coded tags. PAPER is an outlined module, LIVE DEMO a filled one, EXTENSION a cyan field, SYNTHETIC hatched, PENDING an empty dashed module.
- **The notebook:** a numbered programme of 15 cells.
- **The gate:** signage with two thresholds.
- **Glossary:** the programme index.
- **Future surfaces:** a poster or a README badge works in the same system.

### Motion language

- Movement only along 0/45/90° axes.
- Easing `cubic-bezier(.2,0,0,1)`, 240–420 ms.
- Strokes draw by `stroke-dashoffset`.
- Numbers count in tabular steps.
- Act changes are a full-field colour wipe (480 ms).
- No bounce, parallax, glow, or blur.
- Reduced motion: final states instantly, no stroke draw, wipe replaced by a cut.

### Raises (from the declined challengers, written into the direction)

- **Raise from the ASCII render: one intensity ramp.** Every continuous quantity is encoded on one navy ramp of stroke weight or module fill density, never a rainbow heatmap or a second hue. That covers attention, token probability, confidence, the gate grid, and embedding distance.
- **Raise from the star atlas: an index of named objects.** One programme index (glossary + merchants + models + terms) where every named thing points to the scenes it appears in. It is the self-serve wayfinding.
- **Raise from the silkscreen loft: editions, not galleries.** Comparisons are identical repeated frames of one subject: one receipt × six models, or one merchant × six noise levels. Difference then reads as variation.
- **Raise from the azulejo hall: the blank module awaiting its painter.** Absent data renders as an empty dashed module with its slot and label drawn, never a spinner or a hidden row. Examples: Qwen LoRA pending, API offline, a missing trace field. All layout snaps to whole modules.
- **Raise from the akari workshop: fill is inhabited.** The active model or element is a filled field, and idle ones recede to their outline. This is one on/off state language across the app.

### Honest risk

1. **Pictogram craft is the whole bet.** About 24 authored SVG pictograms must be genuinely good on a strict grid. Clumsy icons make it look like clip-art, so one worker owns the set and the finish review audits it.
2. **"Retro Olympics" costume risk.** It must read as a system, not a 1972 poster pastiche. That means no sports, no rainbow stripes, and no Olympic emblems; Munich '72 contributes method only.
3. **Projectors wash out pastels.** Sage, cyan and lavender work only as fields under navy ink, never as text or thin lines.
4. **Text-heavy PhD content** (Skeptic Q&A, Limits) must still fit the programme's terse register.

---

## 5. IMPECCABLE'S PICK: "Departures" (split-flap board)

This was my top-ranked grounded candidate.

**Thesis.** Every receipt is a departure. The models resolve the destination flap by flap, against a clock with a 100 ms limit.

**Relation to the deck.** A deliberate "lights down" change: from the deck's white ground to a dark board. The deck colours survive as the line colours (Writer orange, Translator lavender, Matcher olive, LLM electric blue) and navy is dropped.

**Palette:**
- board `#0B0B0B`
- module `#1A1C1E`
- flap white `#F2F2EE` (17.5:1)
- status amber `#FFB000` (10.7:1)
- line colours `#FE7C3E` / `#AC84EA` / `#C0C952` / `#002EFF`
- delayed `#EE4E68`

**Type:**
- Martian Mono Variable, bold caps, on the flaps. The board is monospace modules, which is truthful to the 22-char field.
- Hanken Grotesk Variable for captions and body.

**First viewport:** a full-width board titled "departures · merchant resolution" with these columns:
- FROM: the raw descriptor
- TO: the merchant, flapping in
- VIA: the model and line colour
- PLATFORM: the ZIP
- TIME: latency in ms
- STATUS: ON TIME or DELAYED against 100 ms

The four quiz rows flap in. The Llama-3 row (paper, 735 ms) shows DELAYED.

**Signature:** flaps settle in proportion to each model's real latency.

**Reach:**
- tables become boards (the scoreboard is an arrivals board)
- the showdown is two boards side by side
- the notebook is a timetable

**Honest risk:**
- **Familiar:** the split-flap reveal is a common data-reveal trope, and this is where many runs land.
- A dark ground in a half-lit room after a white deck.
- Long flap cascades can drag on big tables.
- Scatter, heatmap and attention views are foreign to a board and need a "screen panel" sub-style, which risks a two-world page.

---

## 6. Challengers: fused, weighed, verdicts

Each challenger is weighed on two axes, audience identification and product clarity, against The Programme.

### Competitive: Film cutting-bench select rail (`operate-a-cutting-bench-select-rail`)

It holds product clarity and loses audience identification.

**Fused form:**
- The whole talk is one work print. A perforated rail crosses every screen at a fixed height.
- Each scene is a punched frame strung on it. Arrow keys scrub with inertia and snap to the perforation pitch.
- **Presenter flow:** the frame where you stopped wears an orange tape flag, persisted so self-serve visitors resume there.
- **Self-serve:** optional and PhD scenes hang on pins in a bin below the rail, set aside but reachable.
- **State is a mark, not a hue:**
  - grease cross = presented
  - punched corner = unavailable (API offline, LoRA pending)
  - tape band = committed result

**Palette:**
- true black `#0B0B0B` with grain-orange `#FE7C3E` (deck orange = Writer), holding about a third of every screen
- running copy, charts and receipts sit only in punched white windows `#F2F2EE`
- models distinguished by mark and label, not by hue

**Type:**
- Anybody Variable at wdth 62, caps labels, one size per tier (rank = cell count)
- Martian Mono inside windows

**Case:** the strongest presenter topology on the table. Seventeen scenes, where you are, what's done and what's optional are all legible from the back row.

**Relation to the deck:** keeps the orange at total commitment and drops navy and white.

**Risk:** film editing is nobody's world in this room, and black plus orange breaks deck continuity.

**QUALITY BAR:**
- https://impeccable.style/worlds/cards/operate-a-cutting-bench-select-rail.webp
- https://impeccable.style/worlds/cards/operate-a-cutting-bench-select-rail-hero.webp

### Declined (compact rows; each still adoptable on request)

- **ASCII live scene render (declined, loses both axes).**
  - Fused, everything becomes a phosphor glyph grid with attention as glyph density. It falls into the hacker-terminal rut and charts can't be read at 10 m.
  - *Kept:* one intensity ramp.
- **Celestial star atlas (declined, loses both axes).**
  - Fused, the 5,000-merchant registry is a sky and the embedding is a chart plate. Star designations work as merchant aliases. It is beautiful for the Matcher and strained for the Writer, the cost tables and the gate. Navy sky plus small dots is weak on a projector.
  - *Kept:* an index of named objects.
- **Factory silkscreen loft (declined, loses both axes).**
  - Fused, one receipt is pulled in 30 off-register editions, a perfect fit for the noise stress test only. Halftone and misregistration hurt legibility everywhere else.
  - *Kept:* editions, not galleries.
- **Azulejo station hall (declined, loses both axes).**
  - Fused, the 22 characters become 22 tiles and the scenes are framed panels walked in order, with cobalt `#002EFF` taken from the deck. It is monochrome, so it can't separate three models clearly, and it is culturally foreign to the room.
  - *Kept:* the blank module awaiting its painter, plus whole-module snapping.
- **Akari washi workshop (declined, loses both axes).**
  - Fused, models become lanterns that light when active. Its candlelit ivory falls into the cream-and-lamplight default, and the glow washes out on projectors.
  - *Kept:* fill is inhabited.

QUALITY BAR pattern for the others: `https://impeccable.style/worlds/cards/<SOURCE ID>.webp` and `...-hero.webp`.

## 7. Standing exit (canon, the user's door, not recommended)

**"Research explorable."** This is the Distill / Google PAIR explorable / interpretability-post canon, played straight:
- white page
- sticky figure beside stepping prose
- a neutral grotesk (Hanken Grotesk) with a quiet serif for long prose
- one accent per model
- clean SVG charts and generous margins

If chosen, ask for two or three reference products (for example Distill.pub, PAIR Explorables, transformer-circuits.pub) and match their craft level. Relation to the deck: neutral, keeping only the deck's model colours. Risk: it reads close to the incumbent.

---

## 8. Information architecture (direction-agnostic)

### 8.1 Two modes over one scene list

- **Presenter mode** (`P`, or `?present`). The scene list plays one scene at a time. A fixed 1600×900 logical stage is scaled to fit the viewport (×1.2 at 1080p) and letterboxed in the ground colour. Each scene declares `steps`. → advances steps, then scenes.
- **Reader mode** (default on GitHub Pages). The same scenes stack as a vertical scroll. Each scene's step is driven by scroll position (IntersectionObserver), or shown at its final step with an inline step scrubber. A sticky act rail sits on the left. It is responsive down to 390 px.
- **Routing:** hash routing `#/<sceneId>/<step>`, so deep links and refreshes work on GitHub Pages with no 404 tricks.
- **Persisted per viewer (try/catch):** depth, theme, mode, and the last scene.

### 8.2 Presenter flow (★ = core path; about 12 min core, about 20 min with optional scenes)

**Act 0: Open**

| # | id | One idea | Data / component | PhD depth |
|---|---|---|---|---|
| 0★ | `open` | "You guessed these on slide 3. Our 1.72M model reads them in ~40 ms (3 of 4 right)." | quiz presets: `models` prop_decoder `predicted_name` → `matched_merchant_name`, latency, `attention`; `<Assembly>` | BPE-500 tokenization row under the field |

**Act 1: The paper in one minute [PAPER]**

| # | id | One idea | Data / component | PhD depth |
|---|---|---|---|---|
| 1★ | `problem` | 50M swipes a day. Rules + ESD cover 80%, and the hard 20% costs real money. | paper_data production_scale; split 63/17/20; `CoverageModules` (100 modules) | weighted-accuracy formula (KaTeX), weights 63/8.5/8.5/20 |
| 2★ | `architectures` | Three ways to read a receipt: Matcher compares, Writer writes, Translator reads then writes. | paper_data arch/params; `ArchitectureTriptych` (same receipt through three flows) | D/L/vocab, tokenizers, Eq.1 contrastive loss |
| 3★ | `headline` | 1.72M ≈ 8B on accuracy (72.07 vs 72.89), 7.7× faster, inside 100 ms. | Tables 2/3; `SizeAccuracyDumbbell` (log params), `LatencyRuler` | $/1M train and run table; 7.62 vs 11.62 ms discrepancy; +14 pp and $13.2M as the authors' estimate |

**Act 2: Our replication [LIVE DEMO][SYNTHETIC]**

| # | id | One idea | Data / component | PhD depth |
|---|---|---|---|---|
| 4 | `build` | We built a synthetic bank: 5,000 merchants, a POS-noise engine, three real models trained in about 3–4 min on an M4 Pro. | traces `meta`, `stress_test.levels`; `NoiseAnatomy` | split definitions, Jaccard hard negatives (0.75 < J < 1), seed 42 |
| 5★ | `xray` | One receipt, six readers: answer, confidence, latency. | `presets[].models` (+ live API when online, custom input); `ReceiptPicker`, `ModelEdition` | `WriterSteps` (token-step top-5), gate pass and fail |
| 6★ | `scoreboard` | Our numbers beside the paper's. Honest deviation: our Translator beats our Writer on Rawcleansed. | `eval_metrics.models` vs paper table, kept in separate columns; `Scoreboard` | ±2.5 pt SE, p50/p95, index time |

**Act 3: Specialist vs generalist [LIVE DEMO]**

| # | id | One idea | Data / component | PhD depth |
|---|---|---|---|---|
| 7★ | `showdown` | 1.72M Writer vs 494M Qwen2.5-0.5B (zero-shot, few-shot, LoRA). Steps: per-split accuracy → exact string vs snapped to the directory (Qwen exact on Raw = 0%) → latency vs SLA → size (≈290×). | eval rows `small_llm_*` + small_llm_eval detail; `ShowdownBoard`; LoRA renders as an empty module until it lands | prompt template, 6 few-shot examples, LoRA r/α, fp16 on MPS |

**Act 4: Beyond the paper [EXTENSION]**

| # | id | One idea | Data / component | PhD depth |
|---|---|---|---|---|
| 8★ | `quiz` | Rematch, you vs the models. Slide-3 quiz verbatim, reveal per question. Each decoding path gets different ones right (production, trie, rescoring). | quiz presets `models` / `models_trie` / `trie_rescore`; `QuizRematch` | rescoring 12/12 on presets but fixes 26 / breaks 48 on the splits |
| 9★ | `attention` | Where the Writer looks: on the stem, not the noise (computed from data with a threshold, not asserted). | `presets[].attention`; `AttentionXRay` | layer / head selector, renormalisation note |
| 10 | `trie` | Only names that exist in this ZIP. Raw 78% → 89%. | `models_trie`, `token_steps.allowed_count` / `unconstrained_top5`, `rescoring_eval`; `TrieInspector`, `DecodingAblation` | masked vs unmasked logits |
| 11 | `rerank` | The baseline the paper skipped: BM25 → 1.46M cross-encoder, 1.9 ms, 65% Raw. | `cross_encoder_examples`, eval row; `RetrieveRerank` | training objective, ZIP filter |
| 12 | `embedding` | The Matcher's crowded map: PC1+PC2 = 99.6%, and 38% of noisy receipts land at the wrong anchor. | `embedding_space`; `EmbeddingMap` (SVG; canvas if more than 500 points) | explained variance, hard-negative groups |
| 13★ | `stress` | Break it on purpose: six noise levels, and see who falls first. | `stress_test`; `StressEdition` (merchant × level × model) | the noise operator at each level |
| 14★ | `gate` | When to say "I don't know": two thresholds trade coverage for precision. | `gate_sweep` 11×11; `GateSign` | precision/coverage surface, selective-prediction maths |

**Act 5: Reproduce it**

| # | id | One idea | Data / component | PhD depth |
|---|---|---|---|---|
| 15★ | `notebook` | One notebook, one free T4: 15 cells reproduce everything. | `notebook.generated.json`, built at build time from the .ipynb (titles, code excerpt, mode table); `NotebookProgramme`; Open-in-Colab and repo links | QLoRA cell, `make` targets, the tunnel |
| 16★ | `limits` | What we can and can't claim, then credits. | the paper's limits plus our deviations; `Limits`, `Credits`; Skeptic Q&A shown in PhD depth | Skeptic Q&A |

Every scene shows its provenance tags and the paper citation in the footer. The credits line and the seven authors appear verbatim.

### 8.3 Keyboard (presenter)

| Key | Action |
|---|---|
| → / Space / PageDown / clicker | next step, then next scene |
| ← / Shift+Space / PageUp | previous |
| Shift+→ / Shift+← | next or previous scene |
| Home / End | first or last scene |
| 0–5 | jump to act |
| G | light-table overview of all scenes (Enter opens, Esc closes) |
| S | toggle "core only" (skips non-★ scenes) |
| D | Plain ↔ PhD |
| T | theme |
| F | fullscreen |
| P | presenter ↔ reader |
| B / W | black or white screen (PowerPoint habit) |
| L | live-API panel |
| ? | shortcut sheet |
| Esc | close any overlay |

- Scene-local keys are declared by each scene and shown in its key hint: 1–4 picks a receipt, R reveals, Q steps the quiz.
- Typing in an input suspends the global keys.
- Stretch goal: a presenter view (`?presenter` in a second window) with notes from 04_PRESENTER_SCRIPTS.md plus the next scene, synced with BroadcastChannel. This works statically.

### 8.4 Self-serve path

- GitHub Pages opens in reader mode at `open`.
- The act rail gives "start presenting", the depth toggle and the programme index.
- Each scene reads alone: title (the one idea), one-sentence takeaway, interactive figure, an inline "PhD" expansion, and provenance.
- End of page: notebook, repo, paper link, limits, credits.
- Works offline from the static JSON. The live API is opt-in through the L panel.

### 8.5 Component inventory (✱ = foundation-owned shared primitive)

**Stage runtime ✱:**
- PresenterProvider (mode, scene, step, depth, theme, core-only)
- useKeyboard, routing (hash), Stage (scaled canvas), ReaderLayout, ActRail
- Overview (light table), Blackout, ShortcutSheet, LivePanel, presenterChannel

**Design primitives ✱:**
- tokens.css, SceneFrame (act / title / idea / provenance / footer)
- ProvenanceTag (PAPER, LIVE DEMO, EXTENSION, SYNTHETIC, PENDING)
- DescriptorField (22-cell; per-cell state: noise, stem, hash, plus an intensity value)
- ModelMark, Metric (value + unit + provenance), EmptyModule (pending/absent)
- Segmented, Slider (big), PhdPanel, Plain / Phd gates
- MathBlock (lazy KaTeX), KeyHint
- Pictogram set (about 24 SVG components)
- **Assembly** (the signature resolver)

**Chart kit ✱** (d3-scale / d3-shape + hand-written SVG):
- scales.ts, Axis, BarRow, Dumbbell, LogRuler, ScatterPlot, HeatGrid (single ramp)

**Data ✱:**
- `load.ts`: dynamic `import()` of traces and paper JSON, so the data ships as a separate hashed asset
- `models.ts`: registry for prop_decoder, prop_encdec, prop_encoder, bm25_cross_encoder, esd, rulebased, small_llm_zeroshot, small_llm_fewshot, small_llm_lora, plus the paper's LLMs (id → role name, colour, pictogram, params, provenance)
- `selectors.ts` (each returns `undefined` when absent, so EmptyModule takes over)
- `live.ts` (wraps the current apiClient), `glossary.ts`

**Scene-level components:** the ones named in §8.2, each owned by one worker.

---

## 9. Parallel build plan (4–5 Sonnet workers, no file collisions)

### Phase 0: Foundation (1 worker, serial, must land first, about 1 session)

- Owns `src/styles/`, `src/design/`, `src/stage/`, `src/data/`, `src/scenes/registry.ts`, `App.tsx`, `main.tsx`, `tailwind.config.js`, `package.json`.
- Installs fonts and d3 modules.
- Ships every ✱ item, including Assembly and the pictogram set (pictograms may be a dedicated Phase-0b worker running in parallel with the runtime).
- Creates a **stub for every scene**, `src/scenes/<act-dir>/<SceneName>.tsx` exporting a placeholder, and the frozen registry:

```ts
export interface SceneProps { step: number; mode: 'present'|'read'; depth: 'plain'|'phd'; active: boolean }
export interface SceneDef { id: string; act: 0|1|2|3|4|5; title: string; idea: string; steps: number; core: boolean;
  provenance: Array<'paper'|'live'|'extension'|'synthetic'>; keys?: Record<string,string>;
  load: () => Promise<{ default: React.ComponentType<SceneProps> }> }
```

- Registry `title`, `idea` and `steps` may be edited only by the owning worker, through a per-dir `meta.ts` that the registry imports. That way the registry file itself never changes after Phase 0.
- Gate before Phase 1: `npm run typecheck && npm run build` pass, all 17 stubs navigable by keyboard in both modes.

### Phase 1: Scene owners (4 workers in parallel)

Each worker writes only inside its own directories.

| Worker | Owns | Scenes |
|---|---|---|
| W1 | `src/scenes/act0-open/`, `src/scenes/act1-paper/` | open, problem, architectures, headline |
| W2 | `src/scenes/act2-replication/` | build, xray, scoreboard (ports WriterSteps / ModelRace logic) |
| W3 | `src/scenes/act3-showdown/`, `src/scenes/act5-reproduce/`, `scripts/extract-notebook.mjs`, `src/data/notebook.generated.json` (the only data file outside foundation) | showdown, notebook, limits |
| W4 | `src/scenes/act4-extensions/` | quiz, attention, trie, rerank |
| (W5 optional, else W4 or W2 takes it) | `src/scenes/act4-lab/` | embedding, stress, gate |

Rules for scene workers:
- They may *read* the old `chapters/` and `modules/` for logic, but never import from them.
- They never edit ✱ files. A needed primitive goes in their dir's `local/` folder and gets flagged for promotion.
- Every number goes through a selector, with no hard-coded measured values. Paper numbers come from `paper_data.json`.

### Phase 2: Integration (1 worker)

- Promote `local/` primitives.
- Build the presenter view (stretch).
- Delete the old `chapters/`, `modules/`, `components/` and `lib/` duplicates.
- Remove the `recharts`, `fraunces`, `instrument-sans`, `jetbrains-mono` and `lucide-react` dependencies (keep lucide only if a control truly needs it).
- Run QA at 1440×900, 1920×1080 and 390 wide, in light and dark, plain and PhD, with reduced motion and keyboard-only.
- Run `impeccable detect`.
- Run `graphify update .`.

### Phase 3: Impeccable finish

- Finish reviewer, then the documenter, which writes DESIGN.md and `.impeccable/design.json`.
- The direction contract goes in the surface brief before Phase 0, with FORM `seed:28e6e02bf00c186d`.

### Libraries

- **Add `d3-scale`, `d3-shape`, `d3-array`, `d3-format`** (about 20–25 kB gz in total, tree-shaken). Every chart must be drawn in the world's own grammar, which recharts fights. Remove recharts (about 95 kB gz) when Phase 2 finishes, for a net saving of about 70 kB.
- **Keep:**
  - framer-motion: wipes, layout transitions, stroke draws (or plain CSS with `useReducedMotion`)
  - KaTeX, lazy-loaded inside PhD panels only
- **Fonts:** Archivo Variable (with wdth) and Martian Mono Variable through fontsource, self-hosted, latin subset only (about 150 kB woff2 total). No Google Fonts CDN, so it works offline and in classrooms.
- **Not recommended:**
  - three / r3f (about 150 kB+ gz): no direction needs 3D, and it is a risk on projector laptops
  - GSAP: framer already covers this
  - Lenis: fights the presenter keyboard and reduced motion
  - Canvas 2D: only if the embedding grows past about 500 points (198 today)

### GitHub Pages

- `base: './'` stays.
- Hash routing.
- JSON loaded by dynamic `import()` (a hashed chunk, cached), with no fetch-path fragility.
- All fonts bundled.
- **Live API caveat.** An https Pages origin calling `http://localhost:8000` is allowed by Chrome because localhost counts as trustworthy. However, Private Network Access preflights need FastAPI to return `Access-Control-Allow-Private-Network: true`. A trycloudflare https tunnel avoids this. Flag this to the API owner.

---

## 10. Flags for the orchestrator

1. **Quiz text mismatch.** The deck shows `GOOGLE * BLMGRB 71X` and `AUTO DBT NFLX * 8Q7N` on slides 3 and 4. PRODUCT.md and the traces have `71XA` and `8Q7NA`. PRODUCT.md says "verbatim", so the app follows PRODUCT.md and traces unless the user says otherwise. Worth one line to the user.
2. **Small-LLM data.** `artifacts/results/eval_metrics.json` already has `small_llm_zeroshot` (Raw 51% snapped, 75 ms p50) and `small_llm_fewshot` (Raw 58.3%, 103 ms), each at 494.03M params. LoRA is pending.
   - `shared/precomputed_traces.json` must be re-exported to include these rows.
   - The `string_exact_by_split` detail (exact on Raw = 0.0 for both) should be exported additively, for example as `eval_metrics.small_llm_detail`, because the showdown's honesty step depends on it.
3. **Honest opener.** The production-path Writer gets Q2 right only via the directory snap: it generates "google boomb", which snaps to Bloomberg Terminal. It gets Q4 wrong: "southwest rosouthwest roofing express" snaps to Southwest Airlines. The open and quiz scenes must render the real traces, not a cleaned-up story. This is a feature: the quiz rematch shows the trie and rescoring fixing different questions.
4. **Next steps.** On the user's choice, run the telemetry ping from §1. Then write the surface brief's direction contract (THESIS / OWN-WORLD / STORY / FIRST VIEWPORT / FORM with `seed:28e6e02bf00c186d` / FINISH), then DESIGN.md-ready tokens and the build spec in the next message.

### Structured-tool options (in order)

1. **The Programme (assigned).** An Aicher-style pictogram identity programme. It is the deck's own palette as flat colour fields with navy ink, carried on one modular grid. Each model has its colour and pictogram, and every receipt "assembles" into its merchant. It keeps the five raises from §4 (one intensity ramp, an index of named objects, editions, blank modules for pending data, fill = active).
2. **Departures (Impeccable's pick).** A split-flap board on which receipts flap into merchants at their real latency, and the 100 ms SLA works as on-time vs delayed. Risk: a familiar trope and a dark room.
3. **Cutting-bench rail (challenger, competitive).** The talk as a film strip with a perforated rail: frames are scenes, an orange flag marks where you stopped, and optional deep dives hang on pins. Black with deck orange.
4. **Research explorable (standard).** The Distill-style canon, played straight.
5. *(Re-roll: plain, safer or bolder, optionally with a one-line steer.)*
