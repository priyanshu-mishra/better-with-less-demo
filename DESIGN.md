---
name: Better with Less Studio — The Programme
description: An Aicher-style pictogram identity programme for a working replication of "Better with Less" (Ding et al., 2025). Flat deck-colour fields, navy ink, one 8 px module.
colors:
  paper: "#FFFFFF"
  ink: "#002D49"
  ink-muted: "#4F5D66"
  field-sage: "#D8E4D6"
  field-cyan: "#A0FFFF"
  field-blue: "#002EFF"
  on-blue: "#FFFFFF"
  on-blue-muted: "#D8E4D6"
  writer: "#FE7C3E"
  writer-ink: "#943A0B"
  translator: "#AC84EA"
  translator-ink: "#5B34A8"
  matcher: "#C0C952"
  matcher-ink: "#5A5F0C"
  llm: "#002EFF"
  llm-ink: "#002EFF"
  extension: "#A0FFFF"
  baseline: "#B9C4CA"
  baseline-ink: "#4F5D66"
  fail: "#EE4E68"
  fail-ink: "#A3242F"
  theatre-paper: "#002D49"
  theatre-ink: "#F4F7F5"
  theatre-ink-muted: "#B7C7D1"
  theatre-llm-ink: "#8CA4FF"
  theatre-fail-ink: "#FF7A8E"
typography:
  display:
    fontFamily: "Archivo Variable, Archivo, Arial, sans-serif"
    fontSize: "96px"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Archivo Variable, Archivo, Arial, sans-serif"
    fontSize: "64px"
    fontWeight: 600
    lineHeight: 1.0625
    letterSpacing: "-0.015em"
  heading:
    fontFamily: "Archivo Variable, Archivo, Arial, sans-serif"
    fontSize: "40px"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.01em"
  lead:
    fontFamily: "Archivo Variable, Archivo, Arial, sans-serif"
    fontSize: "30px"
    fontWeight: 400
    lineHeight: 1.3333
    letterSpacing: "0em"
  body:
    fontFamily: "Archivo Variable, Archivo, Arial, sans-serif"
    fontSize: "24px"
    fontWeight: 400
    lineHeight: 1.4167
    letterSpacing: "0em"
  label:
    fontFamily: "Archivo Variable, Archivo, Arial, sans-serif"
    fontSize: "18px"
    fontWeight: 600
    lineHeight: 1.3333
    letterSpacing: "0.04em"
    fontVariation: "'wdth' 75"
  figure:
    fontFamily: "Archivo Variable, Archivo, Arial, sans-serif"
    fontSize: "72px"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "-0.01em"
    fontFeature: "tnum"
  figure-lg:
    fontFamily: "Archivo Variable, Archivo, Arial, sans-serif"
    fontSize: "96px"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "-0.01em"
    fontFeature: "tnum"
  mono:
    fontFamily: "Martian Mono Variable, Martian Mono, ui-monospace, monospace"
    fontSize: "22px"
    fontWeight: 500
    lineHeight: 1.4545
    letterSpacing: "0em"
    fontFeature: "tnum, zero"
    fontVariation: "'wdth' 87.5"
  mono-cell:
    fontFamily: "Martian Mono Variable, Martian Mono, ui-monospace, monospace"
    fontSize: "64px"
    fontWeight: 500
    lineHeight: 1
    letterSpacing: "0em"
    fontVariation: "'wdth' 87.5"
rounded:
  none: "0px"
