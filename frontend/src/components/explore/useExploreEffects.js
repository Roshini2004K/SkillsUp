import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Tracks the user's `prefers-reduced-motion` setting and updates reactively.
 */
export function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e) => setReduced(e.matches);
    setReduced(mq.matches);
    if (mq.addEventListener) {
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
    mq.addListener(onChange);
    return () => mq.removeListener(onChange);
  }, []);

  return reduced;
}

/**
 * Observes a section or element once and flips `inView` to true when it enters
 * the viewport. Immediately returns true when `reducedMotion` is enabled.
 */
export function useInViewOnce(targetRef, reducedMotion = false, rootMargin = '0px 0px -60px 0px') {
  const [inView, setInView] = useState(reducedMotion);

  useEffect(() => {
    if (reducedMotion) {
      setInView(true);
      return undefined;
    }
    const node = targetRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setInView(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.12, rootMargin }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [targetRef, reducedMotion, rootMargin]);

  return inView;
}

/**
 * Animates an integer count from 0 to `target` when `active` is true.
 * Shows the final number immediately if `reducedMotion` is true.
 */
export function useCountUp(target, active, reducedMotion = false, duration = 900) {
  const numericTarget = Number.isFinite(Number(target)) ? Math.max(0, Math.round(Number(target))) : 0;
  const [value, setValue] = useState(() => (reducedMotion ? numericTarget : 0));

  useEffect(() => {
    if (reducedMotion) {
      setValue(numericTarget);
      return undefined;
    }
    if (!active) {
      return undefined;
    }
    if (numericTarget === 0) {
      setValue(0);
      return undefined;
    }

    let rafId = 0;
    const start = performance.now();

    const tick = (now) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / duration);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(eased * numericTarget));
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setValue(numericTarget);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [numericTarget, active, reducedMotion, duration]);

  return value;
}

/**
 * Staggered scroll reveal for `.sp-exp-reveal` elements inside `rootRef`.
 * Re-runs whenever `depsKey` changes (e.g. data loaded, filter changed, View all toggled)
 * so newly mounted cards also reveal cleanly.
 */
export function useStaggeredReveal(rootRef, reducedMotion, depsKey) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;

    const nodes = Array.from(root.querySelectorAll('.sp-exp-reveal'));
    if (nodes.length === 0) return undefined;

    if (reducedMotion || typeof IntersectionObserver === 'undefined') {
      nodes.forEach((el) => el.classList.add('is-visible'));
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -36px 0px' }
    );

    nodes.forEach((el) => {
      if (!el.classList.contains('is-visible')) {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.96 && rect.bottom > 0) {
          el.classList.add('is-visible');
        } else {
          observer.observe(el);
        }
      }
    });

    return () => observer.disconnect();
  }, [rootRef, reducedMotion, depsKey]);
}

/**
 * Returns pointer handlers for cursor-following spotlight (--mouse-x, --mouse-y)
 * and optional subtle 3D tilt (--tilt-x, --tilt-y) on fine-pointer non-touch devices.
 */
export function useCardSpotlight({ tilt = false, reducedMotion = false } = {}) {
  const canTiltRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) {
      canTiltRef.current = false;
      return;
    }
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    canTiltRef.current = finePointer && !reducedMotion;
  }, [reducedMotion]);

  const onPointerMove = useCallback(
    (e) => {
      if (e.pointerType === 'touch' || reducedMotion) return;
      const el = e.currentTarget;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      el.style.setProperty('--mouse-x', `${x.toFixed(1)}px`);
      el.style.setProperty('--mouse-y', `${y.toFixed(1)}px`);

      if (tilt && canTiltRef.current) {
        const normX = (x / rect.width - 0.5) * 2; // -1 to 1
        const normY = (y / rect.height - 0.5) * 2; // -1 to 1
        const maxDeg = 4.5;
        el.style.setProperty('--tilt-x', `${(-normY * maxDeg).toFixed(2)}deg`);
        el.style.setProperty('--tilt-y', `${(normX * maxDeg).toFixed(2)}deg`);
      }
    },
    [tilt, reducedMotion]
  );

  const onPointerLeave = useCallback((e) => {
    const el = e.currentTarget;
    el.style.removeProperty('--tilt-x');
    el.style.removeProperty('--tilt-y');
  }, []);

  return { onPointerMove, onPointerLeave };
}
