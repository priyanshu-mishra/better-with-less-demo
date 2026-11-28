# Better with Less Studio

An interactive, honest replication demo of

> **Better with Less: Small Proprietary Models Surpass Large Language Models in Financial Transaction Understanding**
> Wanying Ding, Savinay Narendra, Xiran Shi, Adwait Ratnaparkhi, Chengrui Yang, Nikoo Sabzevar, Ziyan Yin (JPMorgan Chase & Co.)
> arXiv:2509.25803v1, 2025

The paper shows that three tiny specialised Transformers can turn messy card-transaction descriptors
(for example `GOOGLE * BLMGRB 71X`, which is Bloomberg Terminal) into a merchant identity about as well as an
8-billion-parameter language model, thousands of times smaller and inside a 100 ms production budget.

This repository trains small versions of those models for real, measures them on our own synthetic data, compares
them head to head with a small general LLM, and presents all of it as a 17-scene web programme built to be driven
live from a classroom projector and explored afterwards on a laptop or phone.

**Saurabh Patil · Priyanshu Mishra · Devesh Thavalam · Anshit Kumar · Neural Networks Nov 2026**

**Live demo:** `https://<your-github-username>.github.io/<repo-name>/`

The site is fully static. It runs from `shared/precomputed_traces.json` (real model outputs recorded ahead of time),
so it works offline and on GitHub Pages. If you also run the API locally (below), the live panel can read receipts you
type in.

## Presenter keyboard controls

Open the site with `?present` (or press `P`) for the 1600 x 900 presenter stage. The default view is a scrolling reader.

| Key | Action |
|---|---|
| `→` / `Space` / `PgDn` | next step, then next scene |
| `←` / `Shift+Space` / `PgUp` | previous step, then previous scene |
| `Shift+→` / `Shift+←` | next or previous scene |
| `Home` / `End` | first or last scene |
| `0`–`5` | first scene of that act |
| `G` | overview of every scene |
| `S` | core scenes only, on or off |
| `D` | depth: plain English or PhD math and systems |
| `T` | theme: light or theatre (dark room) |
| `F` | fullscreen |
| `P` | presenter stage or reader |
| `B` / `W` | black or white screen (any key returns) |
| `L` | live engine panel |
| `N` | presenter notes window (second screen; also `?notes`) |
| `I` | programme index (glossary) |
| `?` or `/` | shortcut sheet |
| `Esc` | close the open panel |

Scene-specific keys (for example `1`–`4` to vote in the quiz) are listed in each scene footer. Deep links use
`#/<scene-id>/<step>`.

## Our measured results

Measured on our synthetic benchmark (`--difficulty realistic`, 5,000-merchant registry), on an Apple M4 Pro. Source:
`artifacts/results/eval_metrics.json`. These are **our** numbers and are never mixed with the paper's.

- **Raw** is accuracy on the hard "Rawcleansed" split, the descriptors the legacy rules and string distance cannot read.
- **WA** is weighted accuracy over all splits.
- **p50** is median inference latency per receipt.

| Model | Params | Raw | WA | p50 |
|---|---:|---:|---:|---:|
| The Writer (decoder-only) | 1.72M | 78.0% | 94.1% | 43.8 ms |
| The Translator (encoder-decoder) | 1.53M | 84.0% | 96.0% | 39.3 ms |
| The Matcher (encoder-only) | 11.07M | 26.0% | 72.0% | 2.4 ms |
| BM25 → tiny cross-encoder (extension) | 1.46M | 65.0% | 90.9% | 1.9 ms |
| ESD (string distance) | 0.01M | 5.3% | 69.6% | 0.08 ms |
| Rules (regex engine) | 0 | 0.0% | 55.7% | 0.02 ms |
| Qwen2.5-0.5B, zero-shot | 494M | 51.0% | 83.5% | 75.0 ms |
| Qwen2.5-0.5B, few-shot (6) | 494M | 58.3% | 87.4% | 103.3 ms |
| Qwen2.5-0.5B + LoRA | 494M | 85.7% | 95.8% | 56.2 ms |