spacing:
  m1: "8px"
  m2: "16px"
  m3: "24px"
  m4: "32px"
  m5: "40px"
  m6: "48px"
  m7: "56px"
  m8: "64px"
  m9: "72px"
  m10: "80px"
  m12: "96px"
  m14: "112px"
  m16: "128px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0 24px"
    height: "56px"
  button-primary-hover:
    backgroundColor: "{colors.writer-ink}"
    textColor: "{colors.paper}"
  button-secondary:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0 22px"
    height: "56px"
  button-secondary-hover:
    backgroundColor: "{colors.field-sage}"
    textColor: "{colors.ink}"
  button-disabled:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink-muted}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0 24px"
    height: "56px"
  segmented-option-active:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "12px 20px"
    height: "48px"
  segmented-option-idle:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "12px 20px"
    height: "48px"
  act-module-current:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0 16px"
    width: "96px"
    height: "56px"
  act-module-done:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    width: "96px"
    height: "56px"
  act-module-upcoming:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink-muted}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    width: "96px"
    height: "56px"
  descriptor-cell:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.mono-cell}"
    rounded: "{rounded.none}"
    width: "42px"
    height: "80px"
  descriptor-cell-stem-writer:
    backgroundColor: "{colors.writer}"
    textColor: "{colors.ink}"
  provenance-paper:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "4px 12px"
  provenance-live:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "4px 12px"
  provenance-extension:
    backgroundColor: "{colors.extension}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "4px 12px"
  provenance-pending:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink-muted}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "4px 12px"
  key-hint-cap:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0 8px"
    size: "32px"
  mark-pass:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.none}"
    size: "64px"
  mark-fail:
    backgroundColor: "{colors.fail}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    size: "64px"
  model-mark-writer:
    backgroundColor: "{colors.writer}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    size: "48px"
  empty-module:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink-muted}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "16px"
    height: "96px"
---

<!-- Scan-mode refresh of the 2026-11-27 seed ("The Programme", seed:28e6e02bf00c186d), rebuilt from the shipped apps/web build on 2026-11-28. Tokens are normative; the source of truth is apps/web/src/styles/tokens.css, base.css and tailwind.config.js. -->

# Design System: Better with Less Studio — The Programme

## Overview

**Creative North Star: "The Programme"**

The app is one identity programme in the tradition of Otl Aicher's systems for Munich '72 and Lufthansa: one 8 px module, flat colour fields, navy ink, lowercase grotesque type, and a set of authored pictograms on a 12×12 grid. The method matches the product's mechanism. A city reduces a thousand shops to a handful of signs; three tiny models reduce `GOOGLE * BLMGRB 71X` to "Bloomberg Terminal". Every surface shows mess being resolved into canonical form on a grid.

The palette is the group deck's own colours, used only as fields, with the deck's navy as the ink. The same scenes run in two layouts that share every token: a presenter stage (a fixed 1600×900 box scaled to the projector) and a reader scroll page (fluid type, container queries, down to a 390 px phone). A presenter-chosen theatre theme inverts paper and ink for a dark room; it is never inferred from the OS.

Colour is governed by local context rather than by component. Any region can declare itself a field (paper, sage, cyan, blue), and inside it the live `--paper`, `--ink` and `--ink-muted` values rewrite themselves, so the same component inks correctly on white, on sage, and on the drenched blue act.

**Key Characteristics:**
- One 8 px module. Corners are square everywhere. No shadows, no blur, no gradients except the 45° hatch.
- Deck colours are only ever fields. Navy is the ink.
- Each model owns one colour and one pictogram, everywhere.
- Fill means active, outline means idle, dashed means pending or upcoming.
- One navy intensity ramp carries every continuous quantity.
- Absent data holds its slot as an empty dashed module, never a spinner.
- Every number carries its provenance: paper, live demo, extension, synthetic, or pending.

## Colors

A full palette of named roles on a white ground, plus one drenched act; colour is a field, navy is the ink. All values are stored as RGB channels (`--name: r g b`) so alpha and field overrides compose.

### Primary
- **Programme Navy** (ink): all text, rules, edges and pictogram strokes on light fields. 14.3:1 on paper, 10.9:1 on sage, 12.4:1 on cyan, 5.6:1 on writer orange, 8.0:1 on olive, 4.9:1 on lavender.
- **Paper** (paper): the default ground in light mode and the ground of acts 0, 1 and 5.

