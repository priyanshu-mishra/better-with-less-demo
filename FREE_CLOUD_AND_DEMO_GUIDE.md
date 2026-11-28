# Free Cloud, Colab & In-Class Demo Playbook
**Better with Less Studio** — Companion Live Demo for *Neural Networks (Nov 2026)*  
*Presenters: Saurabh Patil · Priyanshu Mishra · Devesh Thavalam · Anshit Kumar*

---

## 1. Slide-by-Slide Live Demo Choreography (Synced with Your 33-Slide PPTX)

| Your PPTX Slides | Studio Tab to Open | What to Show Live (30–90 sec each) |
| :--- | :--- | :--- |
| **Slide 03** *(Warm-Up Quiz)* | **1. Warm-Up Quiz** | Let the class vote A/B/C/D on `WMT * NBR3341 AR`, `GOOGLE * BLMGRB 71X`, `AUTO DBT NFLX * 8Q7N`, and `SWVC EXP 991 TX`. Click **Reveal Class Answers**, then **Run All Models Live** to watch Regex & ESD fall for the `GOOGLE *` aggregator trap while **The Writer (1.72M)** nails all 4 in <50ms. |
| **Slides 05–08** *(Regex, ESD, Coverage Gap)* | **2. Chase Pipeline** | Toggle the **Chase Mobile Banking Card Morph** (`Raw POS` ↔ `Enriched Merchant`) on `SQ * HM SP NTW P2FJOC4` and click the Noise Anatomy chips (`Aggregator`, `Abbreviated Stem`, `Receipt Hash`). |
| **Slides 11–20** *(Matcher vs. Writer vs. Translator + Speed)* | **3. Live Model Arena** | Type any audience-suggested messy transaction + ZIP code (or pick `SWA * EARLYBRD XQQJWQ9V4F4`). Watch **The Writer (1.72M)**, **The Translator (1.53M)**, and **The Matcher (11.07M)** race against the **100ms SLA wall**, scrub through the **Autoregressive Token-by-Token Theater** (Top-5 softmax probabilities), and inspect the real **BPE (V=500) vs. WordPiece (V=1000) vs. Unigram (V=500)** diff. |
| **Slides 21–24 & 28** *(Sweet Spot, Scaling, Impact)* | **4. Ablation & ROI Lab** | Hover the interactive **63-cell Tokenizer × Vocab Heatmap (Fig. 3)**, show the **Noise Memorization Collapse Zone (Fig. 4)**, and drag the **\$13.2M/yr ROI & 80h vs. 6.5m Re-Indexing Calculator (Table 4)**. |
| **Slides 26–27** *(Deployment & Confidence Gate)* | **2. Chase Pipeline** | Click **Send Transaction Through Pipeline** to animate the Figure 5 cascade, then drag the **Confidence (`τ_conf`) & Similarity (`τ_sim`)** sliders to show the live Coverage vs. Selective Precision banking trade-off. |
| **Slides 29–33** *(Limits & Backup B1–B3)* | **5. PhD Critique** | Open the **Zip-Scoped Prefix-Trie Constrained Decoding** workbench (`z'_t = -∞` preventing hallucinations) and the **Skeptic Q&A Flip-Cards**. |

---

## 2. Three Free Ways to Run This Demo (Pick What Fits Best!)

### Option 1: 100% Free Cloud Static Deployment (Easiest — Zero Local Setup, Shareable Link for Class!)
Because `apps/web/dist/` bundles **real PyTorch inference traces** (`shared/precomputed_traces.json`) for all 4 Slide-3 Quiz transactions + all 6 Paper Table 1 transactions + 2 hard demos, the entire studio works **100% free in the browser with no backend server required**:
- **Vercel (Free, 30 seconds)**:
  ```bash
  cd apps/web && npx vercel --prod
  ```
- **Netlify Drop (Free, zero CLI)**:
  Drag and drop `apps/web/dist/` into [app.netlify.com/drop](https://app.netlify.com/drop) → get an instant `https://*.netlify.app` URL to share with your cohort & professor!
- **Cloudflare Pages / GitHub Pages (Free)**:
  Push the repo and set Build Command = `npm run build`, Root Directory = `apps/web`, Output Directory = `dist`.

### Option 2: 100% Free Hybrid Cloud + Google Colab T4 GPU (Live Arbitrary Text Inference in the Cloud!)
Want anyone in the audience to type *brand-new* messy transactions into your hosted Vercel/Netlify URL and hit a **real live PyTorch GPU** for free?
1. Open `notebooks/colab_train_and_eval.ipynb` in **Google Colab** (Runtime → **T4 GPU**, Free tier).
2. Run Cells 1–6 (~5 min) to train the 1.72M Writer, 1.53M Translator, and 11.07M Matcher on T4 GPU.
3. Run **Cell 8 (`cloudflared` Quick Tunnel — 100% free, no account needed)** to print a temporary `https://<random>.trycloudflare.com` URL.
4. In your hosted Web Studio, click the top-right **Engine Status Pill** → paste the `trycloudflare.com` URL → click **Save & Ping**. The pill turns emerald (`● LIVE PYTORCH ENGINE`)!

### Option 3: Local Laptop (Apple M4 Pro — Zero Wi-Fi Risk for the Podium!)
Already trained and verified right on this machine:
```bash
# Terminal 1 — Real PyTorch FastAPI Inference Server
cd /Users/priyanshum/Desktop/FSFM/NLP/course_files_export/Presentation/better_with_less_studio
make serve-api

# Terminal 2 — Interactive Web Studio
source "$HOME/.nvm/nvm.sh"
cd /Users/priyanshum/Desktop/FSFM/NLP/course_files_export/Presentation/better_with_less_studio
make serve-web
```
Open **`http://localhost:5173`**. Even if classroom Wi-Fi dies completely, everything runs natively on your laptop at <50ms!
