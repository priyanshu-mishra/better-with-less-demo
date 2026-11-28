import { getLoaded } from './load';

/** The slide-3 warm-up quiz, verbatim from the deck. The only place quiz text is typed by hand. */
export const QUIZ = [
  { q: 1, presetId: 'quiz_wmt', trap: 'abbreviation', raw: 'WMT * NBR3341 AR', zip: '72716', answer: 'Walmart' },
  { q: 2, presetId: 'quiz_blmgrb', trap: 'aggregator trap', raw: 'GOOGLE * BLMGRB 71X', zip: '10022', answer: 'Bloomberg Terminal' },
  { q: 3, presetId: 'quiz_nflx', trap: 'buried ticker', raw: 'AUTO DBT NFLX * 8Q7N', zip: '95032', answer: 'Netflix' },
  { q: 4, presetId: 'quiz_swvc', trap: 'lookalike brands', raw: 'SWVC EXP 991 TX', zip: '75235', answer: 'Southwest Vacations' },
] as const;

export type QuizItem = (typeof QUIZ)[number];

/** Dev-only: warn if a trace's raw text has drifted from the deck. */
export function checkQuizAgainstTraces(): void {
  const l = getLoaded();
  if (!l) return;
  for (const item of QUIZ) {
    const p = l.traces.presets.find((x) => x.id === item.presetId);
    if (!p) {
      console.warn(`[quiz] preset ${item.presetId} missing from precomputed_traces.json`);
    } else if (p.raw_text !== item.raw) {
      console.warn(`[quiz] ${item.presetId}: trace raw_text "${p.raw_text}" differs from deck "${item.raw}"`);
    }
  }
}
