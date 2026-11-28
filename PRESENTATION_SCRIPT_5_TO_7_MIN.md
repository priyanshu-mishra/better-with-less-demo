# Better with Less Studio — 5–7 Minute Live Presentation Script

> **Target runtime:** **6 min 15 sec** (cleanly inside the 5–7 min window, with a 45-second buffer for audience reactions or a live typed-in receipt).
> **Framing:** Independent interactive demo and empirical replication of Ding et al. (2025), *"Better with Less: Small Proprietary Models Surpass Large Language Models in Financial Transaction Understanding"* (`arXiv:2509.25803v1`).
> **Golden rule of this talk:** Keep paper numbers (JPMorgan Chase production data) and our replication numbers (our PyTorch models on our 5,000-merchant synthetic benchmark) strictly separate, and state our honest deviations out loud.

---

## 1. Pre-Flight Setup (30 Seconds Before Sharing Screen)

1. **Open the exact URL:**
   - Local dev/preview: `http://localhost:5173/?present#/open/0`
   - Deployed static site: `https://<your-pages-url>/?present#/open/0`
   - *(The `?present` query locks the app into Presentation Stage mode instead of scrolling Reader mode.)*
2. **Go fullscreen:** Press **`F`** (or browser fullscreen) so URL bars and tabs disappear.
3. **Room lighting check:** If presenting in a dark lecture hall or projector room, press **`T`** to switch to **Theatre** (dark) theme. In a bright room or on Zoom/Teams screen-share, stay in **Light** theme.
4. **Tighten the deck with Core-Only mode:** Press **`S`** to toggle **Core scenes only** (`ON`).
   - *What `S` skips:* `build`, `trie`, `rerank`, and `embedding` (available anytime via **`G`** overview or Q&A).
   - *Note on `quiz` (Act 4):* `quiz` is in Core; during the 6-minute run, press **`Shift+→`** when landing on `quiz` to jump straight to `attention` (or play 1–2 rounds if you have a spare minute).
   - *Note on `build` (Act 2):* If you want to flash the synthetic data engine for 20 seconds, press **`G`** → click **`build`** (or leave `S` off and skip `trie`/`rerank`/`embedding` with **`Shift+→`**). Both options are noted in the script below.
5. **Optional Live Engine check (if running local PyTorch API):**
   - In a terminal beforehand: `make serve-api` (serves all 6 models on `:8010`).
   - Press **`L`** to open the Live Engine panel, verify green status, then press **`Esc`** to close.
   - *Zero-risk fallback:* If the API is not running, every single scene and trace works identically offline from `shared/precomputed_traces.json`.
6. **Quick keyboard sanity check:**
   - **`→` / `Space`** = next step (and next scene at end of steps)
   - **`←`** = previous step
   - **`Shift+→` / `Shift+←`** = jump whole scene forward / back
   - **`0`–`5`** = jump directly to Act 0–5
   - **`D`** = toggle **Plain English** ↔ **PhD Math & Systems** (great for a 10-second deep-dive if someone asks)
   - **`G`** = full 17-scene overview grid
   - **`?`** = shortcut cheat sheet

---

## 2. Master Run-of-Show Table (Target: 6 min 15 sec)

