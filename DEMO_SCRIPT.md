# Better with Less: live demo script

**When:** right after the deck (after slide 29 "Conclusion", before or straight after slide 30 "Thank you").
**Length:** 10-minute route (main) or 5-minute route (if time is short). The Q&A bank is at the end.
**Site:** https://priyanshu-mishra.github.io/better-with-less-demo/?present

Every number in this script was read from the exported model outputs (`shared/precomputed_traces.json`) on 2026-11-28. If you retrain or re-run `make export-traces`, latencies will shift by a few milliseconds. Read the number on screen, not the one in this script.

---

## 0. Before class (5 minutes, the day of)

1. Open the site with `?present` at the end of the address, in Chrome, on the laptop that drives the projector.
2. Press **F** for fullscreen. In a dark room, press **T** for the dark ("theatre") theme.
3. Press **S** once to turn **core only** on, so the arrow keys skip the optional scenes.
4. Press **Home** to go back to the first scene. You should see *"can you read a raw bank receipt?"*
5. Optional: on a second screen or a phone, open the same address and press **N** (or add `?notes`). That opens the presenter-notes window with a timer, and it follows the main screen.
6. Pick one **driver**, who holds the keyboard, and one **voice**, who talks. They can be the same person. Section 5 below suggests a split across the four of you.
7. The site runs fully offline once loaded. If the Wi-Fi is unreliable, load it before class and leave the tab open.

### Keys you need

| Key | Does |
|---|---|
| → / Space | next step, then the next scene |
| ← | back one step |
| 0–5 | jump to the first scene of act 0–5 |
| S | core only on/off (skip optional scenes) |
| 1–4 | (quiz only) add one vote for that option |
| D | plain English ↔ PhD depth (opens a side panel with the maths) |
| T | light ↔ dark theme |
| G | overview of all 17 scenes (click one to jump) |
| B | black screen (any key returns), useful when answering a question |
| ? | all keys |

---

## 1. Run sheet

### 10-minute route (core only on)

| # | Time | Scene (act) | Key | One idea to land |
|---|---|---|---|---|
| 1 | 0:00–1:30 | **open** (0) | → ×5 | A 1.72M model reads your quiz receipts, misses included |
| 2 | 1:30 | jump | **2** | skip act 1: the deck already covered it |
| 3 | 1:30–2:00 | **build** (2) | → ×2 | Everything from here is on synthetic data |
| 4 | 2:00–3:00 | **xray** (2) | → ×2 | One receipt, nine readers, verbatim answers |
| 5 | 3:00–3:45 | **scoreboard** (2) | → ×2 | Our numbers next to the paper's, never mixed |
| 6 | 3:45–5:45 | **showdown** (3) | → ×6 | A 290× bigger LLM: close on accuracy, far on size |
| 7 | 5:45–7:45 | **quiz** (4) | 1–4, → | Rematch: the room against the models |
| 8 | 7:45–8:15 | **attention** (4) | → ×2 | Where the Writer looks, honestly |
| 9 | 8:15–8:45 | **stress** (4) | → ×5 | Add noise until it breaks |
| 10 | 8:45–9:30 | **gate** (4) | → ×2 | Better to say "I don't know" than guess wrong |
| 11 | 9:30–10:00 | **notebook** → **limits** (5) | → | Reproducible on a free GPU; what we can't claim |

### 5-minute route

**open** (Q2 and Q4 only, 1:15) → press **3** → **showdown** steps 1, 3 and 7 (1:30) → press **4** → **quiz**, one question only (1:00) → **gate** (0:45) → press **5**, then **End** → **limits** (0:30).

If you're running late inside the 10-minute route, cut in this order: **attention**, then **stress**, then **notebook**. Never cut **build** or **limits**: those are the two places where you say the data is synthetic and what you can't claim.

---

## 2. The script, scene by scene

`[PRESS …]` = driver action. *Italics* = what's on screen. Plain text = what to say. You don't have to read it word for word, but keep the numbers exact.

### Handover from the deck (15 s)

> "Everything you've just seen is the paper's result, on JPMorgan's private data. We wanted to know if it holds up when you actually build it. So we did. We trained all three architectures ourselves, on a laptop, and we pitted them against a real general-purpose LLM. Everything you're about to see is real model output. Nothing is mocked up."

