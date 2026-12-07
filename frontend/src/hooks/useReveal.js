import { useEffect, useRef, useState } from 'react';

function prefersReducedMotionNow() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Reveals an element once when it scrolls into view.
 * Accepts either a numeric threshold (legacy signature) or an IntersectionObserver options object.
 */
export function useReveal(thresholdOrOptions = 0.16) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(() => prefersReducedMotionNow());

  const threshold =
    typeof thresholdOrOptions === 'number'
      ? thresholdOrOptions
      : (thresholdOrOptions?.threshold ?? 0.16);
  const rootMargin =
    typeof thresholdOrOptions === 'object' && thresholdOrOptions?.rootMargin
      ? thresholdOrOptions.rootMargin
      : '0px 0px -40px 0px';

  useEffect(() => {
    if (visible) return undefined;
    const el = ref.current;
    if (!el) return undefined;

    if (prefersReducedMotionNow() || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.unobserve(entry.target);
            break;
          }
        }
      },
      { threshold, rootMargin }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold, rootMargin, visible]);

  return [ref, visible];
}