| Time | Duration | Act | Scene ID & Steps | Core Keypresses | Key Takeaway |
|---|---:|---|---|---|---|
| **0:00 – 0:55** | 0:55 | **Act 0** | `open` (steps `0 → 5`) | `→` × 5 | Hook: 4 raw receipts live through our 1.72M Writer; Q2 `"google boomb"` snaps to Bloomberg Terminal; honest 3/4 with Q4 miss. |
| **0:55 – 2:10** | 1:15 | **Act 1** | `problem` (`0→2`), `architectures` (`0→3`), `headline` (`0→2`) | `→` through Act 1 | 50M+ swipes/day, 7.8M merchants, 100 ms SLA, 63/17/20 split; 3 Transformer families; paper headline: 1.72M Writer (72.07%, 95 ms) vs Llama-3 8B (72.89%, 735 ms, 4,700× larger). |
| **2:10 – 3:25** | 1:15 | **Act 2** | `build` *(opt, 20s)*, `xray` (`0→2`), `scoreboard` (`0→2`) | `→` (or `G` → `build`) | How we replicated it (5,000 synthetic merchants, 6-level POS noise, M4 Pro MPS); all 6 readers on 1 receipt; our numbers kept separate from paper's + honest Translator (84.0%) > Writer (78.0%) deviation. |
| **3:25 – 4:35** | 1:10 | **Act 3** | `showdown` (`0→5`) | `→` × 5 | 290× size gap (Qwen2.5-0.5B 494M vs Writer 1.72M); untuned LLMs lose badly (51.0% / 58.3% vs 78.0%); LoRA edges ahead (85.7%) mirroring paper; 0% / 0% / 24% pre-snap exact match; latency & Q2/Q3 misses. |
| **4:35 – 5:45** | 1:10 | **Act 4** | *(skip `quiz` via `Shift+→`)* `attention` (`0→2`), `stress` (`0→5`), `gate` (`0→2`) | `Shift+→`, then `→` | Open the black box: Writer attention on `BLMGRB`, stacked POS-noise stress test, and interactive Dual Safety Gate (0.8/0.8 → 96.7% precision at 77.3% coverage). |
| **5:45 – 6:15** | 0:30 | **Act 5** | `notebook` (`0→3`), `limits` (`0→1`) | `→` to end | One-click `.ipynb` / Colab T4 reproducibility, honest limits, and the 3 takeaways: Size & Cost, Safety & Grounding, The Real Trade-Off. |

---

## 3. Step-by-Step Verbatim Script

### Act 0 — The Hook (`open`, 0:00 – 0:55)

#### Beat 0.1 — Cold Open on Q1
- **Route & Keypress:** Start at `#/open/0` (loaded before sharing).
- **On Screen:** Raw receipt `WMT * NBR3341 AR` (ZIP `72716`), waiting to run through our trained 1.72M-parameter Writer.
- **SAY:**
  > "Look at your credit card statement and you've seen strings like this: `WMT * NBR3341 AR`, ZIP `72716`. Quick show of hands — what merchant is that? Walmart, easy. Now watch our 1.72-million-parameter model — tiny enough to fit in a few megabytes — read four of these live, token by token."
- **POINT TO / INTERACT:** Gesture at the raw descriptor on screen. Press **`→`** to play Step 1 (`#/open/1`).

#### Beat 0.2 — Play Q1 → Q2 → Q3 → Q4
- **Route & Keypress:**
  - Press **`→`** (`#/open/1`): Q1 `WMT * NBR3341 AR` → Writer writes `"walmart"` → snaps to **Walmart** (`23.7 ms`).
  - Press **`→`** (`#/open/2`): Q2 `GOOGLE * BLMGRB 71X` (ZIP `10022`) → Writer writes `"google boomb"` → snaps to **Bloomberg Terminal** (`45.1 ms`).
  - Press **`→`** (`#/open/3`): Q3 `AUTO DBT NFLX * 8Q7N` (ZIP `95032`) → Writer writes `"netflix"` → snaps to **Netflix** (`29.7 ms`).
  - Press **`→`** (`#/open/4`): Q4 `SWVC EXP 991 TX` (ZIP `75235`) → Ground truth **Southwest Vacations**, Writer stutters and snaps to **Southwest Airlines** (`87.0 ms`).
- **On Screen:** Each receipt flows through the Assembly into a generated name, a ZIP-scoped directory snap, and a latency mark against the 100 ms budget ruler.
- **SAY:**
  - *On Q1 (`#/open/1`):*
    > "First one: `walmart`, snapped to Walmart in 24 milliseconds."
  - *On Q2 (`#/open/2`) — pause 2 seconds and ask the room:*
    > "Second one: `GOOGLE * BLMGRB 71X`, ZIP 10022. Most people — and as you'll see, several big models — jump on 'Google'. Watch what our Writer actually outputs: **`google boomb`** — misspelled! — and then our ZIP-scoped directory search snaps it cleanly to **Bloomberg Terminal** in Midtown Manhattan."
  - *On Q3 (`#/open/3`):*
    > "Third one: `AUTO DBT NFLX * 8Q7N` — a ticker buried inside an auto-debit prefix. It pulls out **Netflix** in 30 milliseconds."
  - *On Q4 (`#/open/4`):*
    > "And fourth: `SWVC EXP 991 TX` in Dallas. Here we're honest right away — the true merchant is **Southwest Vacations**, our Writer stutters and snaps to **Southwest Airlines**."