`[SWITCH to the browser. The demo opens on act 0.]`

---

### Scene 1 · open (act 0) · 1:30

*Title: "can you read a raw bank receipt? watch our 1.72M model do it." A receipt split into character boxes, a ZIP code, and an empty space underneath.*

> "Remember the warm-up quiz from slide 3? These are the exact same four receipts. This time our own Writer reads them: the decoder-only model, 1.72 million parameters, trained by us."

`[PRESS →]` **Q1 `WMT * NBR3341 AR`**

*The model writes "walmart", it snaps to Walmart, a merchant pictogram draws, ✓. The ruler shows about 32 ms against the 100 ms line.*

> "It reads the receipt, writes a name letter by letter, and the name is matched to a real merchant in the directory. That's 32 milliseconds, well inside the bank's 100 ms budget."

`[PRESS →]` **Q2 `GOOGLE * BLMGRB 71X`**

*It writes "google boomb" → Bloomberg Terminal ✓.*

> "Look at what it actually wrote: 'google boomb'. That isn't a real name. It's only right because the directory lookup snapped it to Bloomberg. We show you the raw guess on purpose, so you can see where the model is shaky."

`[PRESS →]` **Q3 `AUTO DBT NFLX * 8Q7N`** → "netflix" ✓, about 38 ms.

> "The ticker buried in the middle: Netflix. Easy for it."

`[PRESS →]` **Q4 `SWVC EXP 991 TX`**

*It writes "southwest rosouthwest roofing express" → Southwest Airlines ✗. "answer · Southwest Vacations". The latency mark sits past the 100 ms line (about 115 ms).*

> "And here it fails. The lookalike-brand trap. It rambles, writes a long made-up name, lands on Southwest *Airlines* instead of Southwest *Vacations*, and because it wrote so many words it even blows the 100 ms budget. Longer outputs mean slower answers. That's the cost of a model that writes its answer."

`[PRESS →]` *Tally: 3 of 4.*

> "Three out of four, on a laptop, with a model about the size of a phone photo. Keep that 3 of 4 in mind. We'll come back to it."

`[PRESS 2]` (jumps to act 2)

---

### Scene 2 · build (act 2) · 0:30

*"we built a bank that doesn't exist." 5,000 merchants, a padlock note: real bank data is confidential.*

> "One honest caveat before any numbers. Real bank data is confidential: JPMorgan didn't release theirs, and nobody else would either. So we built a fake bank: 5,000 merchants and a noise generator that mangles names the way card terminals do."

`[PRESS →]` *The same merchant shown at six noise levels.*

> "Clean name at the top, and each row adds another kind of damage: caps, payment-processor prefixes, dropped vowels, store numbers, and finally cutting everything to 22 characters, like real terminals do."

`[PRESS →]` *Device, seed, rows per split, the three specialists with their sizes.*

> "Trained on an Apple laptop chip in one to two minutes per model. Everything after this is measured on this synthetic data, not the paper's."

---

### Scene 3 · xray (act 2) · 1:00

*"one receipt, every reader." A receipt picker; nine rows, one per model.*

> "Now one receipt, read by all nine models at once: our three specialists, the old rules and fuzzy-matching baselines, our extra baseline, and three versions of a general LLM."

`[PRESS →]` *Every answer appears, verbatim, with ✓/✗, confidence and time.*

> "Every row is the model's actual output. Notice the rules engine and the fuzzy matcher fail on the messy ones, exactly the 20% gap from the paper."

`[PRESS →]` *"most right" and "fastest right" markers.*

> "Over all twelve test receipts, the Writer and the Translator each get 11 of 12. The Matcher is the fastest when it's right, around 3 milliseconds, but it's right only half the time: 6 of 12."

*(Optional, if someone asks: press 1–9 to switch receipts.)*

---

### Scene 4 · scoreboard (act 2) · 0:45

*"our numbers, next to the paper's." Two blocks that never share a column.*

> "Left side is ours, right side is the paper's. We never mix them in one chart."

`[PRESS →]` `[PRESS →]` *The deviation line appears.*

