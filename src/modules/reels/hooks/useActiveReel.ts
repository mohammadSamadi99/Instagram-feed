import { useCallback, useEffect, useRef, useState } from "react";
import { ACTIVE_THRESHOLD } from "../constants";

/**
 * Robust active-reel detection via a single IntersectionObserver.
 *
 * Threshold-based rather than scroll-math-based, so it's correct at the top and
 * bottom boundaries (no off-by-one). When several items report intersecting
 * during a fast flick, we pick the one with the highest intersection ratio —
 * i.e. closest to filling the viewport — which is the visually-active one.
 */
export function useActiveReel(itemCount: number) {
  const [activeIndex, setActiveIndex] = useState(0);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const ratiosRef = useRef<Map<number, number>>(new Map());
  const elementsRef = useRef<Map<number, Element>>(new Map());

  // No deps: only touches ratiosRef (stable ref) and the setState updater (stable).
  // Removing activeIndex from deps prevents the observer from being torn down and
  // rebuilt on every scroll step.
  const recompute = useCallback(() => {
    let bestIndex = -1;
    let bestRatio = 0;
    ratiosRef.current.forEach((ratio, index) => {
      if (ratio > bestRatio) {
        bestRatio = ratio;
        bestIndex = index;
      }
    });
    if (bestRatio > 0 && bestIndex >= 0) {
      setActiveIndex((prev) => (prev === bestIndex ? prev : bestIndex));
    }
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const index = Number(
            (entry.target as HTMLElement).dataset.index ?? "-1",
          );
          if (index < 0) continue;
          ratiosRef.current.set(index, entry.intersectionRatio);
        }
        // rAF-guarded so a fast scroll burst doesn't thrash setState.
        requestAnimationFrame(recompute);
      },
      { threshold: [0, ACTIVE_THRESHOLD, 0.9] },
    );

    observerRef.current = observer;
    // Re-observe any already-registered elements.
    elementsRef.current.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, [recompute, itemCount]);

  /** Ref callback each reel item passes to register/unregister itself. */
  const registerItem = useCallback(
    (index: number) => (el: HTMLElement | null) => {
      const observer = observerRef.current;
      const prev = elementsRef.current.get(index);
      if (prev && observer) observer.unobserve(prev);

      if (el) {
        el.dataset.index = String(index);
        elementsRef.current.set(index, el);
        observer?.observe(el);
      } else {
        elementsRef.current.delete(index);
        ratiosRef.current.delete(index);
      }
    },
    [],
  );

  return { activeIndex, registerItem };
}