- **POINT TO / INTERACT:** On Q2, hover/point directly at `"google boomb"` → `Bloomberg Terminal` and the 100 ms latency ruler at the bottom. Press **`→`** to reach Step 5 (`#/open/5`).

#### Beat 0.3 — Honest Tally (3 of 4)
- **Route & Keypress:** `#/open/5`
- **On Screen:** Computed tally card showing **3 of 4** right, all under the 100 ms line.
- **SAY:**
  > "Three out of four, all well under 100 milliseconds, from a model 4,700 times smaller than Llama-3 8B. That's the core thesis of Ding et al. (2025) from JPMorgan Chase — and today we'll show you the paper, our own PyTorch replication from scratch, where a general LLM actually beats us, and how we make a tiny model safe in production."
- **POINT TO / INTERACT:** Press **`→`** to enter Act 1 (`#/problem/0`).

---

### Act 1 — The Paper (`problem`, `architectures`, `headline`, 0:55 – 2:10)

#### Beat 1.1 — The Scale of the Problem (`problem`)
- **Route & Keypress:** `#/problem/0` → **`→`** (`#/problem/1`) → **`→`** (`#/problem/2`)
- **On Screen:**
  - Step 0: **50M+** daily transactions, **7.8M** merchant catalog, **100 ms** hard latency SLA.
  - Step 1: The **63% / 17% / 20%** traffic split (63% legacy rules, 17% Elasticsearch/ESD, **20% — one in five — arrives raw**).
  - Step 2: Business impact — lifting coverage from 80% to **94%** (14 of those 20 raw points recovered), estimated **$13.2M/year** in operational savings.
- **SAY:**
  > "Why does this matter? At JPMorgan's scale, **50 million card swipes a day** have to be matched against **7.8 million merchants** inside a **100-millisecond** budget. Legacy rules handle 63% of traffic, Elasticsearch handles another 17%, and **one in five arrives raw** — mangled by payment aggregators like Square or Google Pay, truncated, and stuffed with receipt hashes. Recovering 14 of those 20 percentage points lifted overall coverage to 94% and saved an estimated **$13.2 million a year**."
- **POINT TO / INTERACT:** Point to the 20% raw slice and the 100 ms budget line. Press **`→`** to advance to `#/architectures/0`.

#### Beat 1.2 — Three Ways to Read a Receipt (`architectures`)
- **Route & Keypress:** `#/architectures/0` → **`→`** × 3 through `#/architectures/3`
- **On Screen:** Same receipt (`SWA * EARLYBRD XQQJWQ9V4F4` → Southwest Air) passing through the 3 Transformer families in stacked view:
  - Step 0: **The Matcher (Encoder-Only)** — embeds receipt into vector space, searches nearest of 7.8M merchants.
  - Step 1: **The Writer (Decoder-Only)** — writes the clean name token by token, then snaps to the directory.
  - Step 2: **The Translator (Encoder-Decoder)** — compresses the messy receipt first, then writes the clean name and snaps.
  - Step 3: All three lit together with the paper's parameter drop (11.3M / 1.72M / 1.52M vs 22.7M / 8B / 220M LLMs).
- **SAY:**
  > "The paper compares all three Transformer families on the exact same receipt.
  > First, **The Matcher** — an Encoder-Only model that turns the receipt into a vector and searches 7.8 million merchants. Fast at inference, but re-indexing 7.8 million vectors takes 80 hours whenever the catalog changes.
  > Second, **The Writer** — a tiny Decoder-Only model that simply writes the merchant name token by token, then snaps to a text directory that indexes in 6.5 minutes.
  > Third, **The Translator** — an Encoder-Decoder that compresses the messy string before writing.
  > Notice the parameter count: **1.72 million** for the Writer, **1.52 million** for the Translator."
- **POINT TO / INTERACT:** *(Optional 10-second PhD peek if someone asks about the training loss: press **`D`** to reveal the contrastive loss equation, then **`D`** again to return to Plain English.)* Press **`→`** to advance to `#/headline/0`.

