# Gemini handoff — finish the v3 "The Programme" demo redesign

Project root: `/Users/priyanshum/Desktop/FSFM/NLP/course_files_export/Presentation/better_with_less_studio`

## 1. What is DONE (do not redo)
- **ML (complete, tested):** Writer/Translator/Matcher, BM25→cross-encoder, ESD, rules, and the small-LLM baseline (Qwen2.5-0.5B zero-shot / few-shot / LoRA) are trained and evaluated. `make test` passes 42/42. All results are exported to `shared/precomputed_traces.json` (schema 3). The quiz strings already match the deck exactly (`GOOGLE * BLMGRB 71X`, `AUTO DBT NFLX * 8Q7N`). Do NOT retrain or re-export unless something is broken.
- **Design decided:** `PRODUCT.md` (product truth), `DESIGN.md` (tokens, type, grid, pictogram grammar — binding), and `.impeccable/surfaces/apps-web-src-app-tsx.md` (direction contract). The chosen direction is "The Programme": an Otl Aicher–style pictogram programme in the deck's colours.
- **Foundation (complete):** in `apps/web/src/`, `stage/` (presenter runtime and keys), `data/` (typed data layer), `design/` (primitives), `design/pictograms` (41 glyphs), `design/charts` and `design/assembly` (the signature animation). The scene registry has 17 scenes. The old UI is in `src/_legacy/` (excluded from tsconfig). `npm run typecheck` is clean.
- **Deploy prep:** `.github/workflows/deploy-pages.yml`, `.gitignore`, and `base: './'` in `vite.config.ts`.

## 2. What REMAINS
Scene status when Claude stopped (line counts, roughly):

| Act dir | Scenes | Status |
|---|---|---|
| `scenes/act0-open` | open | partial (~120 lines); finish and verify |
| `scenes/act1-paper` | problem, architectures, headline | stubs; build |
| `scenes/act2-replication` | build, xray, scoreboard | stubs; build |
| `scenes/act3-showdown` | showdown | substantial (~480 lines with derive.ts); finish and verify |
| `scenes/act4-extensions` | quiz, attention, trie, rerank | stubs; build |
| `scenes/act4-lab` | embedding, stress, gate | partial (~190 lines); finish |
| `scenes/act5-reproduce` | notebook, limits | stubs; build (plus `apps/web/scripts/extract-notebook.mjs` → `src/data/notebook.generated.json`) |

Then: integration (§4 of `build_spec.md`), the finish/polish pass, final verification, and the GitHub push commands.

## 3. Binding documents (read before editing)
1. `claude_handoff/v3/build_spec.md`: §1 contracts, §3 per-scene briefs W1–W5 (each is a full spec), §4 integration, §5 finish.
2. `claude_handoff/v3/foundation_notes.md`: the APIs that actually landed. Where it differs from the spec, it wins.
3. `DESIGN.md`, `PRODUCT.md`, `.impeccable/surfaces/apps-web-src-app-tsx.md`.
4. `claude_handoff/05_V2_RESULTS.md` (all measured numbers) and `claude_handoff/04_V2_DATA_CONTRACT.md` §7 (LLM fields).
5. `claude_handoff/v3/digest_deck_notebook.md` (the 33-slide deck and notebook digest).
6. The craft floor: `/Users/priyanshum/.claude/plugins/cache/impeccable/impeccable/4.8.0/skills/impeccable/reference/craft-floor.md`.

## 4. Non-negotiable rules
- **Numbers:** every number on screen comes from `shared/paper_data.json`, `shared/precomputed_traces.json` or `paper_extracted.txt`. Never invent one. Tag each with `[PAPER]`, `[LIVE DEMO]` or `[EXTENSION]`.
- **Correctness:** compute it only with `isCorrect` / `tally` from `@/data`.
- **Names:** The Writer (Decoder-Only), The Translator (Encoder-Decoder), The Matcher (Encoder-Only).
- **Credits:** "Saurabh Patil · Priyanshu Mishra · Devesh Thavalam · Anshit Kumar · Neural Networks Nov 2026". Paper authors exactly: Wanying Ding, Savinay Narendra, Xiran Shi, Adwait Ratnaparkhi, Chengrui Yang, Nikoo Sabzevar, Ziyan Yin.
- **Showdown framing (honest):**
  - Untuned LLMs lose (Raw .510 / .583 vs the Writer's .780).
  - LoRA edges ahead (Raw .857, WA .958) at about 290× the parameters, and only 24% of its outputs match exactly before the snap. This mirrors the paper: Llama-3-8B scored 72.89% vs the Writer's 72.07%.
  - Our latency gap (56 vs 44 ms) is small compared with the paper's (735 vs 95 ms), because we ran a 0.5B model on one Mac at batch size 1.
- **Paper wording:** say "one in five arrives raw", not "can't be read".
- **Scene files:** each scene is the default export of `scenes/<actdir>/<CapitalisedId>.tsx`. Keep those filenames, and do not edit `scenes/registry.ts`.
- **Static first:** the static build must work fully offline (GitHub Pages). The live API is optional.
- **Accessibility:** nothing smaller than 14 px on the projector; light and theatre (dark) themes; reduced motion renders the final state.

## 5. Environment
- **Node:** `source "$HOME/.nvm/nvm.sh"`, then `cd apps/web`.
- **Dev server:** `npx vite --port 5173`. Presenter view: `http://localhost:5173/?present#/<sceneId>/<step>`. Glyph, chart and assembly gallery (dev only): `#/__glyphs`.
- **Python:** `.venv/bin/python`. Tests: `make test`. API: `make serve-api` (:8000).
- **Checks:** `npm run typecheck && npm run build` must pass.

## 6. Finish checklist
1. Build every remaining scene per its W-brief. Step through every step at 1600×900 in presenter mode (light and theatre), and in reader mode at 1440 and 390 wide.
2. Integration per build_spec §4:
   - Delete `src/_legacy/` and the unused old dependencies.
   - Exclude the dev gallery from production.
   - Add FastAPI `Access-Control-Allow-Private-Network: true` middleware plus a pytest in `services/inference`.
   - Fix any leftover `71XA` / `8Q7NA` mentions in docs.
3. Run the detector: `/Users/priyanshum/.claude/plugins/cache/impeccable/impeccable/4.8.0/skills/impeccable/scripts/impeccable detect --json apps/web/src`, and fix its findings.
4. Run `make test`, `npm run typecheck` and `npm run build`. Then `npx vite preview` and check that the built site works with the API stopped.
5. Update `claude_handoff/05_V2_RESULTS.md` with a v3 status section.

## 7. GitHub (the user runs these; the agent must NOT push or add itself as co-author)
No `Co-Authored-By` lines, no bot attribution. Give the user these commands:
```bash
cd /Users/priyanshum/Desktop/FSFM/NLP/course_files_export/Presentation/better_with_less_studio
git init -b main
git add .
git commit -m "Better with Less: interactive demo of Ding et al. 2025"
gh repo create better-with-less-demo --public --source=. --remote=origin --push
gh api -X POST repos/{owner}/better-with-less-demo/pages -f build_type=workflow
```
The Pages workflow then deploys `apps/web/dist` to `https://<user>.github.io/better-with-less-demo/`.
