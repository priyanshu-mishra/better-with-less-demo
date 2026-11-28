import { useEffect, useRef, useState, type RefObject } from 'react';

/** Width and height of an element, tracked with ResizeObserver. */
export function useBox<T extends HTMLElement>(initial = { w: 640, h: 480 }): [RefObject<T>, { w: number; h: number }] {
  const ref = useRef<T>(null);
  const [box, setBox] = useState(initial);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => {
      /* offset sizes are layout sizes: the presenter stage scales with a CSS transform that getBoundingClientRect would include */
      setBox({ w: Math.max(160, Math.round(el.offsetWidth)), h: Math.max(160, Math.round(el.offsetHeight)) });
    };
    read();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, box];
}