#### Beat 1.3 — The Paper's Headline Result (`headline`)
- **Route & Keypress:** `#/headline/0` → **`→`** (`#/headline/1`) → **`→`** (`#/headline/2`)
- **On Screen:** Paper Table 2 comparison: **Fine-tuned Llama-3 8B** (`72.89%` weighted accuracy, `735 ms/txn`, `$191` inference / `$812` training per 1M) vs **1.72M Proprietary Writer** (`72.07%` weighted accuracy, `95.02 ms/txn`, `$19.43` inference / `$0.24` training per 1M).
- **SAY:**
  > "Here is the paper's headline result. Fine-tuned **Llama-3 8B** hits **72.89%** accuracy — and takes **735 milliseconds** per swipe, blowing past the 100-millisecond SLA by more than seven times. Their **1.72-million-parameter Writer** hits **72.07%** — less than one point behind — while being **4,700 times smaller**, **inside the 100-millisecond budget at 95 milliseconds**, and orders of magnitude cheaper to train and serve."
- **POINT TO / INTERACT:** Point directly at the 100 ms SLA threshold separating Llama-3 (735 ms, red/over) from the Writer (95 ms, green/under). Press **`→`** to enter Act 2.

---

### Act 2 — Our Replication (`build` [opt], `xray`, `scoreboard`, 2:10 – 3:25)

#### Beat 2.1 — How We Built & Validated It (`build` — Optional 20s flash or verbal bridge)
- **Route & Keypress:**
  - *If `S` (Core-only) is ON:* You land directly on `#/xray/0`. Deliver the 2-sentence setup verbally below, OR press **`G`** → click **`build`** for a 15-second visual flash, then **`→`** to `xray`.
- **On Screen (if showing `build`):** 5,000-merchant synthetic registry, 6-level POS noise generator (aggregator prefix, vowel drop, truncation, receipt hash, state/ZIP noise), 4 evaluation splits (`Rule`, `ESD_RD`, `ESD_ZS`, `Raw`), trained in PyTorch on Apple M4 Pro MPS (and reproducible on free Colab T4).
- **SAY:**
  > "We didn't want to just summarize slides — we wanted to test if this actually works. Real JPMorgan receipts are confidential, so we built a **5,000-merchant synthetic registry** with a **6-level point-of-sale noise engine** and trained all six models from scratch in PyTorch on an Apple M4 Pro — and packaged the exact same pipeline for a free Colab T4 GPU."

#### Beat 2.2 — Live X-Ray: One Receipt, Every Reader (`xray`)
- **Route & Keypress:** `#/xray/0` → **`→`** (`#/xray/1`) → **`→`** (`#/xray/2`)
- **On Screen:** One raw receipt evaluated side-by-side across all 6 trained models (Rulebased, ESD, Matcher, Cross-Encoder, Translator, Writer). Step 1 reveals every model's verbatim output; Step 2 highlights fastest right and most accurate.
- **SAY:**
  > "Here is all six of our trained readers on the exact same receipt. Rulebased and ESD collapse as soon as the string gets noisy; the Matcher guesses a nearby vector; and our tiny Writer and Translator recover the merchant cleanly. Notice you can switch across any of our 12 preset receipts with keys `1` through `9` — or, with the live PyTorch engine running, type in any messy receipt on the spot."
- **POINT TO / INTERACT:** Tap **`2`** (to jump to Q2 `GOOGLE * BLMGRB 71X`) or **`3`** (Q3 `AUTO DBT NFLX * 8Q7N`) to show the instant diff across readers. *(If Live Engine is connected and you have 15 seconds, type a custom string like `SQ * STRBKS 4412` and hit run.)* Press **`→`** to advance to `#/scoreboard/0`.

#### Beat 2.3 — Scoreboard: Our Numbers vs the Paper's (`scoreboard`)
- **Route & Keypress:** `#/scoreboard/0` → **`→`** (`#/scoreboard/1`) → **`→`** (`#/scoreboard/2`)
- **On Screen:** Two strictly separated blocks — **Left: Our Synthetic Benchmark** (300 test txns/split, ±2.5 pt SE) vs **Right: Paper (JPMorgan Production Data)**. Step 2 explicitly flags our honest deviation.
- **SAY:**
  > "We keep our numbers strictly separate from the paper's — different dataset, different catalog size, never mixed on the same axis.
  > On our hardest Raw split, **Rulebased is 0%**, **ESD is 5.3%**, **Matcher is 26.0%**, and our **1.72M Writer jumps to 78.0%** (94.1% weighted accuracy, 43.8 ms median).
  > And here is our first honest deviation from the paper: on our synthetic benchmark, our **1.53M Translator beats our Writer** — **84.0% vs 78.0%** on Raw — whereas on JPMorgan's production data, the Writer won 72% to 66%. Why? On cleaner synthetic noise with fixed sequence length, a dedicated encoder helps; on JPMorgan's messier real-world tail, the decoder-only capacity won out."
