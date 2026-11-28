import type { SceneMeta } from '@/types';

/** Scene metadata for this act. Only the act's owner edits this file; ids and order are frozen. */
export const meta: SceneMeta[] = [
  {
    id: 'build',
    act: 2,
    title: "we built a bank that doesn't exist.",
    idea: 'synthetic registry and receipt noise',
    steps: 3,
    core: false,
    provenance: ['synthetic', 'live'],
    keys: { '[ ]': 'merchant' },
    notes: 'Real JPMorgan descriptors are confidential. We built a 5,000-merchant synthetic registry and a 6-level POS noise engine to train our own models.',
  },
  {
    id: 'xray',
    act: 2,
    title: 'one receipt, every reader.',
    idea: 'all models on one descriptor',
    steps: 3,
    core: true,
    provenance: ['live', 'synthetic'],
    keys: {
      '1–9': 'receipt',
      '[ ]': 'prev / next',
    },
    notes: 'Pick any of the 12 receipts (4 quiz + 8 paper examples). Step 1 reveals all nine readers verbatim; step 2 highlights fastest right and most right.',
  },
  {
    id: 'scoreboard',
    act: 2,
    title: "our numbers, next to the paper's.",
    idea: 'replication versus paper, kept separate',
    steps: 3,
    core: true,
    provenance: ['live', 'synthetic', 'paper'],
    notes: 'Our six models on our synthetic benchmark on the left; the paper numbers on JPMorgan data in a separate block on the right. Step 2 flags our honest deviation.',
  },
];
