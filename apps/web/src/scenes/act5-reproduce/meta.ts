import type { SceneMeta } from '@/types';

/** Scene metadata for this act. Only the act's owner edits this file; ids and order are frozen. */
export const meta: SceneMeta[] = [
  {
    id: 'notebook',
    act: 5,
    title: 'one notebook, one free gpu, everything you saw.',
    idea: 'the colab notebook',
    steps: 4,
    core: true,
    provenance: ['live'],
    notes:
      '0: GPU check & mode selector. 1: train all models + small-LLM baseline + export traces. 2: eval table, 3 plots, and two off-by-default gated cells (Llama-3 QLoRA, cloudflared tunnel). 3: Direct .ipynb download, Open in Colab / repo links, make commands, fast (lecture) vs full table.',
  },
  {
    id: 'limits',
    act: 5,
    title: "what we can and can't claim.",
    idea: 'honest limits',
    steps: 2,
    core: true,
    provenance: ['live', 'paper'],
    notes:
      '0: six honest limits & computed deviations. 1: presenters, full seven-author citation, arXiv ID, and quiet close. Toggle D for Skeptic Q&A.',
  },
];