- **POINT TO / INTERACT:** Point to the visual divider separating "Our Replication" from "Paper (Ding et al. 2025)" and the Step 2 deviation callout. Press **`→`** to enter Act 3 (`#/showdown/0`).

---

### Act 3 — The Small-LLM Showdown (`showdown`, 3:25 – 4:35)

#### Beat 3.1 — The 290× Size Monolith (`#/showdown/0`)
- **Route & Keypress:** `#/showdown/0`
- **On Screen:** Area-true visual comparison: **Qwen2.5-0.5B-Instruct (494M params)** as a huge square next to **The Writer (1.72M params)** as a tiny square — **290×** larger. Three LLM setups listed: Zero-shot, 6-shot, and LoRA fine-tuned (r=16, 8.8M trainable params, 200 s on M4 Pro).
- **SAY:**
  > "Fair question: what if you just throw a modern open-weights small LLM at our exact same benchmark? We tested **Qwen2.5-0.5B-Instruct** — **494 million parameters**, **290 times larger** than our Writer — in three modes: zero-shot, 6-shot, and LoRA fine-tuned on 4,000 training pairs."
- **POINT TO / INTERACT:** Point to the tiny Writer square next to the 290× Qwen square. Press **`→`** (`#/showdown/1`).

#### Beat 3.2 — Untuned LLMs Lose Clearly (`#/showdown/1`)
- **Route & Keypress:** `#/showdown/1`
- **On Screen:** Raw accuracy bar chart: Qwen zero-shot **51.0%**, Qwen 6-shot **58.3%**, vs our 1.72M Writer **78.0%** and 1.53M Translator **84.0%**.
- **SAY:**
  > "Out of the box, the 290-times-bigger LLM loses decisively: **51.0%** zero-shot and **58.3%** with 6-shot prompting, compared to **78.0%** for our 1.72M Writer and **84.0%** for our Translator."
- **POINT TO / INTERACT:** Press **`→`** (`#/showdown/2`).

#### Beat 3.3 — LoRA Edges Ahead — Honest Mirror of the Paper (`#/showdown/2`)
- **Route & Keypress:** `#/showdown/2`
- **On Screen:** Qwen2.5-0.5B + LoRA jumps to **85.7%** on Raw (**95.8%** WA), beating our Writer (**78.0%**, +7.7 pts) and tying our Translator (**84.0%**).
- **SAY:**
  > "Now add LoRA fine-tuning — and here's our second honest finding: **Qwen + LoRA jumps to 85.7%** on Raw, beating our Writer by 7.7 points and tying our Translator. That actually mirrors the paper itself, where fine-tuned Llama-3 8B edged out their Writer 72.89% to 72.07%. A fine-tuned general LLM *can* match or edge out a tiny specialist on raw accuracy."
- **POINT TO / INTERACT:** Press **`→`** (`#/showdown/3`).

#### Beat 3.4 — The Directory-Snap Secret (`#/showdown/3`)
- **Route & Keypress:** `#/showdown/3`
- **On Screen:** Pre-snap exact string match on Raw: **0.0%** (zero-shot), **0.0%** (6-shot), **24.0%** (LoRA) — vs post-snap **51.0% / 58.3% / 85.7%**.
- **SAY:**
  > "But look under the hood at **pre-snap exact match** — before our ZIP-scoped BM25 directory cleans up the output. Zero-shot and 6-shot get **0% exact match** — they mostly copy the raw receipt string! Even LoRA only gets **24% exact match** before the snap; it writes plausible brand names like 'Walmart Supercenter' that the directory rescues. **The grounding pipeline is doing massive heavy lifting.**"
