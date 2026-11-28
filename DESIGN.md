---
name: Better with Less Studio — The Programme
description: An Aicher-style pictogram identity programme for a working replication of "Better with Less" (Ding et al., 2025). Flat deck-colour fields, navy ink, one modular grid.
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
    lineHeight: 1.06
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
    lineHeight: 1.33
    letterSpacing: "0em"
  body:
    fontFamily: "Archivo Variable, Archivo, Arial, sans-serif"
    fontSize: "24px"
    fontWeight: 400
    lineHeight: 1.42
    letterSpacing: "0em"
  label:
    fontFamily: "Archivo Variable, Archivo, Arial, sans-serif"
    fontSize: "18px"
    fontWeight: 600
    lineHeight: 1.33
    letterSpacing: "0.04em"
  figure:
    fontFamily: "Archivo Variable, Archivo, Arial, sans-serif"
    fontSize: "72px"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "-0.01em"
  mono-cell:
    fontFamily: "Martian Mono Variable, Martian Mono, ui-monospace, monospace"
    fontSize: "64px"
    fontWeight: 500
    lineHeight: 1
    letterSpacing: "0em"
  mono:
    fontFamily: "Martian Mono Variable, Martian Mono, ui-monospace, monospace"
    fontSize: "22px"
    fontWeight: 500
    lineHeight: 1.45
    letterSpacing: "0em"
rounded:
  none: "0px"
spacing:
  m1: "8px"
  m2: "16px"
  m3: "24px"
  m4: "32px"
  m6: "48px"
  m8: "64px"
  m12: "96px"
  m16: "128px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "16px 24px"
    height: "56px"
  button-primary-hover:
    backgroundColor: "{colors.writer-ink}"
    textColor: "{colors.paper}"
  button-secondary:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "14px 22px"
    height: "56px"
  segmented-option-active:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "12px 20px"
  segmented-option-idle:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "12px 20px"
  descriptor-cell:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.mono-cell}"
    rounded: "{rounded.none}"
    width: "56px"
    height: "80px"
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
    backgroundColor: "{colors.field-cyan}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "4px 12px"
  model-mark-writer:
    backgroundColor: "{colors.writer}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    height: "48px"
---
<!-- SEED: established with the user before implementation (direction round, 2026-11-27, "The Programme", seed:28e6e02bf00c186d). Re-run /impeccable document after the build so the finish documenter can capture the shipped tokens and components and write the .impeccable/design.json sidecar. -->

# Design System: Better with Less Studio — The Programme

## Overview

**Creative North Star: "The Programme"**

The app is a single identity programme in the tradition of Otl Aicher's systems for Munich '72 and Lufthansa. It uses one modular grid, flat colour fields, navy ink, lowercase grotesque type, and a set of authored pictograms. The method matches the product's mechanism. A city reduces a thousand shops to a handful of signs. Our three tiny models reduce `GOOGLE * BLMGRB 71X` to "Bloomberg Terminal". The page shows mess being resolved into canonical form on a grid.

The programme continues the group's 33-slide deck:
- Its palette is the deck's own eight colours, each used as a flat field.
- Its ink is the deck's navy.
- Its pictograms develop the deck cover's line drawing (POS terminal → orange cube → merchant icons) into a full system.

The app runs as a presenter-led stage on a projector and as a scroll page for people revisiting it later. Both layouts use the same scenes and the same system.

**Key Characteristics:**
- One 8 px module. Everything snaps to whole modules. Corners are square everywhere.
- Deck colours are only ever fields. Navy is the ink.
- Each model owns one colour and one pictogram, everywhere.
- Fill means active. Outline means idle.
- One navy intensity ramp carries every continuous quantity.
- Absent data shows as an empty dashed module, never as a spinner or a hidden row.
- Every number carries its provenance: paper, live demo, extension, or synthetic.

## Colors

The strategy is a full palette of named roles, plus one drenched act. Colour is a field and navy is the ink. All text pairings below have been checked for contrast.

### Primary
- **Ink Navy** (`#002D49`): all text, rules, and pictogram strokes on light fields. It is 14.3:1 on paper, 10.9:1 on sage, 12.4:1 on cyan, 5.6:1 on orange, 8.0:1 on olive, and 4.9:1 on lavender.
- **Paper** (`#FFFFFF`): the default ground (light/projector).

