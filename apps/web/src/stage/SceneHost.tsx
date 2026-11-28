import { lazy, Suspense, useMemo, type ComponentType, type LazyExoticComponent } from 'react';
import { EmptyModule } from '@/design/EmptyModule';
import { SceneFrame } from '@/design/SceneFrame';
import type { Depth, Mode, SceneDef, SceneProps } from '@/types';
import { groundOfAct } from './acts';
import { SceneContext, type SceneCtx } from './SceneContext';

const cache = new Map<string, LazyExoticComponent<ComponentType<SceneProps>>>();
function lazyScene(def: SceneDef) {
  let c = cache.get(def.id);
  if (!c) {
    c = lazy(def.load);
    cache.set(def.id, c);
  }
  return c;
}

export interface SceneHostProps {
  def: SceneDef;
  step: number;
  active: boolean;
  mode: Mode;
  depth: Depth;
  theme: 'light' | 'theatre';
  position: number;
  total: number;
  setDepth: (d: Depth) => void;
  /** reader: only mount the scene component once it is near the viewport */
  near?: boolean;
  presentFromHere?: () => void;
  className?: string;
}

/** Provides SceneContext, the section landmark, and the lazy scene. Inactive scenes receive their final step. */
export function SceneHost({ def, step, active, mode, depth, theme, position, total, setDepth, near = true, presentFromHere, className = '' }: SceneHostProps) {
  const Comp = useMemo(() => lazyScene(def), [def]);
  // A scene that is not the active one shows its final state.
  const shown = active ? Math.max(0, Math.min(def.steps - 1, step)) : def.steps - 1;
  const ctx: SceneCtx = { meta: def, step: shown, mode, depth, theme, active, position, total, setDepth, presentFromHere };

  const fallback = (
    <SceneFrame>
      <EmptyModule label="loading scene" reason="one moment" className="flex-1" />
    </SceneFrame>
  );

  return (
    <SceneContext.Provider value={ctx}>
      <section
        aria-labelledby={`scene-title-${def.id}`}
        data-scene={def.id}
        data-field={groundOfAct(def.act)}
        className={`relative ${mode === 'present' ? 'h-full' : ''} bg-paper text-ink ${className}`}
      >
        {near ? (
          <Suspense fallback={fallback}>
            <Comp step={shown} mode={mode} depth={depth} active={active} theme={theme} />
          </Suspense>
        ) : (
          fallback
        )}
      </section>
    </SceneContext.Provider>
  );
}
