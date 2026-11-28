import type { SceneMeta } from '@/types';

/** Scene metadata for this act. Only the act's owner edits this file; ids and order are frozen. */
export const meta: SceneMeta[] = [
  {
    id: 'showdown',
    act: 3,
    title: 'a 290× bigger general model: close on accuracy, far on everything else.',
    idea: 'small specialists versus a general LLM',
    steps: 7,
    core: true,
    provenance: ['live', 'synthetic', 'paper'],
    notes:
      '0: 290x size ratio (Writer 1.72M vs Qwen2.5-0.5B 494M). 1: untuned zero/few-shot loses clearly. 2: LoRA edges ahead on accuracy, mirroring paper Llama-3 8B vs Writer. 3: raw string-exact vs after ZIP-BM25 snap. 4: size and latency charts. 5: honest M4 vs paper latency gap and cost. 6: per-receipt Q1-Q4 edition.',
  },
];
