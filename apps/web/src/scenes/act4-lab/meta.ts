import type { SceneMeta } from '@/types';

/** Scene metadata for this act. Only the act's owner edits this file; ids and order are frozen. */
export const meta: SceneMeta[] = [
  {
    id: 'embedding',
    act: 4,
    title: "the matcher's crowded map.",
    idea: 'embedding space and its near misses',
    steps: 3,
    core: false,
    provenance: ['extension', 'live', 'synthetic'],
    keys: { '↑ ↓': 'family' },
    notes:
      'Step 1: only the merchant names. Step 2: the receipts, with the misplaced share counted from the data. Step 3: pick a family; dashed line = where it belongs, solid red line = where it landed.',
  },
  {
    id: 'stress',
    act: 4,
    title: 'break it on purpose.',
    idea: 'noise levels against every model',
    steps: 6,
    core: true,
    provenance: ['extension', 'live', 'synthetic'],
    keys: { '↑ ↓': 'merchant' },
    notes:
      'Each step adds one noise level to the same merchant, for every model. Say who breaks first as it happens. Up/down changes the merchant.',
  },
  {
    id: 'gate',
    act: 4,
    title: "when to say \"i don't know\".",
    idea: 'the dual safety gate',
    steps: 3,
    core: true,
    provenance: ['live', 'synthetic'],
    notes:
      'Step 1: both thresholds at 0.5. Step 2: both at 0.8. Step 3: drag either slider or click any cell. Coverage falls, precision rises: that is the trade.',
  },
];
