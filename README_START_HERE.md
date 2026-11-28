# Better with Less | Research & Seminar Package

## What is included

- `01_PAPER_MASTERCLASS.md`: full source-grounded teaching document, from tokenization and attention to architectures, experiments, deployment, and critical review.
- `02_DEMO_PRD_AND_ROADMAP.md`: realistic laptop build, acceptance tests, synthetic data design, four-week roadmap, and 3+1 work allocation.
- `03_PRESENTATION_PRD_STYLE_GUIDE.md`: 28-slide, 60-minute presentation specification and visual design guidelines.
- `04_PRESENTER_SCRIPTS.md`: detailed speaker notes, audience prompts, demo cues, handoffs, and Q&A responses for all 28 slides.
- `interactive_studio.html`: standalone offline educational simulator with paper facts, interactive loss, pipeline trace and thresholds. **Not a trained model.**
- `demo_baseline.py`: executable synthetic-data baseline using scikit-learn, with reproducible seed and measured accuracy/latency. **Not the paper's results.**
- `synthetic_results.csv`: output of one actual baseline run in this environment.
- `paper_extracted.txt`: text extracted from the user-provided original paper for local reference.

## First 30 minutes

1. Read the first two sections of `01_PAPER_MASTERCLASS.md`.
2. Open `interactive_studio.html` locally in a browser and test all five tabs.
3. Read `02_DEMO_PRD_AND_ROADMAP.md` and allocate three primary owners.
4. If Python is installed: `pip install numpy scikit-learn` and `python demo_baseline.py`.
5. Use `03_PRESENTATION_PRD_STYLE_GUIDE.md` as the slide-production checklist and `04_PRESENTER_SCRIPTS.md` for rehearsal.

## Scientific honesty

Paper-reported results and classroom results are separate. The local simulator uses illustrative deterministic scores; the Python script actually computes synthetic-data baseline predictions, but it is not a Transformer or a faithful industrial replication. The paper's actual data and trained models are not available in the upload. The Gemini artifacts were used as pedagogical input and checked against the original paper; some claims were qualified or corrected, including the Table 2 vs. Table 3 encoder inference-time inconsistency.

## Recommended next phase

Build actual PPTX slides from the 28-slide specification, add screenshots of the live simulator and measured baseline results, then rehearse with a timer. Optional neural training should be treated as a stretch goal, not a blocker.
