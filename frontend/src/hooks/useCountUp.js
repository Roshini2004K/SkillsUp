import { useEffect, useRef, useState } from 'react';

function prefersReducedMotionNow() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Animates a numeric value from 0 to `target` once when its observed element scrolls into view.
 * Respects `prefers-reduced-motion` by returning `target` immediately.
 *
 * @param {number} target - Final numeric value to count up to.
 * @param {{ duration?: number, decimals?: number, threshold?: number }} [options]
 * @returns {{ ref: import('react').RefObject, value: number, formatted: string, done: boolean }}
 */
export function useCountUp(target, { duration = 1600, decimals = 0, threshold = 0.25 } = {}) {
  const ref = useRef(null);
  const hasRunRef = useRef(false);
  const [value, setValue] = useState(() => (prefersReducedMotionNow() ? target : 0));
  const [done, setDone] = useState(() => prefersReducedMotionNow());

  useEffect(() => {
    if (prefersReducedMotionNow()) {
      hasRunRef.current = true;
      setValue(target);
      setDone(true);
      return undefined;
    }

    const el = ref.current;
    if (!el) return undefined;

    let rafId = 0;

    const runAnimation = () => {
      if (hasRunRef.current) return;
      hasRunRef.current = true;

      const start = performance.now();
      const tick = (now) => {
        const elapsed = now - start;
        const progress = Math.min(elapsed / duration, 1);
        // Cubic ease-out curve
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

    if (typeof IntersectionObserver === 'undefined') {
      runAnimation();
      return () => window.cancelAnimationFrame(rafId);
    }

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
