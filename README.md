# Better with Less Studio

**Can a 1.7-million-parameter model read a raw bank receipt as well as a model thousands of times its size?
We trained the models ourselves to find out, then built a live, 17-scene web programme around the answer.**

**[Open the live demo](https://priyanshu-mishra.github.io/better-with-less-demo/)** ·
**[Presenter mode](https://priyanshu-mishra.github.io/better-with-less-demo/?present)** ·
[Run it in Colab](https://colab.research.google.com/github/priyanshu-mishra/better-with-less-demo/blob/main/notebooks/colab_train_and_eval.ipynb) ·
[Demo script](DEMO_SCRIPT.md)

[![The showdown scene: our small specialists against Qwen2.5-0.5B, with provenance tags on every number](docs/screenshots/present-showdown.webp)](https://priyanshu-mishra.github.io/better-with-less-demo/?present)

*Scene 8, "showdown", in presenter mode. Every number carries a provenance tag (LIVE DEMO, SYNTHETIC, PAPER).*

**Saurabh Patil · Priyanshu Mishra · Devesh Thavalam · Anshit Kumar · NLP Nov 2026**

This is a course project that replicates and presents:

> Wanying Ding, Savinay Narendra, Xiran Shi, Adwait Ratnaparkhi, Chengrui Yang, Nikoo Sabzevar, Ziyan Yin.
> [**"Better with Less: Small Proprietary Models Surpass Large Language Models in Financial Transaction Understanding"**](https://arxiv.org/abs/2509.25803).
> JPMorgan Chase & Co., arXiv:2509.25803v1 (2025).

**Data note, up front:** real JPMorgan descriptors are confidential. Everything we trained and measured here uses a
**synthetic** 5,000-merchant registry and a noise engine we wrote ourselves. Our numbers are not comparable one for
one with the paper's, and the demo labels the difference on every screen.

---

## The paper in 60 seconds

A card swipe arrives as a messy string, for example `GOOGLE * BLMGRB 71X` plus a ZIP code. A bank has to turn it into
a real merchant (here, Bloomberg Terminal) so it can show clean statements, spot fraud and offer rewards.

All figures in this section are **the paper's** (`shared/paper_data.json`):

- **Scale:** 50M+ transactions a day, a catalogue of 7.8M merchants, and a **100 ms** latency budget per transaction.
- **Legacy coverage:** about 1,131 hand-written regex rules cover the high-volume chains. The "Rawcleansed" split,
  the hard unmanaged transactions, carries 20% of the evaluation weight and the old pipeline resolved none of it.
- **Three small Transformers**, trained from scratch on the bank's own data, each reading the receipt differently
  (the names below are the ones used in our deck and demo):

| Deck name | Architecture | Paper size | What it does |
|---|---|---:|---|
| The Matcher | Encoder-only | 11.03M | Embeds the receipt and looks up the nearest merchant |
| The Writer | Decoder-only | 1.72M | Writes the merchant name letter by letter, then snaps it to the catalogue |
| The Translator | Encoder-decoder | 1.52M | Translates the noisy receipt into a clean name |

- **Headline result:** the 1.72M Writer scores **72.07%** weighted accuracy against **72.89%** for a fine-tuned
  Llama 3 (8B), at roughly 4,700 times fewer parameters. The Writer's inference time is 95.02 ms and meets the
  100 ms budget; the fine-tuned Llama 3 needs 735 ms and does not.
- **Business effect:** coverage rises from 80% to 94% of transactions, which the authors estimate at **$13.2M per
  year** in savings. That figure is theirs, not ours.

## What we built

A working replication, not a slideshow of the paper's tables.

- **The three specialists in PyTorch:** Matcher, Writer and Translator, each trained on our synthetic data.
- **Baselines:** a regex rules engine, an enhanced string-distance matcher (ESD), and one extension the paper
  did not run: ZIP-scoped **BM25 into a tiny cross-encoder** (1.46M parameters).
- **A small-LLM comparison:** Qwen2.5-0.5B-Instruct (494M parameters) zero-shot, few-shot (6 examples) and
  LoRA-fine-tuned. The paper compares against Llama 3 8B; we used a model that fits on a laptop.
- **Extensions on top of the paper:** attention X-ray, a ZIP-Trie constrained decoder, whole-name ZIP rescoring, an
  embedding-space view, a noise stress test and a dual safety gate ("when to say I don't know").
- **A static web programme** that replays real model outputs and optionally talks to a local inference API.

## Our results

Measured on our synthetic benchmark (`--difficulty realistic`, 5,000-merchant registry, seed 42, Apple M4 Pro),
300 test rows per split. Source: [`artifacts/results/eval_metrics.json`](artifacts/results/eval_metrics.json).
These are **our** numbers and are never mixed with the paper's.

- **Raw** is accuracy on the hard Rawcleansed split. **WA** is weighted accuracy over all four splits.
- **p50** is median latency per receipt, batch size 1, on that laptop.

| Model | Params | Raw | WA | p50 |
|---|---:|---:|---:|---:|
| The Translator (encoder-decoder) | 1.53M | 84.0% | 96.0% | 39.3 ms |
| The Writer (decoder-only) | 1.72M | 78.0% | 94.1% | 43.8 ms |
| The Matcher (encoder-only) | 11.07M | 26.0% | 72.0% | 2.4 ms |
| BM25 → tiny cross-encoder (extension) | 1.46M | 65.0% | 90.9% | 1.9 ms |
| ESD (string distance) | 0.01M | 5.3% | 69.6% | 0.08 ms |
| Rules (regex engine) | 0 | 0.0% | 55.7% | 0.02 ms |
| Qwen2.5-0.5B, zero-shot | 494M | 51.0% | 83.5% | 75.0 ms |
| Qwen2.5-0.5B, few-shot (6) | 494M | 58.3% | 87.4% | 103.3 ms |
| Qwen2.5-0.5B + LoRA | 494M | 85.7% | 95.8% | 56.2 ms |

**How to read this honestly**

- **A fine-tuned LLM edges ahead.** Qwen2.5-0.5B + LoRA beats our Writer on accuracy (85.7% vs 78.0% Raw, 95.8%
  vs 94.1% WA) at about **290 times the parameters**. This mirrors the paper's own ordering, where fine-tuned
  Llama 3 (72.89%) edges the Writer (72.07%). The paper's case is that the gap in accuracy is small and the gap in
  size, latency and cost is large.
- **Untuned LLMs lose.** Zero-shot (51.0% Raw) and few-shot (58.3%) Qwen trail the Writer, the Translator and
  the cross-encoder, and their scores lean heavily on the BM25 catalogue snap (see [limitations](#limitations)).
- **Our Translator beats our Writer on Rawcleansed (84.0% vs 78.0%).** In the paper the order is reversed
  (Writer 72% over Translator 66% on Rawcleansed). We show this on screen rather than hide it.
- **Error bars matter.** With 300 rows per split the standard error is roughly 2.5 points, so the Translator and
  LoRA-Qwen are statistically level, and small gaps should not be over-read.
- **Latency is not a like-for-like claim.** Our times are batch-1 on a laptop GPU; the paper's are on cloud machines.

## The demo tour

The site is a 17-scene programme in six acts. Core scenes are marked with `S` to skip the optional ones.

| Act | Scenes | What it shows |
|---|---|---|
| 0 Open | `open` | Our 1.72M Writer reads four quiz receipts live, misses included |
| 1 The paper | `problem`, `architectures`, `headline` | 50M swipes a day, three ways to read a receipt, the paper's headline |
| 2 Our replication | `build`, `xray`, `scoreboard` | The synthetic bank, one receipt through every reader, our numbers beside the paper's |
| 3 Showdown | `showdown` | Specialists against the 290-times-larger LLM, per receipt and in aggregate |
| 4 Beyond the paper | `quiz`, `attention`, `trie`, `rerank`, `embedding`, `stress`, `gate` | Rematch quiz, where the Writer looks, constrained decoding, the BM25 baseline, the embedding map, breaking it on purpose, the safety gate |
| 5 Reproduce | `notebook`, `limits` | The free-GPU notebook and what we can and cannot claim |

`trie`, `rerank`, `embedding` and `build` are optional ("not core") scenes.

### Presenter mode and reader mode

Open the site normally for **reader mode**, a scrolling page for exploring at your own pace on a laptop or phone.
Add `?present` (or press `P`) for **presenter mode**, a fixed 1600 x 900 stage built for a classroom projector.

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
| `N` | presenter notes window for a second screen (also `?notes`) |
| `I` | programme index (glossary) |
| `?` or `/` | shortcut sheet |
| `Esc` | close the open panel |

Scene-specific keys, such as `1`–`4` to vote in the quiz, are shown in each scene footer. Deep links use
`#/<scene-id>/<step>`. The full run sheet, speaker notes and Q&A bank are in [DEMO_SCRIPT.md](DEMO_SCRIPT.md).

| Presenter mode, a miss | Presenter mode, quiz | Reader mode on a phone |
|---|---|---|
| ![Q4 SWVC EXP 991 TX: the Writer rambles and lands on Southwest Airlines, the wrong answer](docs/screenshots/present-open-miss.webp) | ![The rematch quiz: all nine readers on one receipt, theatre theme](docs/screenshots/present-quiz.webp) | ![The opening scene at phone width](docs/screenshots/mobile.webp) |

## Quick start

### 1. Just look

Open <https://priyanshu-mishra.github.io/better-with-less-demo/>. The site is fully static and runs from
`shared/precomputed_traces.json`, real model outputs recorded ahead of time, so it also works offline once loaded.

### 2. Run the site locally

Needs Python 3.12 with [uv](https://github.com/astral-sh/uv), and Node 20 or newer (CI uses Node 22).

```bash
make setup-web       # npm install in apps/web
make serve-web       # web app on http://localhost:5173

# optional: live receipts typed into the engine panel
make setup           # create .venv and install the Python package
make serve-api       # FastAPI inference service on http://localhost:8000
```

The `serve-api` step needs trained models (step 3). The API answers the Private Network Access preflight
(`Access-Control-Allow-Private-Network`) that Chromium sends, so the **deployed GitHub Pages site can also call your
`localhost:8000`** for live receipts.

### 3. Reproduce the models

Model checkpoints are **not committed**. `make train-lecture` rebuilds them; the manifest from our run
(`artifacts/manifest.json`, M4 Pro, MPS) records about 54 s for the Writer, 55 s for the Translator, 126 s for the
Matcher and 197 s for the cross-encoder, roughly 7 minutes of training in all. The LoRA Qwen run took 200 s.

```bash
make setup           # .venv + Python package
make setup-llm       # optional: LLM extras (transformers, peft) for the Qwen baseline

make train-lecture   # fast mode: 5,000 merchants, minutes on a laptop (make train-full for the long run)
make eval-llm        # Qwen2.5-0.5B zero-shot, few-shot and LoRA
make export-traces   # write shared/precomputed_traces.json, the bundle the site reads
make test            # pytest over ml/tests and services/inference/tests
make build-web       # typecheck and production build of the web app
```

### 4. No GPU at hand? Use Colab

[![Open in Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/priyanshu-mishra/better-with-less-demo/blob/main/notebooks/colab_train_and_eval.ipynb)

[`notebooks/colab_train_and_eval.ipynb`](notebooks/colab_train_and_eval.ipynb) runs on a free T4. It checks the GPU,
builds the data, trains the three specialists and the cross-encoder, evaluates them, runs the Qwen baseline, exports
the trace bundle and a portable `artifacts.zip`. Optional cells add a Llama-3-8B 4-bit QLoRA run (L4 or A100 class
GPU) and a Cloudflare tunnel so the local site can use a Colab-hosted API. The in-site `notebook` scene links here.

## How it works

```mermaid
flowchart LR
    subgraph ML["ml/ (PyTorch, Python 3.12)"]
        D[Synthetic registry and<br/>POS noise engine] --> T[train_all.py<br/>Matcher, Writer, Translator,<br/>cross-encoder]
        T --> E[Evaluation and<br/>Qwen baseline]
        E --> X[export_traces.py]
    end
    X --> S[(shared/<br/>precomputed_traces.json)]
    P[(shared/paper_data.json<br/>verified paper numbers)] --> W
    S --> W[apps/web<br/>React + Vite static site]
    W --> G[GitHub Pages]
    T -.optional.-> A[services/inference<br/>FastAPI on :8000]
    A -.live receipts.-> W
```

- **`ml/`** generates data, trains the models, evaluates them and exports the traces.
- **`shared/precomputed_traces.json`** is the contract between Python and the site: the site never needs a server.
- **`services/inference/`** is an optional FastAPI service for typing in your own receipts.

**Stack:** PyTorch, `tokenizers`, rank-bm25, rapidfuzz, scikit-learn, FastAPI and pytest on the Python side;
Qwen2.5-0.5B with `transformers` and `peft` (LoRA) for the LLM baseline; React 18, TypeScript, Vite 6, Tailwind
CSS, d3 scales and KaTeX for the web app.

## Repository layout

```
apps/web/            React + Vite + Tailwind web app (17 scenes, presenter stage, reader)
ml/                  data generator, tokenizers, the Transformers, retrieval, training, evaluation, trace export
services/inference/  FastAPI service for the optional live engine
shared/              paper_data.json (paper numbers), precomputed_traces.json (bundle the site reads)
artifacts/           synthetic data, tokenizer, manifest and result JSON (model weights are git-ignored)
notebooks/           Colab notebook that reproduces everything
docs/screenshots/    images used in this README
claude_handoff/      engineering notes: data contract, results log, design rounds
.github/workflows/   GitHub Pages deployment
DEMO_SCRIPT.md       run sheet, scene-by-scene script and Q&A for presenting
PRODUCT.md           product brief and brand commitments
DESIGN.md            the visual system ("The Programme")
Makefile             setup, train, evaluate, serve and test targets
```

The repository also holds the course material around the demo: the combined slide deck
(`Better-with-Less_combined.pptx`), presenter scripts and guides at the top level.

## Provenance legend

Every number on screen carries one of these tags, so the paper's figures, our measurements and our additions are
never confused.

| Tag | Meaning |
|---|---|
| `PAPER` | a figure or claim taken from the paper (Ding et al. 2025, arXiv:2509.25803v1) |
| `LIVE DEMO` | computed by our own trained models, from recorded traces or the live engine |
| `EXTENSION` | something the paper did not do and we added, such as the BM25 + cross-encoder baseline |
| `SYNTHETIC` | produced from our synthetic registry and noise engine, not real bank data |
| `PENDING` | not available in this build, for example the notebook links before a repository URL is set |

## Limitations

- **Synthetic data only.** Our accuracy figures describe our noise engine, not real card traffic.
- **Small samples.** 300 rows per split; differences under about 2.5 points are not meaningful.
- **The catalogue snap does a lot of work.** For zero-shot and few-shot Qwen, raw string-exact match on
  Rawcleansed is 0% before the BM25 snap; for LoRA it is 24%. Their reported accuracy depends on that snap.
- **Writer decoding is a trade-off, not a free win.** ZIP-Trie decoding lifts the Writer's Raw accuracy from 78.0% to
  89.0% (`artifacts/results/rescoring_eval.json`), but whole-name rescoring fixes some receipts and breaks others
  compared with trie decoding.
- **Four quiz receipts are a demo, not an evaluation.**
- **Latency is laptop-specific** (batch 1, Apple M4 Pro) and differs from the paper's cloud-hardware figures.
- **A known inconsistency inside the paper** is kept visible: the Encoder-only row is 11.3M parameters and 7.62 ms in
  one table and 11.03M and 11.62 ms in another.
- **The Colab notebook has not been re-run** against the latest data difficulty and cross-encoder
  (see `claude_handoff/05_V2_RESULTS.md`).

## Deployment

`.github/workflows/deploy-pages.yml` builds `apps/web` (typecheck, then production build) and publishes it to
GitHub Pages on every push to `main`. In the repository settings, set Pages to use "GitHub Actions". The build sets
`VITE_REPO_URL` from the repository so the notebook scene's buttons work; for a local build set it yourself, for
example `VITE_REPO_URL=https://github.com/<user>/<repo> npm run build`. The build uses a relative base and hash
routing, so it works under any repository name.

## Credits and citation

**Saurabh Patil · Priyanshu Mishra · Devesh Thavalam · Anshit Kumar · NLP Nov 2026**

All credit for the idea and the original results goes to the paper's authors. If you use this repository, cite
the paper:

```bibtex
@misc{ding2025betterwithless,
  title         = {Better with Less: Small Proprietary Models Surpass Large Language Models in Financial Transaction Understanding},
  author        = {Ding, Wanying and Narendra, Savinay and Shi, Xiran and Ratnaparkhi, Adwait and Yang, Chengrui and Sabzevar, Nikoo and Yin, Ziyan},
  year          = {2025},
  eprint        = {2509.25803},
  archivePrefix = {arXiv},
  url           = {https://arxiv.org/abs/2509.25803},
  note          = {JPMorgan Chase \& Co., arXiv:2509.25803v1}
}
```

This is an independent course project. It is not affiliated with or endorsed by JPMorgan Chase & Co.
