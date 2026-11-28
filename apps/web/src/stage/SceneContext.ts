import { createContext, useContext } from 'react';
import type { Depth, Mode, SceneMeta } from '@/types';

/** Everything a scene frame and the depth primitives need. Provided by SceneHost; leaf module (no cycles). */
export interface SceneCtx {
  meta: SceneMeta | null;
  step: number;
  mode: Mode;
  depth: Depth;
  theme: 'light' | 'theatre';
  active: boolean;
  /** 1-based position among visible scenes, and the visible count */
  position: number;
  total: number;
  setDepth: (d: Depth) => void;
  /** reader only: jump into presenter mode at this scene */
  presentFromHere?: () => void;
}

export const SceneContext = createContext<SceneCtx>({
  meta: null,
  step: 0,
  mode: 'read',
  depth: 'plain',
  theme: 'light',
  active: false,
  position: 1,
  total: 1,
  setDepth: () => undefined,
});

export const useScene = (): SceneCtx => useContext(SceneContext);
