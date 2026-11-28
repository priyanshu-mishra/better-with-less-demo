---
version: 1
slug: "apps-web-src-app-tsx"
primary_target: "apps/web/src/App.tsx"
related_targets: ["apps/web/src/main.tsx","apps/web/index.html"]
---

# Surface brief: Better with Less Studio web app (apps/web)

## Scope and mode
Whole web app (apps/web/src, entry App.tsx). Mode: **Experience**. The working models are the artifact and lead from the first viewport. The same scene list runs in two layouts: presenter (keyboard-stepped 1600×900 stage on a projector) and reader (scroll, GitHub Pages self-serve).

## Audience, job, proof, constraints
- Audience: classmates who have not read the paper, 10 m from a projector, right after the 33-slide deck. Later, the same people on laptops.
- Job: understand the problem, the three architectures, and why small wins, then see our trained models do it.
- Proof: only real traces and evals from `shared/precomputed_traces.json` (schema v3) and `shared/paper_data.json`, every number tagged PAPER / LIVE DEMO / EXTENSION, with synthetic data labelled as such.
- Constraints: static-first (GitHub Pages, Vite base `./`, hash routing), nothing under 14 px rendered, keyboard-drivable, reduced motion respected, colour never the only signal.
- Quiz strings follow the deck exactly (Q2 `GOOGLE * BLMGRB 71X`, Q3 `AUTO DBT NFLX * 8Q7N`).

## Chosen direction and memorable moment
**The Programme**: an Aicher-style pictogram identity programme. Memorable moment: "The Assembly". The quiz receipt `GOOGLE * BLMGRB 71X` sits in a 22-cell field. The real Writer output sets token by token, snaps to the directory, and its pictogram draws itself, timed to the measured latency. The honest tally that follows includes the misses.

## Unresolved decisions
- LoRA small-LLM row may arrive late. Its slot renders as a pending empty module.
- Presenter-notes second window (BroadcastChannel) is a stretch for integration.
- Old LectureDeck module is dropped; the real deck is shown first.

## Direction contract
THESIS: Mess resolves into canonical form on one grid. The whole app is a single identity programme of modular grid, flat deck-colour fields, navy ink and authored pictograms. It refuses the dark ML dashboard with glowing nodes and metric cards, and the Distill-style serif editorial.

OWN-WORLD: White paper ground with navy `#002D49` ink. Deck colours are only ever fields: Writer orange `#FE7C3E`, Translator lavender `#AC84EA`, Matcher olive `#C0C952`, general LLMs electric blue `#002EFF`, extensions cyan `#A0FFFF`, live sage `#D8E4D6`. Everything snaps to an 8 px module with zero radii, no shadows and no gradients. Headlines are Archivo set lowercase. Descriptors are in Martian Mono. 12×12 pictograms with 45°/90° strokes. Fill = active, outline = idle. One navy intensity ramp. Pending data is an empty dashed module.

STORY: The visitor recognises the slide-3 quiz and watches our 1.72M Writer resolve it, misses included. They get the paper in one minute and see our replication beside the paper's numbers. They watch the specialist beat a 494M general LLM, try the extensions, and leave knowing how to rerun it all from one notebook.

FIRST VIEWPORT:
- Top: act index strip of six numbered colour modules with pictograms; the current act is filled.
- Centre-left: 22-cell descriptor field (64 px mono, about 62% wide) beside a ZIP module.
- Below the field: attention leader lines run on the grid to the generated tokens (Archivo 96 px), then the directory snap carrying a pass/fail mark module.
- Right: merchant pictogram assembling, about 280 px.
- Bottom-left: latency ruler with a 100 ms SLA tick.
- Bottom strip: takeaway, a provenance key, and an "→ begin" key hint as the primary action.

FORM: Otl Aicher pictogram identity programme, position 6 of 7 on the ordered list (assigned). seed:28e6e02bf00c186d

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