- **POINT TO / INTERACT:** Point directly at the `0% / 0% / 24%` pre-snap bars. Press **`→`** (`#/showdown/4`).

#### Beat 3.5 — Size, Latency & Honest Hardware Caveat (`#/showdown/4`)
- **Route & Keypress:** `#/showdown/4`
- **On Screen:** Latency comparison: on our M4 Pro at batch-1 fp16, Qwen+LoRA is **56 ms** vs Writer **43.8 ms** (only 1.3× slower at 0.5B scale) — contrasted with the paper's 8B scale (**735 ms** vs **95 ms**, 7.7× slower) and the **290×** parameter/memory footprint.
- **SAY:**
  > "And on latency, we're transparent about hardware: at 0.5B parameters on an M4 Pro at batch size 1, Qwen+LoRA runs in **56 milliseconds** versus **44 milliseconds** for our Writer — a much narrower gap than the paper's 8-billion-parameter **735 vs 95 milliseconds**. The real gulf at 0.5B is **290× more parameters**, memory footprint, and serving cost at 50 million swipes a day."
- **POINT TO / INTERACT:** Press **`→`** (`#/showdown/5`).

#### Beat 3.6 — Per-Receipt Q1–Q4 Edition (`#/showdown/5`)
- **Route & Keypress:** `#/showdown/5`
- **On Screen:** Q1–Q4 matrix across Writer, Translator, and Qwen (0-shot / 6-shot / LoRA).
- **SAY:**
  > "And even LoRA falls for classic traps on our opening quiz: on **Q2** (`GOOGLE * BLMGRB 71X`), both 6-shot and LoRA answer **Google Pay** instead of Bloomberg Terminal; on **Q3** (`AUTO DBT NFLX * 8Q7N`), zero-shot guesses **NFL Shop**, and 6-shot and LoRA guess **Automated Banking Services** — while our 1.72M Writer nails both."
- **POINT TO / INTERACT:** Point to the red Q2 and Q3 cells under Qwen LoRA. Press **`→`** to enter Act 4.

---

### Act 4 — Opening the Black Box & Making It Safe (`attention`, `stress`, `gate`, 4:35 – 5:45)

> **Timing note:** When you press **`→`** from `showdown/5`, you land on `quiz/0`.
> - **Standard 6-minute run:** Immediately press **`Shift+→`** to skip `quiz` and go straight to `attention/0`.
> - **If you have 1 extra minute to spare:** Run Q2 (`GOOGLE * BLMGRB 71X`) interactively in `quiz` (`a–d` to record room votes), then `Shift+→` to `attention/0`.

#### Beat 4.1 — Where the Writer Looks (`attention`, 4:35 – 4:55)
- **Route & Keypress:** `#/attention/0` → **`→`** (`#/attention/1`) → **`→`** (`#/attention/2`)
- **On Screen:** Final-layer attention heatmap of our 1.72M Writer reading Q2 `GOOGLE * BLMGRB 71X` and generating `"google boomb"`. Peak attention lands on `m` in `BLMGRB` (**14%**), while aggregator tokens get only 4–6% each; the UI computes the stem-signal share live from the weights rather than hard-coding a claim.
- **SAY:**
  > "How does a 1.72-million-parameter model ignore the word `GOOGLE` and find Bloomberg? We opened its final-layer attention weights. While it writes `"google boomb"`, attention peaks on the `m` inside `BLMGRB` at **14%**, while the aggregator tokens get 4 to 6% each — and the app computes that signal share directly from the weights, no hand-waving."
- **POINT TO / INTERACT:** Hover over the `BLMGRB` tokens in the heatmap. Press **`→`** to advance to `#/stress/0`.

#### Beat 4.2 — Break It on Purpose (`stress`, 4:55 – 5:20)
- **Route & Keypress:** `#/stress/0` → tap **`→`** steadily through `#/stress/5` (1 step per noise level, ~4 seconds each).
- **On Screen:** The same merchant gets hit with 6 stacked POS-noise levels (clean → aggregator → abbreviation → vowel drop → truncation → full hash + typo) across all models simultaneously.
- **SAY:**
  > "Next, let's break every model on purpose by stacking POS noise one layer at a time on the same merchant.
  > Watch who falls first: **Rulebased** dies immediately on level 1. **ESD** breaks as soon as vowels drop. **Matcher** drifts into a wrong neighbor. Meanwhile, **the Writer and Translator** hold together through heavy truncation and hashes until the very last extreme level."
