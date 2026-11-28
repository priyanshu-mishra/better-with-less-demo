import { useEffect, useRef } from 'react';
import { useScene } from './SceneContext';

/**
 * Scene-local keys.
 *
 * `useSceneKeys({ 'a': fn, 'ArrowUp': fn, 'shift+ArrowRight': fn, ' ': fn })`
 *
 * Map keys are KeyboardEvent.key values; single printable characters are lower-cased and ignore Shift, other keys
 * get a `shift+` prefix when Shift is held. They are live only while the scene is `active`, take precedence over the
 * global keys, are suspended while an overlay is open or focus is in a text field, and should be listed in `meta.keys`
 * so the footer shows them. Handlers receive the event; the key is already prevented from its default.
 */
export type KeyHandler = (e: KeyboardEvent) => void;
export type KeyMap = Record<string, KeyHandler>;

const active = new Set<{ current: KeyMap }>();

export function useSceneKeys(map: KeyMap): void {
  const { active: isActive } = useScene();
  const ref = useRef<KeyMap>(map);
  ref.current = map;
  useEffect(() => {
    if (!isActive) return;
    active.add(ref);
    return () => {
      active.delete(ref);
    };
  }, [isActive]);
}

export function normaliseKey(e: KeyboardEvent): string {
  if (e.key.length === 1) return e.key.toLowerCase();
  return e.shiftKey ? `shift+${e.key}` : e.key;
}

/** Called by the global handler first. Returns true when a scene key consumed the event. */
export function dispatchSceneKey(e: KeyboardEvent): boolean {
  const k = normaliseKey(e);
  for (const ref of active) {
    const fn = ref.current[k];
    if (fn) {
      e.preventDefault();
      fn(e);
      return true;
    }
  }
  return false;
}

/** True when the event target is somewhere typing or a native control should keep the key. */
export function isTypingTarget(t: EventTarget | null): boolean {
  const el = t as HTMLElement | null;
  if (!el || !el.tagName) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
}