### Secondary (model fields, each with a text-safe ink)
- **Writer Orange** (writer / writer-ink): The Writer (decoder-only), the production winner. The ink variant (7.3:1 on paper) is the only orange allowed for text; it is also the primary-button hover and the link-hover underline.
- **Translator Lavender** (translator / translator-ink): The Translator (encoder-decoder).
- **Matcher Olive** (matcher / matcher-ink): The Matcher (encoder-only).
- **Electric Blue** (llm / llm-ink): every general LLM (Llama-3 8B, Flan-T5, SBERT, Qwen2.5-0.5B). Qwen variants share the hue and differ by pattern only: zero-shot outline, few-shot 45° hatch, LoRA solid.
- **Extension Cyan** (extension): anything we added beyond the paper (BM25 → tiny cross-encoder, trie decoding).
- **Baseline Silver** (baseline / baseline-ink): rules and ESD baselines; also the noise hatch in descriptor cells.

### Tertiary (act fields and status)
- **Sage** (field-sage): act 2 ground (our replication); also the hover fill for secondary buttons, idle segmented options and done act modules.
- **Cyan** (field-cyan): act 4 ground (beyond the paper).
- **Drenched Blue** (field-blue): act 3 ground (specialist vs generalist), blue in both themes. Text on it is white (on-blue), sage (on-blue-muted) or cyan only.
- **Fail Coral** (fail / fail-ink): the fail mark field and fail text. Always paired with the cross pictogram.

### Neutral
- **Slate Muted** (ink-muted): secondary text, dashed pending edges, scrollbar thumb. 6.8:1 on paper, 5.2:1 on sage, 5.9:1 on cyan.
- **Theatre set** (theatre-paper, theatre-ink, theatre-ink-muted, theatre-llm-ink, theatre-fail-ink): the dark-room theme. Navy becomes the ground; model ink variants revert to their full field hues (orange, lavender, olive), which all clear 4.9:1 on navy.

### Field-local values
These are live variables, not fixed colours; components read them, `[data-field]` rewrites them:
- `--paper`, `--ink`, `--ink-muted`: rewritten per field. On sage and cyan, ink is navy; on blue, ink is white and muted is sage.
- `--llm-fill`: the LLM bar fill. Electric blue everywhere except on the blue act, where it turns white so the LoRA bar and the few-shot hatch stay visible against their own hue.
- On the blue act the model inks rewrite too: writer-ink and fail-ink become cyan; translator, matcher and baseline inks become sage. A nested `data-field="paper"` restores every model ink.
- In theatre, sage and cyan acts shrink to a 16 px band under the act strip instead of flooding the stage; the blue act stays drenched.

### Named Rules
**The Field Rule.** Deck colours appear only as flat fields (bars, modules, act grounds, cell fills), never as text on paper and never as thin lines. Text in a model's colour uses that model's ink variant.

**The Local Ink Rule.** Colour is resolved from the nearest field, never hard-coded per component. Every `[data-field]` element re-resolves `color` from its own `--ink`, so a sage highlight nested inside the blue act reads navy, not the act's white.

**The One Ramp Rule.** Every continuous quantity (attention, token probability, confidence, gate thresholds, cell intensity) is drawn on one ramp of the local ink: 8 steps of fill density from 12% to 100%, or stroke weight from 1 to 8 px. No rainbow, no second hue.

## Typography

**Display Font:** Archivo Variable (with Archivo, Arial)
**Body Font:** Archivo Variable (with Archivo, Arial)
**Label/Mono Font:** Archivo at wdth 75 for labels; Martian Mono Variable at wdth 87.5 (with ui-monospace) for data only

**Character:** a sober neo-grotesque in the Univers lineage, set lowercase at weight 600 for titles, with narrow caps for labels. Every numeral in the app is tabular; mono numerals also carry a slashed zero.