> "Our numbers mostly agree with the paper's story, with one honest difference. On the hard 20%, our Translator beats our Writer, 84% against 78%. In the paper it's the other way round: 72% against 66%. With 300 test rows per split, that's about plus or minus 2.4 points of noise. So it's a real difference, and we report it instead of hiding it."

---

### Scene 5 · showdown (act 3) · 2:00 (the centrepiece)

*The whole screen turns electric blue. "a 290× bigger general model: close on accuracy, far on everything else."*

`[step 1]` *Two blocks drawn to scale, our Writer against Qwen2.5-0.5B.*

> "The paper compared against Llama 3 with 8 billion parameters. We can't run that on a laptop, so we used a small modern general model, Qwen 2.5, half a billion parameters. That's still about 290 times bigger than our Writer, and these blocks are drawn to true scale."

`[PRESS →]` *Zero-shot and few-shot against the Writer.*

> "First we just *ask* it, with no training: 51% on the hard receipts. Show it six examples first: 58%. Our Writer gets 78%. So an off-the-shelf LLM is clearly worse, the same lesson as the paper's Finding 1."

`[PRESS →]` *LoRA appears: 85.7% against 78.0%.*

> "Then we did what JPMorgan did with Llama: we fine-tuned it on our training data, with LoRA, for about three minutes. Now it *beats* our Writer: 85.7% against 78%. And we're not hiding that, because it matches the paper. Their fine-tuned Llama was also slightly more accurate than their Writer, 72.9% against 72.1%. The claim was never 'small is always more accurate'. It's 'about as accurate, at a tiny fraction of the size and cost'."

`[PRESS →]` *Exact string before the snap: 0%, 0%, 24%.*

> "One more catch. Before the directory lookup, the untuned LLM gets the exact name right 0% of the time. It mostly copies the receipt back to you. Even the fine-tuned one only writes the exact name 24% of the time. A lot of its accuracy is really the lookup step doing the work."

`[PRESS →]` *Parameter scale and the latency ruler with the 100 ms budget.*

`[PRESS →]` *The honest latency note.*

> "Speed: on our laptop the gap is small, 56 ms against 44 ms. In the paper it was 735 against 95. Ours is much smaller because it's a 0.5B model, not 8B, answering one request at a time with no real traffic. At bank scale, 50 million transactions a day, that gap grows."

`[PRESS →]` *The four quiz receipts across the Writer and three Qwen versions.*

> "And back to your quiz. On Q2, our Writer gets Bloomberg; the fine-tuned LLM says 'Google' and lands on Google Pay. On Q3, all three LLM versions miss Netflix. Averages hide that kind of thing."

---

### Scene 6 · quiz rematch (act 4) · 2:00 (interactive)

*Light cyan section. "rematch: you against the models."*

> "Your turn again. Same four receipts. Hands up for each option."

