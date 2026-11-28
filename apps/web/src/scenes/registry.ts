import type { SceneDef, SceneMeta } from '@/types';
import { meta as m0 } from './act0-open/meta';
import { meta as m1 } from './act1-paper/meta';
import { meta as m2 } from './act2-replication/meta';
import { meta as m3 } from './act3-showdown/meta';
import { meta as m4 } from './act4-extensions/meta';
import { meta as m5 } from './act4-lab/meta';
import { meta as m6 } from './act5-reproduce/meta';

export type { Mode, Depth, Prov, SceneProps, SceneMeta, SceneDef } from '@/types';

/** Lazy loaders, one per scene id. Each scene file default-exports a component taking SceneProps. */
const LOADERS: Record<string, SceneDef['load']> = {
  open: () => import('./act0-open/Open'),
  problem: () => import('./act1-paper/Problem'),
  architectures: () => import('./act1-paper/Architectures'),
  headline: () => import('./act1-paper/Headline'),
  build: () => import('./act2-replication/Build'),
  xray: () => import('./act2-replication/Xray'),
  scoreboard: () => import('./act2-replication/Scoreboard'),
  showdown: () => import('./act3-showdown/Showdown'),
  quiz: () => import('./act4-extensions/Quiz'),
  attention: () => import('./act4-extensions/Attention'),
  trie: () => import('./act4-extensions/Trie'),
  rerank: () => import('./act4-extensions/Rerank'),
  embedding: () => import('./act4-lab/Embedding'),
  stress: () => import('./act4-lab/Stress'),
  gate: () => import('./act4-lab/Gate'),
  notebook: () => import('./act5-reproduce/Notebook'),
  limits: () => import('./act5-reproduce/Limits'),
};

/** Act metas concatenated in programme order. Frozen after Phase 0. */
const METAS: SceneMeta[] = [...m0, ...m1, ...m2, ...m3, ...m4, ...m5, ...m6];

export const SCENES: SceneDef[] = METAS.map((m) => {
  const load = LOADERS[m.id];
  if (!load) throw new Error(`registry: no scene component bound for id "${m.id}"`);
  return { ...m, load };
});

export const sceneIndexById = (id: string): number => SCENES.findIndex((s) => s.id === id);
export const sceneById = (id: string): SceneDef | undefined => SCENES.find((s) => s.id === id);
