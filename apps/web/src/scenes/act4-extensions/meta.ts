import type { SceneMeta } from '@/types';

/** Scene metadata for this act. Only the act's owner edits this file; ids and order are frozen. */
export const meta: SceneMeta[] = [
  {
    id: 'quiz',
    act: 4,
    title: 'rematch: you against the models.',
    idea: 'four messy receipts, voted by the room against every model',
    steps: 9,
    core: true,
    provenance: ['live', 'extension', 'synthetic'],
    keys: { '1–4': 'vote', r: 'clear votes' },
  },
  {
    id: 'attention',
    act: 4,
    title: 'where the writer looks.',
    idea: 'attention while the name is written',
    steps: 3,
    core: true,
    provenance: ['extension', 'live', 'synthetic'],
  },
  {
    id: 'trie',
    act: 4,
    title: 'only names that exist in this zip.',
    idea: 'zip-scoped trie decoding',
    steps: 3,
    core: false,
    provenance: ['extension', 'live', 'synthetic'],
  },
  {
    id: 'rerank',
    act: 4,
    title: 'the baseline the paper skipped.',
    idea: 'bm25 then a tiny cross-encoder',
    steps: 3,
    core: false,
    provenance: ['extension', 'live', 'synthetic'],
  },
];