### Hierarchy
Frontmatter sizes are presenter-stage values (1600×900). Reader mode uses the fluid values below; line-heights follow the same roles.
- **Display** (600, stage 96px, reader clamp(48px, 6vw, 96px), 1.0): the open scene's title only.
- **Title** (600, stage 64px, reader clamp(36px, 4.2vw, 64px), 1.06): every scene title, lowercase, the scene's one idea; max 22ch, 28ch on wide containers.
- **Heading** (600, stage 40px, reader clamp(28px, 2.8vw, 40px), 1.15): overlay titles and figure headings.
- **Lead** (400, stage 30px, reader clamp(22px, 1.8vw, 26px), 1.33): the one-sentence takeaway under the title, max 54ch.
- **Body** (400, stage 24px, reader 19px, 1.42 / 1.58): running text, max 65ch.
- **Label** (600, stage 18px, reader 14px, +0.04em, uppercase, wdth 75): axes, legends, tags, key caps, band titles, button text.
- **Figure** (600, stage 72px / reader clamp(40px, 5vw, 72px), and figure-lg 96px / clamp(56px, 7vw, 96px), 1.0, tabular): metrics.
- **Mono** (500, stage 22px, reader 18px, wdth 87.5): descriptors, tokens, code, ZIPs and IDs. Descriptor cells run 64 / 40 / 24 px (hero / md / sm), never below 14 px.

### Named Rules
**The No Eyebrow Rule.** Nothing sits above a scene title: no act label, no kicker, no number. The act strip and the field colour say where you are.

**The Lowercase Rule.** Titles and display text are lowercase sentences. Proper nouns keep their capitals (Walmart, Qwen2.5, The Writer). Descriptors stay exactly as printed.

**The 14 px Floor.** Nothing renders below 14 px. The stage never scales below 0.8, and KaTeX scripts are clamped to at least 28 px base so subscripts clear the floor.

## Layout

- **Module:** 8 px. Spacing uses whole modules only (m1 8 through m16 128); 2, 3 and 4 px exist solely for rules and optical nudges.
- **Presenter stage:** a fixed 1600×900 box scaled uniformly from its centre and letterboxed in the act ground. A 56 px act strip sits on top; the scene fills the remaining 844 px with 48 px side padding, 32 px top, and a 64 px footer band holding provenance tags, the paper citation, key hints and a position counter. Primary dividers (act strip base, footer top, PhD edge) thicken to 3 px on stage.
- **Reader:** scenes stack in a scroll. A sticky 288 px act rail sits on the left at ≥1024 px and becomes a top strip below that. Scene padding is 16 px, rising to 48 px once the scene container reaches 720 px. The provenance tags and their one-line legend sit under the title, so synthetic and live labelling never depends on the footer.
- **Container queries:** every scene is a `scene` container with steps at 480, 720, 1024 and 1280 px, so one component lays out for the 1600 stage and a 390 px phone.
- **Descriptor field responsiveness:** under 560 px of width the 22 cells wrap into two rows of 11, the ZIP module drops to its own row, cell width caps at 32 px, and the attention leader lines give way to per-cell intensity bars.
- **PhD depth:** in presenter mode it is a right-side slide-over field (2 px ink edge, 3 px on stage, own scroll, 800 px wide, max 50%) so it never pushes the figure past the footer. In reader mode it expands inline below the figure under a 2 px rule.
- **Rhythm:** more space above a heading than below it; a dense figure is followed by a quiet one.

### Named Rules
**The No Card Rule.** Separation comes from fields, 2 px ink rules and whitespace. On the blue act and in the headline's honest note, data and notes sit as ruled bands directly on the field (a 2 px rule above, a label title, then content), never as boxed panels. Panels never nest.

## Elevation & Depth