**An honest note.** The LoRA-fine-tuned Qwen2.5-0.5B edges ahead of our 1.72M Writer on accuracy (85.7% against 78.0%
Raw, 95.8% against 94.1% WA), at about 290 times the parameters. Untuned, the same LLM loses clearly. On our data the
Translator, not the Writer, is the most accurate specialist, the opposite of the paper's ordering; the demo says so
on screen. The accuracy gap is real but modest, and the cost, latency and control gap is large, which is the paper's
argument. Four quiz receipts are a demo, not an evaluation.

## Reproduce

Requires Python 3.12 (with [uv](https://github.com/astral-sh/uv)) and Node 20 or newer.

```bash
make setup           # create .venv and install the Python package
make setup-llm       # (optional) add the LLM extras for the Qwen baseline
make setup-web       # npm install in apps/web

make train-lecture   # fast mode: 5,000 merchants, minutes on a laptop (make train-full for the long run)
make eval-llm        # Qwen2.5-0.5B zero-shot, few-shot and LoRA baseline
make export-traces   # write shared/precomputed_traces.json (the static bundle the site reads)

make serve-api       # FastAPI inference service on http://localhost:8000 (optional live panel)
make serve-web       # web app on http://localhost:5173
make test            # pytest: ml/tests and services/inference/tests
make build-web       # typecheck and production build of the web app
```

No GPU at hand? Open `notebooks/colab_train_and_eval.ipynb` in Google Colab (a free T4 is enough). It regenerates the
data, trains the models, evaluates and writes the trace bundle. The site's notebook scene links to it.

The browser can call the local API from the deployed GitHub Pages site: the service answers the Private Network Access
preflight (`Access-Control-Allow-Private-Network`) that Chromium sends for `https` to `http://localhost` requests.

### Deploying to GitHub Pages

`.github/workflows/deploy-pages.yml` builds `apps/web` and publishes it on every push to `main`. In the repository
settings, set Pages to use "GitHub Actions". The build sets `VITE_REPO_URL` from the repository so the notebook scene's
Colab and repository buttons work; for a local build set it yourself, for example
`VITE_REPO_URL=https://github.com/<user>/<repo> npm run build`. The build uses a relative base and hash routing, so it
works under any repository name.

## Repository layout

```
apps/web/            React + Vite + Tailwind web app (the 17-scene programme, presenter stage and reader)
ml/                  data generator, tokenizers, the three Transformers, retrieval, training, evaluation, trace export
services/inference/  FastAPI service for the optional live engine
shared/              paper_data.json (verified paper numbers), precomputed_traces.json (static bundle the site reads)
artifacts/           manifest and evaluation results (trained weights are git-ignored; recreate with make train-lecture)
notebooks/           Colab notebook that reproduces everything
claude_handoff/      engineering notes: data contract, results log, design rounds
PRODUCT.md           product brief and brand commitments
DESIGN.md            the visual system ("The Programme")
```

## Data disclaimer

Real JPMorgan descriptors are confidential and were not available to us. **All training and evaluation data in this
repository is synthetic**: a 5,000-merchant registry and a point-of-sale noise engine we wrote to imitate the paper's
three noise sources. Our numbers are therefore not comparable one for one with the paper's, and the web app labels the
difference everywhere. The paper's own examples are reproduced as published; the paper's headline figures (for example
the authors' estimate of $13.2M per year in savings) are theirs, not ours.

## Provenance legend

Every number on screen carries one of these tags, so paper figures, our measurements and our additions are never confused.

| Tag | Meaning |
|---|---|
| `PAPER` | a figure or claim taken from the paper (Ding et al. 2025, arXiv:2509.25803v1) |
| `LIVE DEMO` | computed by our own trained models, from recorded traces or the live engine |
| `EXTENSION` | something the paper did not do and we added (for example the BM25 + cross-encoder baseline) |
| `SYNTHETIC` | produced from our synthetic registry and noise engine, not real bank data |
| `PENDING` | not available in this build (for example the notebook links before a repository URL is set) |