`[step: question]` Read the four options **off the screen** (they're the Writer's shortlist, so they may differ from the deck's A–D). Count hands and press **1–4** once per raised hand, or a few presses for a rough majority.

`[PRESS →]` *Reveal: the answer, the room's score, the Writer's three decoding methods, and all nine models.*

> "You got [read the % on screen]. Here's every model's answer, misses included."

Talking points by question (use one or two, not all):
- **Q1 Walmart:** the Matcher says "Crown Bean HVAC". It confused two merchants that sit close together in its number space. The rules engine says "Walmart Supercenter", close but the wrong ID.
- **Q2 Bloomberg:** the Translator writes "google books" and lands on Google Workspace. The word GOOGLE pulls it in.
- **Q3 Netflix:** the zero-shot LLM lands on "NFL Shop". It read NFLX as NFL.
- **Q4 Southwest Vacations:** the Writer's normal decoding fails here, but its ZIP-restricted decoding (the "zip-trie" row) gets it right.

`[PRESS → to the summary after the last question]`

> "Four receipts is a party trick, not an evaluation. That's what the scoreboard was for."

*(Short of time? Do Q2 only, then press → until the summary.)*

---

### Scene 7 · attention (act 4) · 0:30

*"where the writer looks." The receipt with shading on each character; one line per generated word.*

`[PRESS →]`

> "This shows which input characters the Writer looks at while writing each word. We expected it to lock onto BLMGRB and ignore GOOGLE. The data says otherwise: only about half its attention lands on BLMGRB, and you can see it pulled toward GOOGLE. That explains 'google boomb'. Attention is a clue, not a proof."

---

### Scene 8 · stress (act 4) · 0:30

*"break it on purpose." A grid of models across noise levels L0–L5.*

`[PRESS → up to L5]`

> "We took ten merchants and added noise level by level. At level 0 almost everyone is perfect. By level 5 the rules engine is at zero, the Matcher drops to 5 of 10, and the Writer and Translator hold 7 of 10."

If someone notices that string distance scores 10/10 here: see Q&A item 12.

---

### Scene 9 · gate (act 4) · 0:45

*"when to say 'i don't know'." Two threshold sliders, a heat grid, coverage and precision readouts.*

> "This is the production safety net from slide 27. If the model isn't confident, show the raw text instead of guessing."

`[step 1: 0.5 / 0.5]`

> "Loose gate: we answer 99% of receipts, but about 9% of those answers are wrong."

`[PRESS →]` *0.8 / 0.8*

> "Tighter: we answer 77%, and 97% of what we show is right. Wrong answers drop to about 2.6%. The bank picks a point on this curve. Showing a wrong merchant is worse than showing nothing."

---

### Scene 10 · notebook (act 5) · 0:20

*"one notebook, one free gpu, everything you saw."*

> "Everything you saw is reproducible from one Google Colab notebook on a free GPU: it generates the data, trains the models, runs the LLM comparison, and exports what this site shows. The link is on the site and in the GitHub repo."

`[PRESS → / End]`

### Scene 11 · limits (act 5) · 0:20

> "What we can't claim: the data is synthetic; the paper's big model was Llama 3 8B, not GPT-4; one bank, one task; and the 13.2 million dollars a year is the authors' estimate, not something we measured."

`[PRESS →]` *Credits and "thank you · questions".*

> "The site stays up after class, so go break it yourself. Questions?"

---

## 3. Q&A bank

Answers are written to be said out loud in about 20 seconds. Paper numbers are tagged **[paper]** and ours **[ours]**. Never mix the two in one breath without saying which is which.

**Q1. Is this real, or pre-recorded?**
Real models, real outputs. We trained them, ran them on every receipt, and saved the results to a file so the site works without a server. If you run our API locally (`make serve-api`, then press L), it will also read receipts you type in live.

**Q2. Why synthetic data? Doesn't that make it meaningless?**
Real card data is confidential, which is the paper's whole premise for building in-house models. Synthetic data lets us test the *method* and the *trade-offs*, not reproduce JPMorgan's exact numbers. That's why our numbers are never shown in the same chart as the paper's.

**Q3. Your LLM beat your Writer. Doesn't that disprove the paper?**
No, it matches it. In the paper, fine-tuned Llama 3 was also slightly more accurate: 72.89% against 72.07% [paper]. The claim is comparable accuracy at about 4,700× smaller [paper], or 290× in our case, with much lower cost and latency. Untuned, the LLM loses clearly: 51% and 58% against 78% [ours].

**Q4. Why Qwen 0.5B and not Llama 3 8B like the paper?**
It has to train and run on a laptop in minutes. We say this openly in "limits". A bigger LLM would probably be more accurate and certainly slower.

**Q5. Your LLM is only 12 ms slower. Where's the speed argument?**
On one laptop, one request at a time, with a 0.5B model, the gap is small (56 against 44 ms [ours]). The paper's 8B model took 735 ms against 95 ms [paper], over the 100 ms limit. At 50 million transactions a day you pay for every millisecond and every GPU. Size also drives training cost: $812 against $0.24 per million transactions [paper].

**Q6. Why did your Translator beat your Writer, when the paper picked the Writer?**
On our synthetic data it did: 84% against 78% on the hard split [ours]. In the paper the Writer led, 72% against 66% [paper]. With 300 test rows our error bar is about ±2.4 points, so it's a real difference for our data. It's most likely because our synthetic noise differs from real bank noise. We report it rather than tune it away.

**Q7. Why is the Matcher so bad (26% on the hard split)?**
It turns text into numbers and finds the nearest merchant, and similar-looking merchants end up crowded together. In our "embedding map" scene, 68 of 180 noisy receipts (38%) land nearest the wrong merchant. The paper also ruled it out, for the 80-hour index rebuild after every update [paper].

**Q8. What does "the snap" mean?**
The Writer and the LLM write a name as free text. We then match that text to the closest real merchant in the same ZIP code using keyword search (BM25). So "google boomb" becomes Bloomberg Terminal. The paper does the same with Lucene.

**Q9. What is the zip-trie?**
A way of forcing the Writer to write only names that actually exist in that ZIP code. At each letter, every option that couldn't lead to a real merchant is blocked. It fixes Q4 (it writes "southwest vacations") but breaks Q2 (it writes "google pay"). Over the full test set, a related rescoring method fixed 26 receipts and broke 48. A trade-off, not a free win.

**Q10. What is LoRA?**
A cheap way to fine-tune a big model: instead of changing all 494M weights, you train a small add-on, about 8.8M weights here. Ours took 200 seconds.

**Q11. What's the "BM25 → cross-encoder" row?**
A baseline the paper didn't test: first find the 5 most likely merchants with keyword search, then let a tiny 1.46M model pick the best one. It's very fast (about 2 ms) and reaches 65% on the hard split [ours]: better than the Matcher, worse than the Writer.

**Q12. Why does string distance (ESD) get 10/10 in the stress test but only 5% on the hard split?**
The stress test damages *clean known names* step by step, and fuzzy matching is good at that. The hard split ("Rawcleansed") is receipts where the brand is hidden behind abbreviations and processor prefixes, and there ESD gets 5.3% [ours]. Different kinds of difficulty.

**Q13. What is weighted accuracy?**
Accuracy on each data type, weighted by how much real traffic it represents: 63% rules, 8.5% + 8.5% fuzzy-matched, 20% the hard raw receipts [paper weights]. A model can't look good by acing only the easy cases.

**Q14. How long did training take, and on what hardware?**
On an Apple M4 Pro laptop: about 54 s for the Writer, 55 s for the Translator, 2 minutes for the Matcher, 200 s for the LoRA LLM [ours]. The Colab notebook does the same on a free T4 GPU.

**Q15. How many test examples? Is 300 enough?**
300 per split, 1,200 in total, giving about ±2.4 points of error. Enough to see big gaps (78 against 51), not to rank models within 2 points. The paper's hard test set was 2,541 hand-labelled transactions [paper].

**Q16. What does the attention view prove?**
Nothing on its own. It shows where the model looked, not why it decided. We report the measured share (about half on BLMGRB for Q2) instead of claiming it "ignores noise".

**Q17. What's the confidence gate in production?**
The model only shows a merchant if both its confidence and its similarity to the matched name clear a threshold; otherwise the customer sees the raw text. On our data, at 0.8/0.8 that's 77% coverage with 97% of shown answers correct [ours].

**Q18. Could we just use GPT-4 or another API?**
Not with bank data: privacy rules prevent sending customer transactions to external APIs, and there's the 100 ms budget at 50M+ transactions a day. That's the paper's core argument for in-house models.

**Q19. Can I try it myself?**
Yes. The site is public (https://priyanshu-mishra.github.io/better-with-less-demo/), the code and notebook are on GitHub, and the notebook runs on free Colab.

**Q20. Did you use AI tools to build this?**
Answer honestly, in your own words, and as the course's rules require.

---

## 4. Things not to say

- Don't say "our model beat the LLM": the fine-tuned LLM was more accurate. Say "about as accurate at a fraction of the size".
- Don't say the attention view shows the Writer "ignores the noise": it doesn't, on Q2.
- Don't quote paper numbers as ours or ours as the paper's. The tags on screen (PAPER / LIVE DEMO / SYNTHETIC) are there to keep them apart.
- Don't say $13.2M was measured: it's the authors' estimate.
- Latencies vary a little between runs. Read them off the screen.

---

## 5. Suggested split for four presenters (10-minute route)

| Who | Scenes | About |
|---|---|---|
| Presenter A | handover, open, build | 2:00 |
| Presenter B | xray, scoreboard, showdown | 3:45 |
| Presenter C | quiz rematch (runs the room), attention | 2:30 |
| Presenter D | stress, gate, notebook, limits, opens Q&A | 1:45 |

One person drives the keyboard for the whole demo, so nobody has to hand over the laptop mid-scene.
