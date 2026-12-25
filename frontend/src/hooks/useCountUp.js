import { useEffect, useRef, useState } from 'react';

function prefersReducedMotionNow() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Animates a numeric value from 0 to `target` once when its observed element scrolls into view.
 * Initializes with `target` so counters always render their final value before JS/observer runs.
 * Respects `prefers-reduced-motion`.
 *
 * @param {number} target - Final numeric value to count up to.
 * @param {{ duration?: number, decimals?: number, threshold?: number }} [options]
 * @returns {{ ref: import('react').RefObject, value: number, formatted: string, done: boolean }}
 */
export function useCountUp(target, { duration = 1500, decimals = 0, threshold = 0.2 } = {}) {
  const ref = useRef(null);
  const hasRunRef = useRef(false);
  const [value, setValue] = useState(target);
  const [done, setDone] = useState(true);

  useEffect(() => {
    setValue(target);
    setDone(true);

    if (prefersReducedMotionNow() || typeof IntersectionObserver === 'undefined') {
      hasRunRef.current = true;
      return undefined;
    }

    const el = ref.current;
    if (!el) return undefined;

    let rafId = 0;

    const runAnimation = () => {
      if (hasRunRef.current) return;
      hasRunRef.current = true;
      setDone(false);

      const start = performance.now();
      const tick = (now) => {
        const elapsed = now - start;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = target * eased;

        if (progress < 1) {
          setValue(current);
          rafId = window.requestAnimationFrame(tick);
        } else {
          setValue(target);
          setDone(true);
        }
      };

      rafId = window.requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          observer.disconnect();
          runAnimation();
        }
      },
      { threshold }
    );

    observer.observe(el);

    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(rafId);
    };
  }, [target, duration, threshold]);

  const formatted =
    decimals > 0
      ? Number(value).toFixed(decimals)
      : Math.round(value).toLocaleString('en-US');

  return { ref, value, formatted, done };
}
