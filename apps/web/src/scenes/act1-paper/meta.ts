import type { SceneMeta } from '@/types';

/** Scene metadata for this act. Only the act's owner edits this file; ids and order are frozen. */
export const meta: SceneMeta[] = [
  {
    id: 'problem',
    act: 1,
    title: '50 million swipes a day. one in five arrives raw.',
    idea: 'the scale of the problem',
    steps: 3,
    core: true,
    provenance: ['paper'],
  },
  {
    id: 'architectures',
    act: 1,
    title: 'three ways to read a receipt.',
    idea: 'the writer, the translator and the matcher',
    steps: 4,
    core: true,
    provenance: ['paper'],
  },
  {
    id: 'headline',
    act: 1,
    title: '4,700× smaller, about as accurate, and inside the 100 ms budget.',
    idea: "the paper's headline result",
    steps: 3,
    core: true,
    provenance: ['paper'],
  },
];