- **POINT TO / INTERACT:** Call out the exact step where Rulebased, ESD, and Matcher turn red. Press **`→`** to advance to `#/gate/0`.

#### Beat 4.3 — When to Say "I Don't Know": The Dual Safety Gate (`gate`, 5:20 – 5:45)
- **Route & Keypress:** `#/gate/0` → **`→`** (`#/gate/1`) → **`→`** (`#/gate/2`)
- **On Screen:** Interactive 11×11 grid of `(τ_conf, τ_sim)` thresholds for our Writer:
  - Step 0 (`0.5 / 0.5`): **99.3% coverage**, **91.4% precision**.
  - Step 1 (`0.8 / 0.8`): **77.3% coverage**, **96.7% precision** (and `0.9 / 0.9` reaches **99.0% precision** at **63.3% coverage**).
  - Step 2: Live sliders / clickable heatmap cells.
- **SAY:**
  > "In banking, a confident wrong merchant name causes dispute calls and erodes trust. So we added a **Dual Safety Gate** that requires *both* high model confidence *and* high directory similarity before auto-displaying a merchant.
  > At `0.5 / 0.5`, we cover **99.3%** of receipts at **91.4%** precision.
  > Slide both gates to **`0.8 / 0.8`** — coverage drops to **77.3%**, and precision climbs to **96.7%** — and at `0.9 / 0.9` it hits **99.0% precision**, routing the ambiguous tail safely to human review or fallback."
- **POINT TO / INTERACT:** On Step 2, click the **`0.8 / 0.8`** cell (or drag a slider briefly) so the audience sees precision and coverage trade off live. Press **`→`** to enter Act 5 (`#/notebook/0`).

---

### Act 5 — Reproducibility, Honest Limits & Takeaways (`notebook`, `limits`, 5:45 – 6:15)

#### Beat 5.1 — One Notebook, One Free GPU (`notebook`)
- **Route & Keypress:** `#/notebook/0` → tap **`→`** to `#/notebook/3` (quick 10-second sweep).
- **On Screen:** Extracted 21-cell notebook walkthrough (`GPU check → train all models + Qwen LoRA → eval & plots → direct .ipynb download & Colab T4 link`).
- **SAY:**
  > "Everything you just saw — all six specialist models, the Qwen2.5-0.5B LoRA baseline, and every trace in this app — is reproducible from a single downloadable `.ipynb` notebook on a free Google Colab T4 GPU."
- **POINT TO / INTERACT:** Gesture at the `.ipynb` download / Colab link on Step 3. Press **`→`** to advance to `#/limits/0`.

#### Beat 5.2 — Honest Limits & The 3 Takeaways (`limits`)
- **Route & Keypress:** `#/limits/0` → **`→`** (`#/limits/1`)
- **On Screen:**
  - Step 0: Six honest limits (synthetic 5,000-merchant data vs JPMorgan's 7.8M; paper's LLM was Llama-3 8B not GPT-4; single bank/task; Translator > Writer deviation; LoRA > Writer accuracy deviation; M4 batch-1 latency caveat).
  - Step 1: Full seven-author paper citation (Wanying Ding, Savinay Narendra, Xiran Shi, Adwait Ratnaparkhi, Chengrui Yang, Nikoo Sabzevar, Ziyan Yin — `arXiv:2509.25803v1`) and quiet close.
- **SAY:**
  > "We close with our honest limits — synthetic data, 5,000 merchants instead of 7.8 million, and two places where our replication diverged from the paper — and **three takeaways** to carry out of the room:
  > 1. **Size & Cost:** You don't need an 8-billion-parameter model for a narrow, structured task — a 1.7-million-parameter specialist runs inside a 100-millisecond SLA at a fraction of the cost.
  > 2. **Safety & Grounding:** Raw generation alone isn't enough — our ZIP-scoped directory snap and Dual Safety Gate turn noisy outputs like `'google boomb'` into **96.7%–99.0% precision**.
  > 3. **The Real Trade-Off:** Fine-tuned LLMs *can* edge out tiny models on raw accuracy, as both Llama-3 8B and our Qwen LoRA showed — so the real engineering decision isn't 'small always wins,' it's **1–2 points of accuracy versus 290× to 4,700× in size, latency, and serving cost**.
  > Thank you — happy to take questions and jump to any scene or live receipt."