### Model colours (fields, with a text-safe ink for each)
| Model | Field | Ink for text |
|---|---|---|
| The Writer (Decoder-Only, production winner) | Writer Orange `#FE7C3E` | `#943A0B` (7.3:1 on paper, 5.6:1 on sage) |
| The Translator (Encoder-Decoder) | Translator Lavender `#AC84EA` | `#5B34A8` (8.4:1) |
| The Matcher (Encoder-Only) | Matcher Olive `#C0C952` | `#5A5F0C` (6.8:1) |
| General LLMs (Llama-3 8B, Flan-T5, SBERT, Qwen2.5-0.5B) | Electric Blue `#002EFF` | `#002EFF` (7.4:1 on paper) |
| BM25 → Tiny Cross-Encoder `[EXTENSION]` | Cyan `#A0FFFF` | navy |
| Rules, ESD baselines | Silver `#B9C4CA` | `#4F5D66` |

Qwen variants share Electric Blue and are told apart by pattern, never by hue:
- zero-shot = outlined field
- few-shot = 45° hatch
- LoRA = solid field

### Act fields
Each act is identified by its field colour and its act-strip module.

| Act | Field |
|---|---|
| 0 Open | Paper |
| 1 The paper | Paper |
| 2 Our replication | Sage `#D8E4D6` |
| 3 Specialist vs generalist | Electric Blue `#002EFF`, drenched, white ink |
| 4 Beyond the paper | Cyan `#A0FFFF` |
| 5 Reproduce it | Paper |

On the blue act, data sits in paper panels set into the field. Text set directly on the blue uses white (7.4:1), sage (5.6:1) or cyan (6.4:1) only.

### Status
- **Fail field** `#EE4E68` with **fail ink** `#A3242F` (7.4:1 on paper, 5.6:1 on sage). Always paired with the cross pictogram.
- **Pass** is an ink-filled module carrying the check pictogram. Pass and fail always differ in shape as well as colour.

### Neutral
- **Ink Muted** `#4F5D66`: secondary text only. It is 6.8:1 on paper, 5.2:1 on sage and 5.9:1 on cyan.

### Theatre (dark-room) variant
| Role | Value |
|---|---|
| Ground | `#002D49` |
| Ink | `#F4F7F5` (13.2:1) |
| Muted | `#B7C7D1` (8.2:1) |
| LLM text | `#8CA4FF` (6.0:1) |
| Fail text | `#FF7A8E` (5.7:1) |

- Model fields keep their hues. All are ≥4.9:1 against the navy ground and can carry navy text inside them.
- Act fields shrink to a 16 px band under the act strip, except the drenched blue act, which stays blue.
- Light is the default. The scene is a half-lit lecture room right after a white-ground deck. Theatre is for a dark room.

### Named Rules
**The Field Rule.** Deck colours appear only as flat fields (bars, modules, act grounds), never as text on paper and never as thin lines. Text in a model's colour uses that model's ink variant.

**The Edge Rule.** Any field on paper with less than 3:1 contrast gets a 2 px ink edge. This covers orange, lavender, olive, sage, cyan and silver.

**The One Ramp Rule.** Every continuous quantity is drawn on one navy ramp of stroke weight or fill density (8 steps, 12% to 100% ink). This covers attention, token probability, confidence, gate thresholds and embedding distance. No rainbow and no second hue.

## Typography

**Display and text font:** Archivo Variable (`@fontsource-variable/archivo`, wght 100–900, wdth 62–125). It is a neo-grotesque in the Univers lineage and replaces the deck's Arial. Arial remains the fallback.

**Data font:** Martian Mono Variable (`@fontsource-variable/martian-mono`, wdth 75–112.5), set at wdth 87.5. It is used only for descriptors, tokens, code, ZIPs and IDs. Mono is never used as a "technical" costume.

**Character:** headlines are set lowercase, Aicher-style, in a sober weight of 600. Labels are narrow caps (wdth 75). All numbers use `font-variant-numeric: tabular-nums`.

### Hierarchy

Stage px refer to the 1600×900 presenter stage. Reader mode uses the clamp values.

| Role | Stage | Reader | Weight / width | Use |
|---|---|---|---|---|
| display | 96/96 | clamp(48px, 6vw, 96px) | 600, wdth 100, lowercase | the open scene only |
| title | 64/68 | clamp(36px, 4.2vw, 64px) | 600, lowercase | scene title, which is the scene's one idea |
| heading | 40/46 | clamp(28px, 2.8vw, 40px) | 600 | figure headings |
| lead | 30/40 | 22–26px | 400 | the one-sentence takeaway |
| body | 24/34 | 19/30 | 400 | max 65ch |
| label | 18/24 | 14/20 minimum | 600, wdth 75, caps, +0.04em | axis, legend, tag |
| figure | 48–96 | — | 600, tabular | metrics |
| mono-cell | 64 (hero) / 40 / 24 | — | Martian Mono 500, wdth 87.5 | descriptor cells |

