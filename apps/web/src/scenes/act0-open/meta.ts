import type { SceneMeta } from '@/types';

/** Scene metadata for this act. Only the act's owner edits this file; ids and order are frozen. */
export const meta: SceneMeta[] = [
  {
    id: 'open',
    act: 0,
    title: 'can you read a raw bank receipt? watch our 1.72M model do it.',
    idea: 'a raw bank receipt resolves into a merchant, live',
    steps: 6,
    core: true,
    provenance: ['live', 'synthetic'],
  },
];