The programme is flat. There are no shadows (Tailwind's shadow and drop-shadow scales are emptied), no blur, no glass, and no gradients except the 45° hatch. Depth is conveyed only by field layering and by edge weight.

Overlays (shortcut sheet, programme index, light-table overview, live-API panel, PhD layer) are full-height paper fields that slide in from the right along one axis (240 ms) with a 3 px ink left edge and a sticky ruled header. They trap focus but never float as centred modals.

### Named Rules
**The Flat Rule.** If something needs to look raised, give it a field colour or a heavier edge instead.

## Shapes

- Every rectangle has square corners (radius 0, enforced by the config). Form inputs and scrollbar thumbs are square too.
- Edges are 2 px ink by default; 3 px marks primary dividers on stage and overlay edges.
- Dashed 2 px muted edges mean pending, disabled or upcoming. Solid means present.
- Circles appear only inside pictograms, scatter dots, ring marks, and the centred dot that marks a space in a descriptor cell.

### Pictogram grammar
- **Grid:** a 96-unit viewBox, a 12×12 grid of 8-unit modules; centre-lines sit on modules 1–11.
- **Stroke:** 8 units, `currentColor`, round caps and joins. Smallest size 24 px (a 2 px stroke).
- **Geometry:** straight strokes at 0°, 45° or 90° only, endpoints on grid intersections; arcs with whole-module radii. A dev validator checks both.
- **Mass:** at most one filled mass per glyph.
- **Sizes:** 24, 32, 48, 96 and a ~280 px hero.
- **Assembly:** paths carry `pathLength="1"` and an order; they draw at 120 ms each on a 160 ms step, with dots popping in.
- **Vocabulary:** models (writer, translator, matcher, llm, rules, esd, rerank), concepts (receipt, pos, zip, gate, notebook, check, cross and others), and merchant categories. The retail glyph is a shopping bag whose handle runs into the body.

### Named Rules
**The Shape Carries Meaning Rule.** Pass and fail, provenance and model variants always differ in shape or pattern as well as colour.

## Components

### Buttons
Square, confident, label-type.
- **Shape:** square (0), 56 px tall, 2 px edge.
- **Primary:** ink field, paper label text, 24 px side padding. Hover shifts field and edge to writer-ink (in theatre, to the writer orange field with navy text).
- **Secondary:** paper field, 2 px ink edge, 22 px side padding. Hover fills sage with navy text.
- **Disabled:** dashed muted edge, muted text, `cursor: not-allowed`.
- **Focus:** 3 px ink outline at 3 px offset (white on the blue act, because ink is white there).
- **On the blue act** both variants flip by themselves through the field-local ink and paper.

### Segmented control
Square modules sharing their 2 px edges (each overlaps the previous by 2 px), 48 px minimum height. Active is ink-filled, idle is paper with a sage hover, disabled is dashed. A real radio group with roving tabindex and arrow keys. Used for the plain/phd depth toggle in reader mode, preset pickers and layer/head pickers.

### Key hint
A 32 px square label-type key cap with a 2 px ink edge, followed by its action word in narrow semibold (`[→] next`). Lives in the footer band and overlay headers.

### Provenance tag
A label-type module, 4 px × 12 px padding, whose shape encodes provenance: paper = outlined; live demo = solid ink; extension = cyan field with ink edge; synthetic = outlined with a 16 px hatch swatch; pending = dashed muted edge. Tags sit beside the figure they qualify, in the footer band on stage, or with the one-line legend under the title in reader mode. Never above a title.

### Mark (pass / fail)
A square module 16 px larger than its glyph: pass is an ink field with the check pictogram; fail is a fail-coral field with the cross pictogram in navy.

### Model mark
A 32 / 48 / 64 px field module in the model's colour holding its pictogram (navy glyph on light fields, white on electric blue), followed by the short name and a narrow muted line with family and parameter count read from data. Idle and zero-shot are outlined; few-shot is a hatch with the glyph on a paper inset.

### Empty module
A dashed 2 px muted edge around the exact slot the data would fill (min 96 px tall, 16 px padding), with a label naming what is missing and a body line saying why. It never shifts the layout.

### Navigation
- **Act strip:** six modules (0–5), each a 96 × 56 px cell with its number and act pictogram, edges overlapping by 2 px, under a 2 px (stage 3 px) ink rule. Current = ink field with paper text; done = outlined with sage hover; upcoming = dashed muted. The current act uses ink fill, not its act colour. On the right, the act name and state chips (core only, theatre).
- **Act rail (reader):** the same states stacked in a 288 px sticky column with the current act's scene list.

### Descriptor field (signature)
Up to 22 equal cells, one per character, in a 2 px ink frame with 2 px ink rules between cells; a separate 6-cell ZIP module (zip pictogram + 5 digits) sits alongside. Hero cells are 42 × 80 px at 64 px mono. Cell state shows by mark as well as colour: noise = silver hatch with muted glyph; stem = model field with navy (white on llm) glyph; hash/ID = dotted underline; idle = plain; space = centred muted dot. Overflow past 22 shows a hatched cap and a "truncated at 22" label. A per-cell intensity draws a bottom bar on the one ramp.

### The Assembly (signature interaction)
Noise cells drop to the hatch, stem cells fill with the model colour, attention leader lines route from cells to output tokens, generated tokens set one by one in their real form (mistakes included), the directory line snaps to the matched merchant, the merchant pictogram draws itself, and a pass or fail mark locks. Leader lines run only at 0°, 45° and 90°, each link owning one dedicated horizontal lane so no two runs share a track; their stroke weight follows the one ramp. Reduced motion jumps to the final state.

### Charts
Flat bars on the module grid: label column, field + 2 px ink edge, direct value. Solid, outline and hatch patterns encode model variants; the model name is always written beside the bar. No gridlines, no chart frame, no legend boxes. Log scales say "log scale"; the 100 ms SLA is a fail-coloured tick with a written label.

### Motion
One easing (`cubic-bezier(.2, 0, 0, 1)`) and four durations: 160 ms state changes, 240 ms slide-ins, 420 ms larger moves, 480 ms field wipe. Scene changes glide up 14 px over 320 ms. All of it collapses to 0 ms under reduced motion.

### Browser surfaces
Selection is a writer-orange field with navy text; caret is writer-ink (white on blue, orange in theatre); scrollbars are 8 px square muted thumbs; links are inherited ink with a 2 px underline at 4 px offset that turns writer-ink on hover.

## Do's and Don'ts

### Do:
- **Do** read every colour through the field-local `--paper` / `--ink` / `--ink-muted` and mark coloured regions with `data-field`, so components ink correctly on paper, sage, cyan and blue.
- **Do** use the ink variant (writer-ink, translator-ink, matcher-ink, llm-ink, baseline-ink, fail-ink) whenever text takes a model's colour.
- **Do** draw LLM bars with `--llm-fill` so they turn white on the blue act.
- **Do** give every number a provenance tag, and reserve the slot for missing data with an empty dashed module.
- **Do** keep spacing on whole 8 px modules and every edge at 2 px (3 px for stage dividers and overlay edges).
- **Do** set titles lowercase in Archivo 600 and labels as narrow caps at wdth 75.
- **Do** place data on the blue act as ruled bands directly on the field.
- **Do** show comparisons as editions: the same frame repeated for each model or noise level.

### Don't:
- **Don't** use rounded corners, shadows, glass, glow, blur or gradients; the 45° hatch is the only pattern.
- **Don't** put any label, number or kicker above a scene title.
- **Don't** use colour as the only signal; pass/fail, provenance and model variants differ in shape or pattern too.
- **Don't** set text in the raw deck colours on paper.
- **Don't** box data in paper panels on the blue act, and don't nest panels.
- **Don't** use card grids, metric-hero templates or icon-plus-heading-plus-text tiles.
- **Don't** use emoji or Unicode symbols as icons; every glyph is an authored pictogram. Arrows appear only as key-cap legends or as inline "maps to" text.
- **Don't** use monospace for anything except descriptors, tokens, code and IDs.
- **Don't** render anything below 14 px.