The presenter stage is never scaled below 0.8 (1280 px wide), so an 18 px stage label never renders below 14.4 px. Narrower windows switch to reader mode.

### Named Rules
**The No Eyebrow Rule.** Nothing sits above a scene title: no act label, no kicker, no number. The act strip and the field colour say which act you are in.

**The Lowercase Rule.** Titles and display text are lowercase sentences. Proper nouns keep their capitals (Walmart, Qwen2.5, The Writer). Descriptors stay exactly as printed.

## Layout

- **Module:** 8 px. Spacing steps are m1 8, m2 16, m3 24, m4 32, m6 48, m8 64, m12 96, m16 128. Nothing is placed on fractions of a module.
- **Stage (presenter):** a fixed 1600×900 box, scaled uniformly to fit the viewport (×0.9 at 1440×900, ×1.2 at 1920×1080). It is letterboxed in the ground colour.
- **Stage grid:** 12 columns of 96 px, 32 px gutters, 48 px side margins (total 1504 px content).
- **Stage bands:**
  - act strip: 56 px at the top
  - footer band: 64 px at the bottom, holding provenance, citation and key hints
  - content area: 780 px between them, with 48 px padding
- **Reader:** the same scenes stack in a scroll, each at least one viewport tall.
  - A sticky act rail sits on the left at ≥1024 px, and becomes a top strip below that.
  - Scenes use container queries, so one component lays out for the 1600 stage and for a 390 px phone.
- **Rhythm:** more space above a heading than below it. A dense figure is followed by a quiet one.
- **No cards.** Separation comes from fields, 2 px ink rules and whitespace. Panels are flat signage fields with no radius or shadow, and panels never nest.

## Elevation & Depth

The programme is flat: no shadows, no blur, no glass, and no gradients except the 45° hatch pattern. Depth comes only from field layering.

Overlays (light-table overview, shortcut sheet, programme index, live-API panel) are full-height fields that slide in along one axis, with a 2 px ink edge. They are not floating modals.

### Named Rules
**The Flat Rule.** If something needs to look raised, give it a field colour instead.

## Shapes

- All rectangles have square corners (radius 0).
- Circles appear only inside pictograms, scatter dots, and ring marks.
- Rules are 2 px ink (3 px in presenter mode for primary dividers).

### Pictogram grammar
- **Grid:** a 96-unit viewBox, which is a 12×12 grid of 8-unit modules. The live area is inset one module (80 units).
- **Stroke:** 8 units (one module), `currentColor` only, with round caps and round joins. At 24 px this renders as 2 px, which is the smallest allowed size.
- **Geometry:**
  - Straight strokes run only at 0°, 45° or 90°, and every endpoint sits on a grid intersection.
  - Arcs are quarter, half or full circles with whole-module radii, centred on grid points.
  - A rectangle's corner radius is 0 or exactly one module.
- **Mass:** at most one solid filled mass per glyph. Circles may overshoot by up to 2 units for optical balance.
- **Colour:** each glyph is drawn in one colour. An active glyph sits on its model or act field module; an idle glyph is drawn alone.
- **Sizes:** 24, 32, 48, 96, and 280 (hero). Never below 24 px.
- **Assembly:** every path carries `pathLength="1"` and a `data-order`. The assembly draws paths in order (120 ms each, 40 ms stagger).
- **Accessibility:** `role="img"` with an aria-label from the glyph's intent, or `aria-hidden` when the glyph is decorative next to a text label.
- **Banned:** sports figures, Olympic rings or emblems, rainbow stripes, and any loaded symbol. The programme borrows Aicher's method, not his 1972 iconography.

## Components

### Buttons
- **Primary:** ink field, paper label text, 56 px tall, square. Hover shifts the field to writer-ink. Focus shows a 3 px ink ring, offset 3 px.
- **Secondary:** paper field with a 2 px ink edge. Hover fills sage.
- **Disabled:** dashed edge, muted text, `cursor: not-allowed`.
- **On the blue act:** primary becomes a paper field with ink text; secondary becomes a white edge with white text.

### Segmented control and toggles
A row of square modules sharing their edges. The active option is ink-filled and the idle options are paper. Used for the depth toggle (Plain / PhD), preset pickers, and layer/head pickers.