- **POINT TO / INTERACT:** Stop cleanly on `#/limits/1`. Leave the screen up for Q&A.

---

## 4. Backup Q&A Cheat Sheet (Top 6 Likely Questions)

| # | Likely Audience / Professor Question | 15-Second Crisp Answer | Jump Key / Scene |
|---|---|---|---|
| **1** | **"Why didn't the paper test GPT-4 or Claude instead of Llama-3 8B?"** | Two hard bank constraints: **data privacy** (card transaction descriptors cannot leave JPMorgan's enclave to external APIs) and the **100 ms SLA** (even self-hosted Llama-3 8B took 735 ms; external frontier APIs are both slower and non-compliant). | **`5`** → `limits/0` (press **`D`** for Skeptic Q&A) |
| **2** | **"Why did your Translator (84.0%) beat your Writer (78.0%), when the paper had Writer (72%) > Translator (66%)?"** | Our synthetic dataset has 5,000 merchants and structured 6-level noise where a dedicated encoder easily denoises the prefix before decoding. JPMorgan's 7.8M-merchant tail is far noisier and more irregular, where dedicating all 1.72M parameters to a deeper decoder won out. | **`2`** → `scoreboard/2` |
| **3** | **"If Qwen2.5-0.5B + LoRA beat your Writer (85.7% vs 78.0%) at only 56 ms vs 44 ms, doesn't that disprove 'Better with Less'?"** | It sharpens it! Against **untuned** LLMs (51.0% / 58.3%), small specialists win decisively. Against **LoRA-tuned** LLMs, the LLM edges ahead on accuracy — mirroring Llama-3 8B (72.89% vs 72.07%) — but costs **290× more parameters**, needs a GPU + adapter serving stack, and still relies heavily on our ZIP-BM25 snap (only 24% pre-snap exact match). | **`3`** → `showdown/2`, `showdown/3`, `showdown/4` |
| **4** | **"Why did the Matcher (Encoder-Only) do so poorly — 26% on your Raw split and 52% in the paper?"** | We ran PCA on the Matcher's embedding space: **PC1 + PC2 explain 99.6% of variance**, meaning the geometry nearly collapses under heavy POS noise, and **38% of noisy receipts land nearest the wrong merchant anchor**. Plus, in production, re-indexing 7.8M vectors takes **80 hours** vs 6.5 minutes for text search. | **`G`** → click **`embedding`** (Act 4) |
| **5** | **"Could you constrain the Writer to only generate valid merchant names in that ZIP code?"** | Yes — we built and ablated **ZIP-scoped Trie decoding** and **whole-name catalog rescoring**! Greedy + Zip-Trie jumps our Writer from **78.0% to 89.0%** on Raw (55.5 ms), and whole-name rescoring hits **84.0%** in just **7.2 ms** and fixes the Q2 garden-path — though on full splits it's a real trade-off (fixes 26, breaks 48 vs greedy+trie). | **`G`** → click **`trie`** (Act 4) |
| **6** | **"What about a classic IR baseline — BM25 candidate retrieval plus a tiny cross-encoder reranker?"** | The paper skipped that baseline, so we built it! Our **1.46M ZIP-BM25 → Tiny Cross-Encoder** hits **65.0%** on Raw (**90.9%** WA) in just **1.9 milliseconds** — 23× faster than our Writer. It can't beat generative models on heavily mangled abbreviations, but it's a killer ultra-low-latency tier-1 filter. | **`G`** → click **`rerank`** (Act 4) |

---

### Emergency Recovery Keys (Keep in Mind on Stage)
- **Lost your place?** Press **`G`** (Overview Grid) and click any of the 17 scenes.
- **Need to pause and talk to the room without distraction?** Press **`B`** (blackout) or **`W`** (whiteout); any key returns.
- **Someone asks for the math or architecture details?** Press **`D`** (toggles PhD depth on the current scene), then **`D`** again to return to Plain English.
- **Forgot a shortcut?** Press **`?`** for the live shortcut sheet, **`Esc`** to close.