### Key hint
A label-type key cap (2 px ink edge, square) followed by its action word, for example `[→] next`. It sits in the footer band.

### Provenance tag
A label-type module whose shape encodes provenance:

| Tag | Appearance |
|---|---|
| paper | outlined (2 px ink edge, paper field) |
| live demo | solid ink field |
| extension | cyan field |
| synthetic data | 45° hatch |
| pending | dashed edge |

Tags sit beside the figure or number they qualify, or in the footer band for scene-level provenance. They never sit above a title.

### Descriptor field (signature)
- A row of up to 22 equal cells, one per character, separated by 2 px ink rules. A separate ZIP module of 5 cells sits alongside.
- Each cell has a state, shown by mark as well as colour:
  - noise: silver hatch, muted glyph
  - stem: model field, ink glyph
  - hash or receipt ID: dotted underline
  - idle: plain
- A per-cell intensity (0–1) drives an ink underline bar on the one ramp.
- Text is always the verbatim descriptor, with spaces shown as an empty cell carrying a centred dot.

### Model mark
A field module in the model's colour holding its pictogram, followed by the role name ("the writer"), the family ("decoder-only"), and the parameter count read from data. Active = filled field. Idle = outlined field.

### The Assembly (signature interaction)
When a model resolves a receipt, in sequence:
1. Noise cells drop to the hatch.
2. Stem cells fill with the model's colour.
3. Attention leader lines route on the grid (90°/45° only) from cells to output tokens. Their weight follows the one ramp, using real attention data when present.
4. Generated tokens set one at a time, in their real form, mistakes included.
5. A "directory" line snaps to the matched merchant.
6. The merchant pictogram draws itself.
7. A pass or fail module locks.

Timing is the real latency × 8, capped at 1.2 s. Under reduced motion it jumps to the final state.

### Empty module
A dashed 2 px muted edge around the exact slot the data would fill, with a label saying what is missing and why (for example "LoRA run pending" or "live engine offline"). Its size and position never shift the layout.

### Charts
- Flat bars on the module grid with a 2 px ink baseline.
- Ticks and values set in label and figure type.
- Model colour comes from field plus edge; the model name is always written beside the bar.
- Log scales are labelled "log scale". The 100 ms SLA appears as a fail-coloured tick plus a written label.
- No gridline clutter, no chart frame, and no legend boxes (labels are direct).

### Navigation
- **Act strip** (presenter): six 56 px modules numbered 0–5, each with its act pictogram. The current act is filled with its field colour (ink field for paper acts). Done acts are outlined; upcoming acts are dashed.
- **Act rail** (reader): the same modules stacked, with scene titles below the current act.
- **Light-table overview:** all scenes as small framed thumbnails on the grid. Core scenes have a solid edge and optional scenes a dashed edge.

### Browser surfaces
- Text selection: writer-orange field with ink text.
- Caret: writer-ink.
- Focus: 3 px square ink ring (white on blue).
- Scrollbar: 8 px square muted thumb.
- Links: ink with a 2 px underline at 4 px offset.

## Do's and Don'ts

### Do:
- Do give every number a provenance tag and read every measured value from `shared/precomputed_traces.json` or `shared/paper_data.json`.
- Do show real model outputs, including the wrong ones ("google boomb" → Bloomberg Terminal; Q4 → Southwest Airlines ✕).
- Do keep The Writer / The Translator / The Matcher names, the credits line, and the seven paper authors exactly as in PRODUCT.md.
- Do render the slide-3 quiz exactly as on the deck: `WMT * NBR3341 AR`, `GOOGLE * BLMGRB 71X`, `AUTO DBT NFLX * 8Q7N`, `SWVC EXP 991 TX`.
- Do show comparisons as editions: the same frame repeated for each model or noise level.
- Do reserve the slot for missing data with an empty module.

### Don't:
- Don't use rounded corners, shadows, glass, glow, blur, or gradients (the hatch pattern is the only exception).
- Don't put any label, number or kicker above a heading.
- Don't use colour as the only signal. Pass and fail, provenance, and model variants all differ in shape or pattern as well.
- Don't set text in the raw deck colours on paper. Use the ink variants.
- Don't use card grids, metric-hero templates, or icon-plus-heading-plus-text tiles.
- Don't use emoji or Unicode symbols as icons. Every glyph is an authored pictogram.
- Don't reference sports, Olympic emblems or 1972 nostalgia. Borrow the method, not the costume.
- Don't use monospace for anything except descriptors, tokens, code and IDs.
